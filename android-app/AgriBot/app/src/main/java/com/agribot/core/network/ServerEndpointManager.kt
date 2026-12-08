package com.agribot.core.network

import android.os.Build
import com.agribot.BuildConfig
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import okhttp3.HttpUrl
import okhttp3.HttpUrl.Companion.toHttpUrlOrNull
import okhttp3.Interceptor
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.Response
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

enum class ServerUnavailableReason {
    NO_WIFI_OR_NETWORK,
    DISCOVERY_TIMEOUT_OR_BLOCKED,
    PORT_UNREACHABLE_FIREWALL_OR_ISOLATION,
    SERVICE_IDENTITY_MISMATCH,
}

sealed interface ServerConnectionState {
    data object SearchingForServer : ServerConnectionState
    data class ServerFound(val host: String, val port: Int, val isEmulator: Boolean = false) : ServerConnectionState
    data class Connecting(val baseUrl: String) : ServerConnectionState
    data class Connected(
        val baseUrl: String,
        val isEmulator: Boolean = false,
        val isManualFallback: Boolean = false,
    ) : ServerConnectionState
    data class Reconnecting(val reason: String? = null) : ServerConnectionState
    data class ServerUnavailable(
        val reason: ServerUnavailableReason,
        val detail: String? = null,
    ) : ServerConnectionState
}

class BackendNotDiscoveredException(message: String) : ConnectException(message)

object DeviceEnvironment {
    fun isEmulator(): Boolean {
        val fp = Build.FINGERPRINT.lowercase()
        val model = Build.MODEL.lowercase()
        val product = Build.PRODUCT.lowercase()
        val hardware = Build.HARDWARE.lowercase()
        val brand = Build.BRAND.lowercase()
        val device = Build.DEVICE.lowercase()
        val manufacturer = Build.MANUFACTURER.lowercase()

        return fp.startsWith("generic") ||
            fp.startsWith("unknown") ||
            model.contains("google_sdk") ||
            model.contains("emulator") ||
            model.contains("android sdk built for x86") ||
            manufacturer.contains("genymotion") ||
            hardware.contains("goldfish") ||
            hardware.contains("ranchu") ||
            product.contains("sdk_gphone") ||
            product.contains("emulator") ||
            (brand.startsWith("generic") && device.startsWith("generic"))
    }
}

/**
 * Holds the active verified backend HttpUrl and exposes connection state changes.
 * In release builds with an explicit HTTPS production URL (non-example.com), uses HTTPS directly
 * while still supporting mDNS/local discovery when running on a local debug network.
 */
@Singleton
class ServerEndpointManager @Inject constructor() {

    private val _connectionState = MutableStateFlow<ServerConnectionState>(
        ServerConnectionState.SearchingForServer
    )
    val connectionState: StateFlow<ServerConnectionState> = _connectionState.asStateFlow()

    @Volatile
    private var resolvedBaseUrl: HttpUrl? = initialReleaseProdUrlIfConfigured()

    private var onConnectionLostListener: ((String?) -> Unit)? = null

    fun setOnConnectionLostListener(listener: (String?) -> Unit) {
        onConnectionLostListener = listener
    }

    fun getResolvedHttpUrl(): HttpUrl? = resolvedBaseUrl

    fun updateState(newState: ServerConnectionState) {
        _connectionState.value = newState
    }

    fun setConnectedEndpoint(
        url: HttpUrl,
        isEmulator: Boolean = false,
        isManualFallback: Boolean = false,
    ) {
        resolvedBaseUrl = url
        _connectionState.value = ServerConnectionState.Connected(
            baseUrl = url.toString(),
            isEmulator = isEmulator,
            isManualFallback = isManualFallback,
        )
        SafeNetworkLogger.d(
            "Connected endpoint active -> $url (emulator=$isEmulator, manualFallback=$isManualFallback)"
        )
    }

    fun clearResolvedEndpoint(nextState: ServerConnectionState) {
        resolvedBaseUrl = initialReleaseProdUrlIfConfigured()
        _connectionState.value = nextState
    }

    fun reportConnectionLost(failedUrl: HttpUrl?) {
        val current = resolvedBaseUrl ?: return
        if (failedUrl == null || (failedUrl.host == current.host && failedUrl.port == current.port)) {
            if (!BuildConfig.DEBUG && initialReleaseProdUrlIfConfigured() != null) {
                return
            }
            resolvedBaseUrl = null
            _connectionState.value = ServerConnectionState.Reconnecting("Connection lost to ${current.host}:${current.port}")
            SafeNetworkLogger.e("Connection lost to ${current.host}:${current.port}; notifying coordinator.")
            onConnectionLostListener?.invoke(current.toString())
        }
    }

    companion object {
        const val PLACEHOLDER_RETROFIT_BASE_URL = "http://agribot.invalid/"
        const val DEFAULT_GATEWAY_PORT = 3001
        private val bareIpv4Regex = Regex("""^\d{1,3}(\.\d{1,3}){3}$""")

        private fun initialReleaseProdUrlIfConfigured(): HttpUrl? {
            if (BuildConfig.DEBUG) return null
            val raw = BuildConfig.BASE_URL.trim()
            if (raw.startsWith("https://") && !raw.contains("api.example.com")) {
                return raw.toHttpUrlOrNull()
            }
            return null
        }

        fun normalizeUserProvidedUrl(raw: String): HttpUrl? {
            val trimmed = raw.trim()
            if (trimmed.isEmpty()) return null

            val withHostAndPort = if (!trimmed.contains("://") && bareIpv4Regex.matches(trimmed)) {
                "http://$trimmed:$DEFAULT_GATEWAY_PORT/"
            } else if (trimmed.startsWith("http://", ignoreCase = true) ||
                trimmed.startsWith("https://", ignoreCase = true)
            ) {
                trimmed
            } else {
                "http://$trimmed"
            }

            val parsed = withHostAndPort.toHttpUrlOrNull() ?: return null
            if (!BuildConfig.DEBUG && parsed.scheme != "https") return null

            // Strip any copy-pasted /health or /api/* suffix so Retrofit hits the gateway root.
            return parsed.newBuilder()
                .encodedPath("/")
                .query(null)
                .fragment(null)
                .build()
        }
    }
}

/**
 * Rewrites Retrofit requests dynamically to the currently discovered/verified backend URL.
 * Refuses to transmit credentials if no validated AgriBot endpoint is currently resolved.
 */
@Singleton
class DynamicBaseUrlInterceptor @Inject constructor(
    private val endpointManager: ServerEndpointManager,
) : Interceptor {

    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val targetBase = endpointManager.getResolvedHttpUrl()
            ?: throw BackendNotDiscoveredException(
                "No verified AgriBot backend endpoint is active on the current network."
            )

        val rewrittenUrl = original.url.newBuilder()
            .scheme(targetBase.scheme)
            .host(targetBase.host)
            .port(targetBase.port)
            .build()

        val newRequest = original.newBuilder()
            .url(rewrittenUrl)
            .build()

        return try {
            chain.proceed(newRequest)
        } catch (ex: IOException) {
            if (ex is ConnectException || ex is SocketTimeoutException || ex is UnknownHostException) {
                endpointManager.reportConnectionLost(rewrittenUrl)
            }
            throw ex
        }
    }
}

enum class HealthCheckResult {
    VALID_AGRIBOT_GATEWAY,
    UNREACHABLE_OR_TIMEOUT,
    WRONG_SERVICE_OR_ERROR
}

@Singleton
class BackendHealthChecker @Inject constructor() {
    private val json: Json = defaultJson
    private val probeClient: OkHttpClient by lazy {
        OkHttpClient.Builder()
            .connectTimeout(4, TimeUnit.SECONDS)
            .readTimeout(4, TimeUnit.SECONDS)
            .writeTimeout(4, TimeUnit.SECONDS)
            .retryOnConnectionFailure(false)
            .build()
    }

    fun verifyGatewayHealth(baseUrl: HttpUrl): HealthCheckResult {
        val healthUrl = baseUrl.newBuilder()
            .encodedPath("/health")
            .query(null)
            .fragment(null)
            .build()
        val req = Request.Builder().url(healthUrl).get().build()
        val startedNs = System.nanoTime()

        return try {
            SafeNetworkLogger.d("Health probe -> GET $healthUrl")
            probeClient.newCall(req).execute().use { resp ->
                val elapsedMs = (System.nanoTime() - startedNs) / 1_000_000L
                val body = resp.body?.string().orEmpty()
                if (!resp.isSuccessful) {
                    SafeNetworkLogger.e(
                        "Health probe <- HTTP ${resp.code} in ${elapsedMs}ms for $healthUrl body=${SafeNetworkLogger.redactJsonOrText(body)}"
                    )
                    return HealthCheckResult.WRONG_SERVICE_OR_ERROR
                }

                val validation = validateHealthPayload(body)
                if (validation.isValid) {
                    SafeNetworkLogger.d(
                        "Health probe <- OK (${elapsedMs}ms) url=$healthUrl status=${validation.status} service=${validation.service}"
                    )
                    HealthCheckResult.VALID_AGRIBOT_GATEWAY
                } else {
                    SafeNetworkLogger.e(
                        "Health probe <- MISMATCH (${elapsedMs}ms) url=$healthUrl status=${validation.status} service=${validation.service} reason=${validation.reason} body=${SafeNetworkLogger.redactJsonOrText(body)}"
                    )
                    HealthCheckResult.WRONG_SERVICE_OR_ERROR
                }
            }
        } catch (ex: IOException) {
            val elapsedMs = (System.nanoTime() - startedNs) / 1_000_000L
            SafeNetworkLogger.e(
                "Health probe failed (${elapsedMs}ms) for $healthUrl: ${ex::class.java.simpleName}: ${ex.message}",
                ex
            )
            HealthCheckResult.UNREACHABLE_OR_TIMEOUT
        }
    }

    internal data class HealthPayloadValidation(
        val isValid: Boolean,
        val status: String?,
        val service: String?,
        val reason: String?,
    )

    internal fun validateHealthPayload(body: String): HealthPayloadValidation {
        if (body.isBlank()) {
            return HealthPayloadValidation(false, null, null, "empty body")
        }
        val obj = runCatching { json.parseToJsonElement(body) as? JsonObject }.getOrNull()
            ?: return HealthPayloadValidation(false, null, null, "non-JSON response")

        val status = (obj["status"] as? JsonPrimitive)?.contentOrNull?.trim()
        val service = (obj["service"] as? JsonPrimitive)?.contentOrNull?.trim()

        val statusHealthy = status != null && VALID_HEALTH_STATUSES.any { status.equals(it, ignoreCase = true) }
        val serviceValid = service != null && VALID_GATEWAY_SERVICE_IDS.any { service.equals(it, ignoreCase = true) }

        val reason = when {
            !statusHealthy -> "unexpected health status '$status'"
            !serviceValid -> "unexpected service identity '$service'"
            else -> null
        }

        return HealthPayloadValidation(
            isValid = statusHealthy && serviceValid,
            status = status,
            service = service,
            reason = reason,
        )
    }

    companion object {
        private val defaultJson = Json {
            ignoreUnknownKeys = true
            isLenient = true
        }

        // Validated against gateway/src/app.js ("agri-gateway") and compatible AgriPathway deployments
        val VALID_GATEWAY_SERVICE_IDS = setOf("agri-gateway", "agripathway")
        val VALID_HEALTH_STATUSES = setOf("ok", "healthy")

        fun isAcceptedServiceAttribute(serviceAttr: String?): Boolean {
            if (serviceAttr.isNullOrBlank()) return true
            return VALID_GATEWAY_SERVICE_IDS.any { serviceAttr.trim().equals(it, ignoreCase = true) }
        }
    }
}
