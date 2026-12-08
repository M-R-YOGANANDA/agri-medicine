package com.agribot.core.network

import com.agribot.BuildConfig
import com.agribot.data.local.AgriBotLocalStore
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.Job
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.delay
import kotlinx.coroutines.flow.Flow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.coroutines.withContext
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Coordinates automatic LAN backend discovery, network-change invalidation,
 * emulator fallback, manual server URL fallback, and exponential-backoff reconnection.
 */
@Singleton
class BackendConnectionCoordinator @Inject constructor(
    private val nsdDiscovery: AgriBotNsdDiscovery,
    private val endpointManager: ServerEndpointManager,
    private val healthChecker: BackendHealthChecker,
    private val connectivityObserver: ConnectivityObserver,
    private val localStore: AgriBotLocalStore,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.IO)
    private val connectMutex = Mutex()

    @Volatile
    private var started = false

    @Volatile
    private var lastNetworkHandle: Long? = null

    private var networkWatcherJob: Job? = null
    private var discoveryLoopJob: Job? = null

    val connectionState: StateFlow<ServerConnectionState> = endpointManager.connectionState
    val manualServerUrlFlow: Flow<String?> = localStore.manualServerUrlFlow

    fun startMonitoring() {
        if (started) return
        started = true

        endpointManager.setOnConnectionLostListener { failedUrl ->
            SafeNetworkLogger.d("Triggering automatic rediscovery after connection failure to $failedUrl")
            triggerRediscovery(isReconnect = true)
        }

        networkWatcherJob = scope.launch {
            connectivityObserver.networkChangeEvents.collect { event ->
                when (event) {
                    is NetworkChangeEvent.Disconnected -> {
                        lastNetworkHandle = null
                        discoveryLoopJob?.cancel()
                        SafeNetworkLogger.d("Network disconnected; clearing resolved backend endpoint.")
                        endpointManager.clearResolvedEndpoint(
                            ServerConnectionState.ServerUnavailable(
                                reason = ServerUnavailableReason.NO_WIFI_OR_NETWORK,
                            )
                        )
                    }
                    is NetworkChangeEvent.Available -> {
                        val previousHandle = lastNetworkHandle
                        val networkChanged = previousHandle != null && previousHandle != event.networkHandle
                        lastNetworkHandle = event.networkHandle

                        if (networkChanged) {
                            SafeNetworkLogger.d(
                                "Network switched ($previousHandle -> ${event.networkHandle}, wifiOrLan=${event.isWifiOrLan}); clearing active endpoint and rediscovering."
                            )
                            endpointManager.clearResolvedEndpoint(
                                ServerConnectionState.Reconnecting("Wi-Fi or network changed")
                            )
                            triggerRediscovery(isReconnect = true)
                        } else if (endpointManager.getResolvedHttpUrl() == null) {
                            SafeNetworkLogger.d(
                                "Network available (handle=${event.networkHandle}, wifiOrLan=${event.isWifiOrLan}); starting backend discovery."
                            )
                            triggerRediscovery(isReconnect = false)
                        }
                    }
                }
            }
        }
    }

    fun triggerManualRetry() {
        triggerRediscovery(isReconnect = endpointManager.getResolvedHttpUrl() != null)
    }

    fun triggerRediscovery(isReconnect: Boolean) {
        if (!BuildConfig.DEBUG && endpointManager.getResolvedHttpUrl() != null && !isReconnect) {
            return
        }
        // Do not wipe an already-healthy endpoint during a non-reconnect startup check.
        if (!isReconnect && endpointManager.getResolvedHttpUrl() != null) {
            return
        }

        val oldJob = discoveryLoopJob
        oldJob?.cancel()

        discoveryLoopJob = scope.launch {
            val backoffScheduleMs = longArrayOf(2_000L, 4_000L, 8_000L, 15_000L, 30_000L)
            var attempt = 0

            while (connectivityObserver.isCurrentlyOnline()) {
                val connected = discoverAndVerifyOnce(isReconnect = isReconnect || attempt > 0)
                if (connected) {
                    SafeNetworkLogger.d("Discovery loop succeeded on attempt #${attempt + 1}.")
                    break
                }
                // Stop background polling if a concurrent manual fallback already connected cleanly.
                if (endpointManager.getResolvedHttpUrl() != null) {
                    SafeNetworkLogger.d("Stopping discovery loop; verified endpoint is active.")
                    break
                }
                val delayMs = backoffScheduleMs[attempt.coerceAtMost(backoffScheduleMs.lastIndex)]
                attempt++
                SafeNetworkLogger.d("Discovery attempt #$attempt failed; retrying in ${delayMs}ms.")
                delay(delayMs)
            }
        }
    }

    suspend fun ensureConnectedForLogin(): Boolean {
        val current = endpointManager.getResolvedHttpUrl()
        if (current != null) {
            val ok = withContext(Dispatchers.IO) {
                healthChecker.verifyGatewayHealth(current) == HealthCheckResult.VALID_AGRIBOT_GATEWAY
            }
            if (ok) {
                SafeNetworkLogger.d("ensureConnectedForLogin: reusing verified endpoint $current")
                return true
            }
            SafeNetworkLogger.e("ensureConnectedForLogin: active endpoint $current failed health check; rediscovering.")
            endpointManager.clearResolvedEndpoint(
                ServerConnectionState.Reconnecting("Previous backend unavailable")
            )
        }
        return discoverAndVerifyOnce(isReconnect = false)
    }

    suspend fun saveManualFallbackAndConnect(rawUrl: String?): Boolean {
        discoveryLoopJob?.cancel()

        if (rawUrl.isNullOrBlank()) {
            localStore.setManualServerUrl(null)
            triggerRediscovery(isReconnect = false)
            return false
        }

        val normalized = ServerEndpointManager.normalizeUserProvidedUrl(rawUrl)
        if (normalized == null) {
            SafeNetworkLogger.e("Manual URL rejected: invalid syntax '$rawUrl'")
            endpointManager.clearResolvedEndpoint(
                ServerConnectionState.ServerUnavailable(
                    reason = ServerUnavailableReason.DISCOVERY_TIMEOUT_OR_BLOCKED,
                    detail = rawUrl.trim(),
                )
            )
            return false
        }

        return connectMutex.withLock {
            // Re-cancel in case another loop launched before acquiring the mutex.
            discoveryLoopJob?.cancel()
            localStore.setManualServerUrl(normalized.toString())
            SafeNetworkLogger.d("Saved manual server URL='$normalized'; running /health check...")

            val health = withContext(Dispatchers.IO) {
                endpointManager.updateState(ServerConnectionState.Connecting(normalized.toString()))
                healthChecker.verifyGatewayHealth(normalized)
            }

            when (health) {
                HealthCheckResult.VALID_AGRIBOT_GATEWAY -> {
                    endpointManager.setConnectedEndpoint(
                        url = normalized,
                        isEmulator = DeviceEnvironment.isEmulator(),
                        isManualFallback = true,
                    )
                    true
                }
                HealthCheckResult.UNREACHABLE_OR_TIMEOUT -> {
                    SafeNetworkLogger.e("Manual URL unreachable: $normalized")
                    endpointManager.clearResolvedEndpoint(
                        ServerConnectionState.ServerUnavailable(
                            reason = ServerUnavailableReason.PORT_UNREACHABLE_FIREWALL_OR_ISOLATION,
                            detail = normalized.toString(),
                        )
                    )
                    false
                }
                HealthCheckResult.WRONG_SERVICE_OR_ERROR -> {
                    SafeNetworkLogger.e("Manual URL returned non-AgriBot/unhealthy response: $normalized")
                    endpointManager.clearResolvedEndpoint(
                        ServerConnectionState.ServerUnavailable(
                            reason = ServerUnavailableReason.SERVICE_IDENTITY_MISMATCH,
                            detail = normalized.toString(),
                        )
                    )
                    false
                }
            }
        }
    }

    internal suspend fun discoverAndVerifyOnce(isReconnect: Boolean): Boolean = connectMutex.withLock {
        if (!connectivityObserver.isCurrentlyOnline()) {
            SafeNetworkLogger.e("discoverAndVerifyOnce aborted: no active Wi-Fi/LAN connectivity.")
            endpointManager.clearResolvedEndpoint(
                ServerConnectionState.ServerUnavailable(ServerUnavailableReason.NO_WIFI_OR_NETWORK)
            )
            return@withLock false
        }

        // Release production builds with a configured non-placeholder HTTPS domain verify it directly.
        val configuredReleaseProd = if (!BuildConfig.DEBUG &&
            BuildConfig.BASE_URL.startsWith("https://") &&
            !BuildConfig.BASE_URL.contains("api.example.com")
        ) {
            BuildConfig.BASE_URL.toHttpUrlOrNull()
        } else {
            null
        }
        if (configuredReleaseProd != null) {
            endpointManager.updateState(ServerConnectionState.Connecting(configuredReleaseProd.toString()))
            val status = withContext(Dispatchers.IO) {
                healthChecker.verifyGatewayHealth(configuredReleaseProd)
            }
            if (status == HealthCheckResult.VALID_AGRIBOT_GATEWAY) {
                endpointManager.setConnectedEndpoint(configuredReleaseProd)
                return@withLock true
            }
        }

        // Preserve an active manual fallback connection if it was verified & is currently healthy.
        val existingState = endpointManager.connectionState.value
        val existingUrl = endpointManager.getResolvedHttpUrl()
        if (existingState is ServerConnectionState.Connected &&
            existingState.isManualFallback &&
            existingUrl != null &&
            !isReconnect
        ) {
            val stillHealthy = withContext(Dispatchers.IO) {
                healthChecker.verifyGatewayHealth(existingUrl) == HealthCheckResult.VALID_AGRIBOT_GATEWAY
            }
            if (stillHealthy) {
                SafeNetworkLogger.d("Keeping active manual fallback connection to $existingUrl")
                return@withLock true
            }
        }

        endpointManager.updateState(
            if (isReconnect) ServerConnectionState.Reconnecting() else ServerConnectionState.SearchingForServer
        )

        val isEmu = DeviceEnvironment.isEmulator()
        val manualRaw = localStore.getManualServerUrl()
        val manualUrl = manualRaw?.let { ServerEndpointManager.normalizeUserProvidedUrl(it) }

        var nsdFailureReason: ServerUnavailableReason? = null
        var nsdFailureDetail: String? = null

        // Step A: Run Android NSD (mDNS) discovery on current Wi-Fi / LAN first
        val nsdTimeout = when {
            isEmu -> 1_500L
            manualUrl != null -> 4_000L
            else -> 6_000L
        }
        val discovered = nsdDiscovery.discoverBackend(timeoutMs = nsdTimeout)
        if (discovered != null) {
            endpointManager.updateState(
                ServerConnectionState.ServerFound(
                    host = discovered.hostAddress,
                    port = discovered.port,
                    isEmulator = false,
                )
            )
            val candidateUrl = "http://${discovered.hostAddress}:${discovered.port}/".toHttpUrlOrNull()
            if (candidateUrl != null) {
                endpointManager.updateState(ServerConnectionState.Connecting(candidateUrl.toString()))
                val health = withContext(Dispatchers.IO) {
                    healthChecker.verifyGatewayHealth(candidateUrl)
                }
                when (health) {
                    HealthCheckResult.VALID_AGRIBOT_GATEWAY -> {
                        endpointManager.setConnectedEndpoint(candidateUrl, isEmulator = false)
                        return@withLock true
                    }
                    HealthCheckResult.UNREACHABLE_OR_TIMEOUT -> {
                        nsdFailureReason = ServerUnavailableReason.PORT_UNREACHABLE_FIREWALL_OR_ISOLATION
                        nsdFailureDetail = "${discovered.hostAddress}:${discovered.port}"
                        SafeNetworkLogger.e(
                            "NSD candidate $nsdFailureDetail unreachable; checking emulator/manual fallback..."
                        )
                    }
                    HealthCheckResult.WRONG_SERVICE_OR_ERROR -> {
                        nsdFailureReason = ServerUnavailableReason.SERVICE_IDENTITY_MISMATCH
                        nsdFailureDetail = "${discovered.hostAddress}:${discovered.port}"
                        SafeNetworkLogger.e(
                            "NSD candidate $nsdFailureDetail failed identity check; checking emulator/manual fallback..."
                        )
                    }
                }
            }
        }

        // Step B: Android Emulator virtual host bridge (NEVER used on physical devices)
        if (isEmu) {
            val emuUrl = (BuildConfig.BASE_URL.takeIf { it.contains("10.0.2.2") } ?: "http://10.0.2.2:3001/")
                .toHttpUrlOrNull()
            if (emuUrl != null) {
                endpointManager.updateState(
                    ServerConnectionState.ServerFound(emuUrl.host, emuUrl.port, isEmulator = true)
                )
                endpointManager.updateState(ServerConnectionState.Connecting(emuUrl.toString()))
                val health = withContext(Dispatchers.IO) {
                    healthChecker.verifyGatewayHealth(emuUrl)
                }
                if (health == HealthCheckResult.VALID_AGRIBOT_GATEWAY) {
                    endpointManager.setConnectedEndpoint(emuUrl, isEmulator = true)
                    return@withLock true
                }
            }
        }

        // Step C: Saved manual fallback URL (crucial when hotspot blocks mDNS multicast)
        if (manualUrl != null) {
            SafeNetworkLogger.d("mDNS unavailable; probing saved manual fallback URL $manualUrl")
            endpointManager.updateState(ServerConnectionState.Connecting(manualUrl.toString()))
            val health = withContext(Dispatchers.IO) {
                healthChecker.verifyGatewayHealth(manualUrl)
            }
            when (health) {
                HealthCheckResult.VALID_AGRIBOT_GATEWAY -> {
                    endpointManager.setConnectedEndpoint(
                        url = manualUrl,
                        isEmulator = isEmu,
                        isManualFallback = true,
                    )
                    return@withLock true
                }
                HealthCheckResult.UNREACHABLE_OR_TIMEOUT -> {
                    SafeNetworkLogger.e("Saved manual fallback URL unreachable: $manualUrl")
                    if (nsdFailureReason == null) {
                        nsdFailureReason = ServerUnavailableReason.PORT_UNREACHABLE_FIREWALL_OR_ISOLATION
                        nsdFailureDetail = manualUrl.toString()
                    }
                }
                HealthCheckResult.WRONG_SERVICE_OR_ERROR -> {
                    SafeNetworkLogger.e("Saved manual fallback URL service mismatch: $manualUrl")
                    if (nsdFailureReason == null) {
                        nsdFailureReason = ServerUnavailableReason.SERVICE_IDENTITY_MISMATCH
                        nsdFailureDetail = manualUrl.toString()
                    }
                }
            }
        }

        endpointManager.clearResolvedEndpoint(
            ServerConnectionState.ServerUnavailable(
                reason = nsdFailureReason ?: ServerUnavailableReason.DISCOVERY_TIMEOUT_OR_BLOCKED,
                detail = nsdFailureDetail,
            )
        )
        return@withLock false
    }
}
