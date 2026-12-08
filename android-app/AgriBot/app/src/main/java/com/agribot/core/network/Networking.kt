package com.agribot.core.network

import android.util.Log
import com.agribot.BuildConfig
import com.agribot.data.api.AgriBotApiService
import com.agribot.data.dto.GatewayErrorEnvelopeDto
import com.agribot.data.dto.RefreshTokenRequestDto
import com.agribot.data.local.AgriBotLocalStore
import kotlinx.coroutines.flow.MutableSharedFlow
import kotlinx.coroutines.flow.SharedFlow
import kotlinx.coroutines.flow.asSharedFlow
import kotlinx.coroutines.runBlocking
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import kotlinx.serialization.SerializationException
import kotlinx.serialization.json.Json
import kotlinx.serialization.json.JsonArray
import kotlinx.serialization.json.JsonObject
import kotlinx.serialization.json.JsonPrimitive
import kotlinx.serialization.json.contentOrNull
import okhttp3.Authenticator
import okhttp3.Interceptor
import okhttp3.Request
import okhttp3.Response
import okhttp3.Route
import okhttp3.logging.HttpLoggingInterceptor
import java.io.EOFException
import java.io.IOException
import java.net.ConnectException
import java.net.SocketTimeoutException
import java.net.UnknownHostException
import javax.inject.Inject
import javax.inject.Named
import javax.inject.Provider
import javax.inject.Singleton

@Singleton
class SessionEventBus @Inject constructor() {
    private val _sessionExpired = MutableSharedFlow<Unit>(extraBufferCapacity = 1)
    val sessionExpired: SharedFlow<Unit> = _sessionExpired.asSharedFlow()

    fun notifySessionExpired() {
        _sessionExpired.tryEmit(Unit)
    }
}

/**
 * Redacts passwords, JWT access/refresh tokens, and secret fields before emitting debug logs.
 */
object SafeNetworkLogger {
    private const val TAG = "AgriBotNet"
    private val sensitiveFieldRegex = Regex(
        pattern = "\"(password|current_password|new_password|access_token|refresh_token|fcm_token|secret)\"\\s*:\\s*\"[^\"]*\"",
        option = RegexOption.IGNORE_CASE
    )

    fun redactJsonOrText(raw: String?): String {
        if (raw.isNullOrBlank()) return ""
        return sensitiveFieldRegex.replace(raw) { match ->
            val key = match.groupValues[1]
            "\"$key\":\"***REDACTED***\""
        }.take(600)
    }

    fun d(message: String) {
        if (BuildConfig.DEBUG) {
            runCatching { Log.d(TAG, message) }
        }
    }

    fun e(message: String, throwable: Throwable? = null) {
        if (BuildConfig.DEBUG) {
            runCatching { Log.e(TAG, message, throwable) }
        }
    }

    fun createOkHttpLogger(): HttpLoggingInterceptor =
        HttpLoggingInterceptor { msg ->
            d(redactJsonOrText(msg))
        }.apply {
            redactHeader("Authorization")
            redactHeader("Cookie")
            redactHeader("x-internal-secret")
            level = if (BuildConfig.DEBUG) {
                HttpLoggingInterceptor.Level.HEADERS
            } else {
                HttpLoggingInterceptor.Level.NONE
            }
        }
}

@Singleton
class AuthInterceptor @Inject constructor(
    private val localStore: AgriBotLocalStore,
) : Interceptor {
    override fun intercept(chain: Interceptor.Chain): Response {
        val original = chain.request()
        val path = original.url.encodedPath
        val isPublicAuthCall = path.endsWith("/api/auth/login/farmer") ||
            path.endsWith("/api/mobile/login") ||
            path.endsWith("/api/auth/refresh")

        val builder = original.newBuilder()
        val lang = runBlocking { localStore.getSelectedLanguage() }
        builder.header("Accept-Language", lang.code)

        if (!isPublicAuthCall && original.header("Authorization") == null) {
            val token = runBlocking { localStore.getAccessToken() }
            if (!token.isNullOrBlank()) {
                builder.header("Authorization", "Bearer $token")
            }
        }
        return chain.proceed(builder.build())
    }
}

/**
 * Refreshes expired JWT access tokens via POST /api/auth/refresh cleanly once per expiry wave.
 * Emits a SessionExpired event if the refresh token itself is missing, invalid, or revoked.
 */
@Singleton
class TokenAuthenticator @Inject constructor(
    private val localStore: AgriBotLocalStore,
    @Named("refreshApi") private val refreshApiProvider: Provider<AgriBotApiService>,
    private val sessionEventBus: SessionEventBus,
) : Authenticator {

    private val refreshMutex = Mutex()

    override fun authenticate(route: Route?, response: Response): Request? {
        val path = response.request.url.encodedPath
        if (path.endsWith("/api/auth/login/farmer") ||
            path.endsWith("/api/mobile/login") ||
            path.endsWith("/api/auth/refresh")
        ) {
            return null
        }
        if (responseCount(response) >= 2) {
            return null
        }

        return runBlocking {
            refreshMutex.withLock {
                val requestAuthHeader = response.request.header("Authorization")
                val currentToken = localStore.getAccessToken()
                if (!currentToken.isNullOrBlank() && requestAuthHeader != "Bearer $currentToken") {
                    return@withLock response.request.newBuilder()
                        .header("Authorization", "Bearer $currentToken")
                        .build()
                }

                val refreshToken = localStore.getRefreshToken()
                if (refreshToken.isNullOrBlank()) {
                    localStore.clearSessionKeepLanguage()
                    sessionEventBus.notifySessionExpired()
                    return@withLock null
                }

                val refreshResp = runCatching {
                    refreshApiProvider.get().refreshToken(RefreshTokenRequestDto(refreshToken))
                }.getOrNull()

                if (refreshResp != null && refreshResp.isSuccessful) {
                    val body = refreshResp.body()
                    if (body != null && body.accessToken.isNotBlank()) {
                        localStore.updateTokens(body.accessToken, body.refreshToken)
                        return@withLock response.request.newBuilder()
                            .header("Authorization", "Bearer ${body.accessToken}")
                            .build()
                    }
                }

                if (refreshResp != null && (refreshResp.code() == 401 || refreshResp.code() == 403)) {
                    localStore.clearSessionKeepLanguage()
                    sessionEventBus.notifySessionExpired()
                }
                null
            }
        }
    }

    private fun responseCount(response: Response): Int {
        var count = 1
        var prior = response.priorResponse
        while (prior != null) {
            count++
            prior = prior.priorResponse
        }
        return count
    }
}

enum class ApiErrorKind {
    BACKEND_UNAVAILABLE,          // Connection refused
    REQUEST_TIMEOUT,              // SocketTimeoutException
    NETWORK_OFFLINE,              // DNS / no connectivity / generic network drop
    HTTP_400_INVALID_REQUEST,     // Bad request payload
    HTTP_401_INVALID_CREDENTIALS, // Wrong password/email/phone
    HTTP_403_PERMISSION_DENIED,   // Forbidden
    INACTIVE_ACCOUNT,             // Account status inactive / pending suspension
    HTTP_404_ENDPOINT_NOT_FOUND,  // Wrong API route
    HTTP_422_VALIDATION_FAILED,   // Pydantic / schema validation error
    HTTP_500_BACKEND_ERROR,       // Backend 5xx error
    JSON_PARSING_ERROR,           // Serialization / response mismatch
    SESSION_EXPIRED,
    UNKNOWN
}

data class ParsedApiError(
    val kind: ApiErrorKind,
    val httpStatus: Int? = null,
    val serverMessage: String? = null,
    val diagnosticHint: String? = null,
)

class ApiErrorParser @Inject constructor(
    private val json: Json,
) {
    fun extractServerMessage(errorBody: String?): String? {
        if (errorBody.isNullOrBlank()) return null
        return runCatching {
            val envelope = json.decodeFromString<GatewayErrorEnvelopeDto>(errorBody)
            envelope.error?.message?.takeIf { it.isNotBlank() }
                ?: when (val d = envelope.detail) {
                    is JsonPrimitive -> d.contentOrNull
                    is JsonArray -> d.firstOrNull()?.let { item ->
                        (item as? JsonObject)?.get("msg")?.let { msg ->
                            (msg as? JsonPrimitive)?.contentOrNull
                        }
                    }
                    else -> null
                }
                ?: envelope.message?.takeIf { it.isNotBlank() }
        }.getOrNull()
    }

    fun parseHttpFailure(statusCode: Int, errorBody: String?): ParsedApiError {
        val serverMsg = extractServerMessage(errorBody)
        val kind = when (statusCode) {
            400 -> ApiErrorKind.HTTP_400_INVALID_REQUEST
            401 -> ApiErrorKind.HTTP_401_INVALID_CREDENTIALS
            403 -> {
                if (serverMsg?.contains("inactive", ignoreCase = true) == true ||
                    serverMsg?.contains("suspended", ignoreCase = true) == true
                ) {
                    ApiErrorKind.INACTIVE_ACCOUNT
                } else {
                    ApiErrorKind.HTTP_403_PERMISSION_DENIED
                }
            }
            404 -> ApiErrorKind.HTTP_404_ENDPOINT_NOT_FOUND
            422 -> ApiErrorKind.HTTP_422_VALIDATION_FAILED
            in 500..599 -> ApiErrorKind.HTTP_500_BACKEND_ERROR
            else -> ApiErrorKind.UNKNOWN
        }
        return ParsedApiError(
            kind = kind,
            httpStatus = statusCode,
            serverMessage = serverMsg,
            diagnosticHint = "HTTP $statusCode${if (!serverMsg.isNullOrBlank()) ": $serverMsg" else ""}",
        )
    }

    fun parseThrowable(t: Throwable): ParsedApiError {
        val rootCause = generateSequence(t) { it.cause }.last()
        val kind = when {
            rootCause is ConnectException -> ApiErrorKind.BACKEND_UNAVAILABLE
            rootCause is SocketTimeoutException -> ApiErrorKind.REQUEST_TIMEOUT
            rootCause is UnknownHostException -> ApiErrorKind.NETWORK_OFFLINE
            rootCause is SerializationException || rootCause is EOFException -> ApiErrorKind.JSON_PARSING_ERROR
            rootCause is IOException -> ApiErrorKind.NETWORK_OFFLINE
            t is SerializationException -> ApiErrorKind.JSON_PARSING_ERROR
            else -> ApiErrorKind.UNKNOWN
        }
        return ParsedApiError(
            kind = kind,
            serverMessage = rootCause.message,
            diagnosticHint = "${rootCause::class.java.simpleName}: ${rootCause.message ?: "unknown"}",
        )
    }
}
