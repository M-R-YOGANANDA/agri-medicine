import unittest
from unittest.mock import patch
from app.integrations.mdns_discovery import (
    SERVICE_NAME,
    SERVICE_TYPE,
    AgriBotDiscoveryManager,
    _is_usable_lan_ipv4,
    detect_best_lan_ipv4,
)


class TestMdnsDiscovery(unittest.TestCase):
    def test_rejects_loopback_and_apipa(self):
        self.assertFalse(_is_usable_lan_ipv4("127.0.0.1"))
        self.assertFalse(_is_usable_lan_ipv4("127.0.1.1"))
        self.assertFalse(_is_usable_lan_ipv4("169.254.10.20"))
        self.assertFalse(_is_usable_lan_ipv4("0.0.0.0"))
        self.assertFalse(_is_usable_lan_ipv4("224.0.0.251"))
        self.assertTrue(_is_usable_lan_ipv4("192.168.1.5"))
        self.assertTrue(_is_usable_lan_ipv4("10.192.76.222"))

    def test_service_constants_match_android_contract(self):
        self.assertEqual(SERVICE_TYPE, "_agribot._tcp.local.")
        self.assertTrue(SERVICE_NAME.startswith("AgriBot Backend"))

    def test_discovery_manager_registers_and_handles_network_change(self):
        mock_instances = []

        class FakeZeroconf:
            def __init__(self, *args, **kwargs):
                self.registered = []
                self.unregistered = []
                self.closed = False
                mock_instances.append(self)

            def register_service(self, info, allow_name_change=True):
                self.registered.append(info)

            def unregister_service(self, info):
                self.unregistered.append(info)

            def unregister_all_services(self):
                pass

            def close(self):
                self.closed = True

        with patch("zeroconf.Zeroconf", FakeZeroconf):
            with patch(
                "app.integrations.mdns_discovery.detect_best_lan_ipv4",
                side_effect=[("192.168.1.5", "Wi-Fi"), ("192.168.0.8", "Wi-Fi")],
            ):
                mgr = AgriBotDiscoveryManager(advertised_port=3001, backend_port=8000, poll_interval_seconds=60.0)
                mgr.start()
                self.assertEqual(mgr.current_ip, "192.168.1.5")
                self.assertTrue(mgr.is_advertising)

                # Simulate laptop Wi-Fi network change -> IP moves from 192.168.1.5 to 192.168.0.8
                mgr.refresh_now()
                self.assertEqual(mgr.current_ip, "192.168.0.8")
                self.assertEqual(len(mock_instances), 2)
                self.assertEqual(len(mock_instances[0].unregistered), 1)
                self.assertTrue(mock_instances[0].closed)

                mgr.stop()
                self.assertIsNone(mgr.current_ip)
                self.assertFalse(mgr.is_advertising)
                self.assertTrue(mock_instances[1].closed)


if __name__ == "__main__":
    unittest.main()
