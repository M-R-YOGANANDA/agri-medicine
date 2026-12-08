"""
AgriBot mDNS / DNS-SD LAN Discovery Advertiser.

Advertises the AgriBot Express API Gateway (_agribot._tcp.local., "AgriBot Backend")
on the active reachable Wi-Fi / LAN IPv4 interface so Android phones on the same network
automatically discover and reconnect without manual IP configuration.

Supports:
- Automatic detection of active LAN IPv4 (filtering out 127.0.0.1, 169.254.x.x, and WSL/Hyper-V bridges)
- Live network-change & Wi-Fi/hotspot IP transition handling
- Clean unregister/goodbye on backend termination or shutdown
"""

from __future__ import annotations

import argparse
import atexit
import ipaddress
import logging
import os
import signal
import socket
import subprocess
import sys
import threading
import time
import urllib.request
from typing import Dict, List, Optional, Tuple

logger = logging.getLogger("agribot.discovery")

SERVICE_TYPE = "_agribot._tcp.local."
SERVICE_NAME = "AgriBot Backend._agribot._tcp.local."

VIRTUAL_ADAPTER_KEYWORDS = (
    "wsl",
    "hyper-v",
    "vethernet",
    "docker",
    "vmware",
    "virtualbox",
    "vbox",
    "loopback",
    "tun",
    "tap",
    "vpn",
    "teredo",
    "isatap",
)

PREFERRED_LAN_KEYWORDS = (
    "wi-fi",
    "wifi",
    "wlan",
    "wireless",
    "ethernet",
    "local area connection*",  # includes Windows Hosted / Mobile Hotspot adapters
)


def _is_usable_lan_ipv4(ip_str: str) -> bool:
    try:
        addr = ipaddress.IPv4Address(ip_str)
    except ValueError:
        return False
    if addr.is_loopback or addr.is_link_local or addr.is_unspecified or addr.is_multicast:
        return False
    return True


def _probe_default_route_ip() -> Optional[str]:
    for target in (("8.8.8.8", 80), ("10.255.255.254", 1), ("192.168.1.1", 1)):
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        try:
            sock.settimeout(0.3)
            sock.connect(target)
            ip = sock.getsockname()[0]
            if _is_usable_lan_ipv4(ip):
                return ip
        except OSError:
            pass
        finally:
            sock.close()
    return None


def list_lan_ipv4_candidates() -> List[Tuple[str, str, int]]:
    """
    Returns sorted list of (ip_address, adapter_label, score) candidates.
    Higher score indicates preferred physical Wi-Fi/LAN interface.
    """
    default_ip = _probe_default_route_ip()
    candidates: Dict[str, Tuple[str, int]] = {}

    try:
        import ifaddr

        for adapter in ifaddr.get_adapters():
            adapter_name = f"{adapter.nice_name or ''} {adapter.name or ''}".lower()
            is_virtual = any(k in adapter_name for k in VIRTUAL_ADAPTER_KEYWORDS)
            is_preferred = any(k in adapter_name for k in PREFERRED_LAN_KEYWORDS)

            for ip_info in adapter.ips:
                if not isinstance(ip_info.ip, str):
                    continue
                ip_str = ip_info.ip
                if not _is_usable_lan_ipv4(ip_str):
                    continue

                score = 0
                if ip_str == default_ip:
                    score += 100
                if is_preferred:
                    score += 50
                if is_virtual:
                    score -= 100

                existing = candidates.get(ip_str)
                if existing is None or score > existing[1]:
                    label = adapter.nice_name or str(adapter.name)
                    candidates[ip_str] = (label, score)
    except Exception as exc:
        logger.debug("ifaddr enumeration fallback triggered: %s", exc)

    if default_ip and default_ip not in candidates:
        candidates[default_ip] = ("default-route", 100)

    try:
        for info in socket.getaddrinfo(socket.gethostname(), None, socket.AF_INET):
            ip_str = info[4][0]
            if _is_usable_lan_ipv4(ip_str) and ip_str not in candidates:
                candidates[ip_str] = ("hostname-ipv4", 10)
    except OSError:
        pass

    ranked = [(ip, meta[0], meta[1]) for ip, meta in candidates.items()]
    ranked.sort(key=lambda item: (-item[2], item[0]))
    return ranked


def detect_best_lan_ipv4() -> Optional[Tuple[str, str]]:
    candidates = list_lan_ipv4_candidates()
    if not candidates:
        return None
    best_ip, adapter_label, score = candidates[0]
    # Avoid returning a purely virtual adapter (score < 0) when no LAN/Wi-Fi exists
    if score < 0:
        return None
    return best_ip, adapter_label


def _local_health_ok(url: str, timeout: float = 1.5) -> bool:
    try:
        req = urllib.request.Request(url, method="GET")
        with urllib.request.urlopen(req, timeout=timeout) as resp:
            return 200 <= resp.status < 300
    except Exception:
        return False


def _sanitize_mdns_hostname() -> str:
    raw = socket.gethostname().strip().lower()
    cleaned = "".join(ch if (ch.isalnum() or ch == "-") else "-" for ch in raw).strip("-")
    if not cleaned:
        cleaned = "agribot-host"
    return f"{cleaned}.local."


class AgriBotDiscoveryManager:
    """Thread-safe mDNS lifecycle & network-change advertiser for AgriBot."""

    def __init__(
        self,
        advertised_port: int = 3001,
        backend_port: int = 8000,
        poll_interval_seconds: float = 3.0,
    ) -> None:
        self.advertised_port = advertised_port
        self.backend_port = backend_port
        self.poll_interval_seconds = poll_interval_seconds
        self._lock = threading.Lock()
        self._stop_event = threading.Event()
        self._thread: Optional[threading.Thread] = None
        self._zeroconf = None
        self._service_info = None
        self._current_ip: Optional[str] = None
        self._current_adapter: Optional[str] = None

    @property
    def current_ip(self) -> Optional[str]:
        with self._lock:
            return self._current_ip

    @property
    def is_advertising(self) -> bool:
        with self._lock:
            return self._service_info is not None and self._current_ip is not None

    def start(self) -> None:
        with self._lock:
            if self._thread and self._thread.is_alive():
                return
            self._stop_event.clear()
            self._refresh_advertisement_locked()
            self._thread = threading.Thread(
                target=self._monitor_loop,
                name="AgriBotMdnsMonitor",
                daemon=True,
            )
            self._thread.start()

    def stop(self) -> None:
        self._stop_event.set()
        thread = self._thread
        if thread and thread.is_alive() and threading.current_thread() is not thread:
            thread.join(timeout=3.0)
        with self._lock:
            self._unregister_locked()

    def refresh_now(self) -> Optional[str]:
        with self._lock:
            self._refresh_advertisement_locked()
            return self._current_ip

    def _monitor_loop(self) -> None:
        while not self._stop_event.wait(self.poll_interval_seconds):
            try:
                with self._lock:
                    self._refresh_advertisement_locked()
            except Exception as exc:
                logger.warning("[AgriBot Discovery] Monitor error: %s", exc)

    def _refresh_advertisement_locked(self) -> None:
        detected = detect_best_lan_ipv4()
        if not detected:
            if self._current_ip is not None:
                logger.warning(
                    "[AgriBot Discovery] No active Wi-Fi/LAN IPv4 found; pausing advertisement (was %s).",
                    self._current_ip,
                )
                print(
                    f"[AgriBot Discovery] LAN disconnected (was {self._current_ip}). Waiting for network...",
                    flush=True,
                )
                self._unregister_locked()
            return

        new_ip, adapter_label = detected
        if new_ip == self._current_ip and self._service_info is not None:
            return

        if self._current_ip is not None:
            logger.info(
                "[AgriBot Discovery] Network change detected: %s -> %s (%s)",
                self._current_ip,
                new_ip,
                adapter_label,
            )
            print(
                f"[AgriBot Discovery] Network changed: {self._current_ip} -> {new_ip} ({adapter_label})",
                flush=True,
            )
            self._unregister_locked()

        self._register_locked(new_ip, adapter_label)

    def _register_locked(self, lan_ip: str, adapter_label: str) -> None:
        from zeroconf import InterfaceChoice, IPVersion, ServiceInfo, Zeroconf

        zc = Zeroconf(interfaces=InterfaceChoice.All, ip_version=IPVersion.V4Only)
        properties = {
            "app": "agribot",
            "service": "agri-gateway",
            "api_prefix": "/api",
            "health_path": "/health",
            "backend_port": str(self.backend_port),
            "version": "1.0.0",
        }
        info = ServiceInfo(
            type_=SERVICE_TYPE,
            name=SERVICE_NAME,
            addresses=[socket.inet_aton(lan_ip)],
            port=self.advertised_port,
            properties=properties,
            server=_sanitize_mdns_hostname(),
        )
        zc.register_service(info, allow_name_change=True)
        self._zeroconf = zc
        self._service_info = info
        self._current_ip = lan_ip
        self._current_adapter = adapter_label

        logger.info(
            "[AgriBot Discovery] Advertising %s at http://%s:%d (%s)",
            SERVICE_TYPE,
            lan_ip,
            self.advertised_port,
            adapter_label,
        )
        print(
            f"[AgriBot Discovery] LIVE -> Advertising '{SERVICE_NAME}' at http://{lan_ip}:{self.advertised_port} ({adapter_label})",
            flush=True,
        )

    def _unregister_locked(self) -> None:
        if self._zeroconf is not None:
            try:
                if self._service_info is not None:
                    self._zeroconf.unregister_service(self._service_info)
                else:
                    self._zeroconf.unregister_all_services()
            except Exception as exc:
                logger.debug("Ignoring mDNS unregister cleanup error: %s", exc)
            finally:
                try:
                    self._zeroconf.close()
                except Exception:
                    pass
        self._zeroconf = None
        self._service_info = None
        self._current_ip = None
        self._current_adapter = None


def _cleanup_pids_file(pids_file: str) -> None:
    if not pids_file or not os.path.exists(pids_file):
        return
    try:
        with open(pids_file, "r", encoding="utf-8") as fh:
            lines = [line.strip() for line in fh.readlines() if line.strip()]
        for pid_str in lines:
            if not pid_str.isdigit():
                continue
            try:
                if os.name == "nt":
                    subprocess.run(
                        ["taskkill", "/PID", pid_str, "/T", "/F"],
                        stdout=subprocess.DEVNULL,
                        stderr=subprocess.DEVNULL,
                        check=False,
                    )
                else:
                    os.kill(int(pid_str), signal.SIGTERM)
            except Exception:
                pass
        os.remove(pids_file)
    except Exception:
        pass


def run_supervised_cli() -> int:
    parser = argparse.ArgumentParser(description="AgriBot mDNS LAN Discovery Service")
    parser.add_argument("--port", type=int, default=int(os.getenv("AGRIBOT_DISCOVERY_PORT", "3001")))
    parser.add_argument("--backend-port", type=int, default=int(os.getenv("AGRIBOT_BACKEND_PORT", "8000")))
    parser.add_argument("--watch-gateway", default="", help="Optional local gateway health URL to supervise")
    parser.add_argument("--watch-backend", default="", help="Optional local backend health URL to supervise")
    parser.add_argument("--pids-file", default="", help="Optional PID file of child services to stop on exit")
    args = parser.parse_args()

    logging.basicConfig(level=logging.INFO, format="%(asctime)s [%(levelname)s] %(message)s")

    # Wait briefly for supervised local services to come up before advertising
    if args.watch_backend or args.watch_gateway:
        for _ in range(30):
            be_ok = not args.watch_backend or _local_health_ok(args.watch_backend)
            gw_ok = not args.watch_gateway or _local_health_ok(args.watch_gateway)
            if be_ok and gw_ok:
                break
            time.sleep(0.5)

    be_ready = not args.watch_backend or _local_health_ok(args.watch_backend)
    gw_ready = not args.watch_gateway or _local_health_ok(args.watch_gateway)
    if not (be_ready and gw_ready):
        print(
            "[ERROR] Backend or Express Gateway did not become healthy in time. Discovery NOT started.",
            flush=True,
        )
        _cleanup_pids_file(args.pids_file)
        return 1

    manager = AgriBotDiscoveryManager(
        advertised_port=args.port,
        backend_port=args.backend_port,
        poll_interval_seconds=3.0,
    )

    stopping = threading.Event()

    def _shutdown(*_args):
        stopping.set()

    signal.signal(signal.SIGINT, _shutdown)
    signal.signal(signal.SIGTERM, _shutdown)
    atexit.register(manager.stop)

    manager.start()
    backend_was_seen_healthy = True

    try:
        while not stopping.is_set():
            time.sleep(2.0)
            if args.watch_backend or args.watch_gateway:
                be_ok = not args.watch_backend or _local_health_ok(args.watch_backend)
                gw_ok = not args.watch_gateway or _local_health_ok(args.watch_gateway)
                if be_ok and gw_ok:
                    backend_was_seen_healthy = True
                    if not manager.is_advertising:
                        manager.refresh_now()
                elif backend_was_seen_healthy:
                    print(
                        "[AgriBot Discovery] Backend or Gateway stopped responding. Stopping mDNS advertisement...",
                        flush=True,
                    )
                    break
    finally:
        manager.stop()
        _cleanup_pids_file(args.pids_file)
        print("[AgriBot Discovery] mDNS advertisement and managed services stopped cleanly.", flush=True)

    return 0


if __name__ == "__main__":
    sys.exit(run_supervised_cli())
