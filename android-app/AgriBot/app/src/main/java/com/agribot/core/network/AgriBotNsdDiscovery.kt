package com.agribot.core.network

import android.content.Context
import android.net.nsd.NsdManager
import android.net.nsd.NsdServiceInfo
import android.net.wifi.WifiManager
import android.os.Build
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.channels.Channel
import kotlinx.coroutines.delay
import kotlinx.coroutines.withContext
import kotlinx.coroutines.withTimeoutOrNull
import java.net.Inet4Address
import java.net.InetAddress
import java.util.concurrent.Executors
import javax.inject.Inject
import javax.inject.Singleton

data class DiscoveredBackendService(
    val serviceName: String,
    val hostAddress: String,
    val port: Int,
    val attributes: Map<String, String> = emptyMap(),
) {
    fun rejectionReason(): String? {
        if (!serviceName.contains(AgriBotNsdDiscovery.SERVICE_NAME_PREFIX, ignoreCase = true)) {
            return "serviceName '$serviceName' does not match '${AgriBotNsdDiscovery.SERVICE_NAME_PREFIX}'"
        }
        val appAttr = attributes["app"]
        if (appAttr != null && !appAttr.equals("agribot", ignoreCase = true)) {
            return "TXT attr app='$appAttr' != 'agribot'"
        }
        val svcAttr = attributes["service"]
        if (!BackendHealthChecker.isAcceptedServiceAttribute(svcAttr)) {
            return "TXT attr service='$svcAttr' is not an accepted gateway identity"
        }
        if (port !in 1..65535) {
            return "invalid port=$port"
        }
        if (!isUsableLanIpv4(hostAddress)) {
            return "unusable host IPv4 '$hostAddress'"
        }
        return null
    }

    fun isExpectedAgriBotService(): Boolean = rejectionReason() == null

    companion object {
        fun isUsableLanIpv4(ip: String): Boolean {
            if (ip.isBlank() || ip == "127.0.0.1" || ip == "0.0.0.0" || ip.startsWith("169.254.")) {
                return false
            }
            return runCatching {
                val parsed = InetAddress.getByName(ip)
                parsed is Inet4Address && !parsed.isLoopbackAddress && !parsed.isLinkLocalAddress
            }.getOrDefault(false)
        }
    }
}

/**
 * Android NSD (mDNS / DNS-SD) service discovery client for "_agribot._tcp." / "AgriBot Backend".
 * Acquires WifiManager.MulticastLock strictly during active discovery and supports both
 * Android 14+ (registerServiceInfoCallback) and API 26-33 (resolveService).
 */
@Singleton
class AgriBotNsdDiscovery @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val nsdManager: NsdManager? =
        context.getSystemService(Context.NSD_SERVICE) as? NsdManager
    private val wifiManager: WifiManager? =
        context.applicationContext.getSystemService(Context.WIFI_SERVICE) as? WifiManager

    suspend fun discoverBackend(timeoutMs: Long = 6_000L): DiscoveredBackendService? =
        withContext(Dispatchers.IO) {
            val manager = nsdManager
            if (manager == null) {
                SafeNetworkLogger.e("NSD unavailable: Context.NSD_SERVICE returned null.")
                return@withContext null
            }

            val multicastLock = runCatching {
                wifiManager?.createMulticastLock("AgriBotNsdLock")?.apply {
                    setReferenceCounted(false)
                    acquire()
                }
            }.onFailure { err ->
                SafeNetworkLogger.e("Failed to acquire WifiManager.MulticastLock: ${err.message}", err)
            }.getOrNull()

            SafeNetworkLogger.d(
                "NSD start: type=$SERVICE_TYPE prefix='$SERVICE_NAME_PREFIX' timeoutMs=$timeoutMs " +
                    "wifiEnabled=${wifiManager?.isWifiEnabled} multicastLockHeld=${multicastLock?.isHeld == true}"
            )

            val candidateChannel = Channel<NsdServiceInfo>(Channel.UNLIMITED)

            val discoveryListener = object : NsdManager.DiscoveryListener {
                override fun onDiscoveryStarted(regType: String) {
                    SafeNetworkLogger.d("NSD onDiscoveryStarted regType=$regType")
                }

                override fun onServiceFound(serviceInfo: NsdServiceInfo) {
                    SafeNetworkLogger.d(
                        "NSD onServiceFound name='${serviceInfo.serviceName}' type='${serviceInfo.serviceType}'"
                    )
                    if (serviceInfo.serviceName.contains(SERVICE_NAME_PREFIX, ignoreCase = true)) {
                        candidateChannel.trySend(serviceInfo)
                    } else {
                        SafeNetworkLogger.d(
                            "NSD ignoring unrelated service '${serviceInfo.serviceName}'"
                        )
                    }
                }

                override fun onServiceLost(serviceInfo: NsdServiceInfo) {
                    SafeNetworkLogger.d("NSD onServiceLost name='${serviceInfo.serviceName}'")
                }

                override fun onDiscoveryStopped(serviceType: String) {
                    SafeNetworkLogger.d("NSD onDiscoveryStopped serviceType=$serviceType")
                }

                override fun onStartDiscoveryFailed(serviceType: String, errorCode: Int) {
                    SafeNetworkLogger.e(
                        "NSD onStartDiscoveryFailed serviceType=$serviceType errorCode=$errorCode"
                    )
                    candidateChannel.close()
                }

                override fun onStopDiscoveryFailed(serviceType: String, errorCode: Int) {
                    SafeNetworkLogger.e(
                        "NSD onStopDiscoveryFailed serviceType=$serviceType errorCode=$errorCode"
                    )
                }
            }

            try {
                manager.discoverServices(SERVICE_TYPE, NsdManager.PROTOCOL_DNS_SD, discoveryListener)

                val discovered = withTimeoutOrNull(timeoutMs) {
                    for (candidate in candidateChannel) {
                        val resolved = resolveServiceInfo(manager, candidate, timeoutMs = 3_500L)
                        if (resolved == null) {
                            SafeNetworkLogger.e(
                                "NSD candidate '${candidate.serviceName}' did not resolve to a usable LAN IPv4."
                            )
                            continue
                        }
                        val rejectReason = resolved.rejectionReason()
                        if (rejectReason == null) {
                            SafeNetworkLogger.d(
                                "NSD accepted service '${resolved.serviceName}' at ${resolved.hostAddress}:${resolved.port} attrs=${resolved.attributes}"
                            )
                            return@withTimeoutOrNull resolved
                        } else {
                            SafeNetworkLogger.e(
                                "NSD rejected candidate '${resolved.serviceName}' at ${resolved.hostAddress}:${resolved.port}: $rejectReason"
                            )
                        }
                    }
                    null
                }
                if (discovered == null) {
                    SafeNetworkLogger.e("NSD finished without a usable backend after ${timeoutMs}ms.")
                }
                discovered
            } catch (ex: Exception) {
                SafeNetworkLogger.e("NSD discovery exception: ${ex.message}", ex)
                null
            } finally {
                candidateChannel.close()
                runCatching { manager.stopServiceDiscovery(discoveryListener) }
                runCatching {
                    if (multicastLock?.isHeld == true) multicastLock.release()
                }
            }
        }

    private suspend fun resolveServiceInfo(
        manager: NsdManager,
        serviceInfo: NsdServiceInfo,
        timeoutMs: Long,
    ): DiscoveredBackendService? {
        if (Build.VERSION.SDK_INT >= Build.VERSION_CODES.UPSIDE_DOWN_CAKE) {
            val resolved = CompletableDeferred<DiscoveredBackendService?>()
            val executor = Executors.newSingleThreadExecutor()
            val callback = object : NsdManager.ServiceInfoCallback {
                override fun onServiceInfoCallbackRegistrationFailed(errorCode: Int) {
                    SafeNetworkLogger.e("NSD ServiceInfoCallback registration failed code=$errorCode")
                    resolved.complete(null)
                }

                override fun onServiceUpdated(info: NsdServiceInfo) {
                    val ipv4 = info.hostAddresses
                        .filterIsInstance<Inet4Address>()
                        .firstOrNull { !it.isLoopbackAddress && !it.isLinkLocalAddress }
                        ?.hostAddress
                    val attrs = extractAttributes(info)
                    SafeNetworkLogger.d(
                        "NSD onServiceUpdated name='${info.serviceName}' addrs=${info.hostAddresses.mapNotNull { it.hostAddress }} port=${info.port} attrs=$attrs"
                    )
                    if (ipv4 != null && info.port > 0) {
                        resolved.complete(
                            DiscoveredBackendService(
                                serviceName = info.serviceName,
                                hostAddress = ipv4,
                                port = info.port,
                                attributes = attrs,
                            )
                        )
                    }
                }

                override fun onServiceLost() {
                    SafeNetworkLogger.d("NSD ServiceInfoCallback onServiceLost")
                }

                override fun onServiceInfoCallbackUnregistered() {}
            }
            return try {
                manager.registerServiceInfoCallback(serviceInfo, executor, callback)
                withTimeoutOrNull(timeoutMs) { resolved.await() }
            } finally {
                runCatching { manager.unregisterServiceInfoCallback(callback) }
                executor.shutdown()
            }
        } else {
            // Legacy API <34 resolveService fails with FAILURE_ALREADY_ACTIVE (3) if called while busy.
            for (attempt in 0..1) {
                val result = resolveLegacyOnce(manager, serviceInfo, timeoutMs)
                if (result.first != null) return result.first
                if (result.second != NsdManager.FAILURE_ALREADY_ACTIVE) break
                SafeNetworkLogger.d("NSD resolveService hit FAILURE_ALREADY_ACTIVE; retrying shortly...")
                delay(250L)
            }
            return null
        }
    }

    @Suppress("DEPRECATION")
    private suspend fun resolveLegacyOnce(
        manager: NsdManager,
        serviceInfo: NsdServiceInfo,
        timeoutMs: Long,
    ): Pair<DiscoveredBackendService?, Int?> {
        val resolved = CompletableDeferred<Pair<DiscoveredBackendService?, Int?>>()
        val listener = object : NsdManager.ResolveListener {
            override fun onResolveFailed(info: NsdServiceInfo, errorCode: Int) {
                SafeNetworkLogger.e("NSD resolveService failed name='${info.serviceName}' errorCode=$errorCode")
                resolved.complete(null to errorCode)
            }

            override fun onServiceResolved(info: NsdServiceInfo) {
                val host = info.host
                val ipv4FromHost = if (host is Inet4Address && !host.isLoopbackAddress && !host.isLinkLocalAddress) {
                    host.hostAddress
                } else {
                    // If mDNS initially resolved an IPv6 link-local address on dual-stack hosts, query IPv4 via DNS
                    resolveAllIpv4Fallback(host)
                }
                val attrs = extractAttributes(info)
                SafeNetworkLogger.d(
                    "NSD onServiceResolved name='${info.serviceName}' host='${host?.hostAddress}' resolvedIpv4='$ipv4FromHost' port=${info.port} attrs=$attrs"
                )
                if (ipv4FromHost != null && info.port > 0) {
                    resolved.complete(
                        DiscoveredBackendService(
                            serviceName = info.serviceName,
                            hostAddress = ipv4FromHost,
                            port = info.port,
                            attributes = attrs,
                        ) to null
                    )
                } else {
                    resolved.complete(null to null)
                }
            }
        }
        manager.resolveService(serviceInfo, listener)
        return withTimeoutOrNull(timeoutMs) { resolved.await() } ?: (null to null)
    }

    private fun resolveAllIpv4Fallback(host: InetAddress?): String? {
        val hostName = host?.hostName?.takeIf { it.isNotBlank() } ?: return null
        return runCatching {
            InetAddress.getAllByName(hostName)
                .filterIsInstance<Inet4Address>()
                .firstOrNull { !it.isLoopbackAddress && !it.isLinkLocalAddress }
                ?.hostAddress
        }.getOrNull()
    }

    private fun extractAttributes(info: NsdServiceInfo): Map<String, String> =
        runCatching {
            info.attributes.mapValues { (_, v) -> v?.decodeToString().orEmpty() }
        }.getOrDefault(emptyMap())

    companion object {
        const val SERVICE_TYPE = "_agribot._tcp."
        const val SERVICE_NAME_PREFIX = "AgriBot Backend"
    }
}
