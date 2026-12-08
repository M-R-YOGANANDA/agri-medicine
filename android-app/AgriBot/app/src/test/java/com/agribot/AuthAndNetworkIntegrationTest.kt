package com.agribot

import android.content.Context
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.test.core.app.ApplicationProvider
import com.agribot.core.network.ApiErrorKind
import com.agribot.core.network.ApiErrorParser
import com.agribot.core.network.AuthInterceptor
import com.agribot.core.network.BackendConnectionCoordinator
import com.agribot.core.network.DynamicBaseUrlInterceptor
import com.agribot.core.network.SafeNetworkLogger
import com.agribot.core.network.ServerEndpointManager
import com.agribot.core.network.SessionEventBus
import com.agribot.core.network.TokenAuthenticator
import com.agribot.core.security.SecretCipher
import com.agribot.data.api.AgriBotApiService
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.data.repository.AuthRepository
import com.agribot.data.repository.DeviceRepository
import com.agribot.data.repository.LoginOutcome
import com.agribot.domain.model.AppLanguage
import com.agribot.notifications.AgriBotNotificationManager
import com.agribot.notifications.AlertScheduler
import com.agribot.notifications.FirebaseConfigChecker
import com.agribot.voice.VoiceAlertManager
import io.mockk.coEvery
import io.mockk.mockk
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.OkHttpClient
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.After
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertTrue
import org.junit.Before
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import retrofit2.Retrofit
import retrofit2.converter.kotlinx.serialization.asConverterFactory
import java.io.File
import java.net.ConnectException
import java.net.SocketTimeoutException
import javax.inject.Provider

@RunWith(RobolectricTestRunner::class)
class AuthAndNetworkIntegrationTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    private lateinit var server: MockWebServer
    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    private val testCipher = object : SecretCipher {
        override fun encrypt(plainText: String) = plainText
        override fun decrypt(cipherText: String) = cipherText
    }

    @Before
    fun setup() {
        server = MockWebServer()
        server.start()
    }

    @After
    fun teardown() {
        server.shutdown()
    }

    private fun buildTestHarness(dbName: String): Triple<AgriBotLocalStore, AuthRepository, AgriBotApiService> {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val ds = PreferenceDataStoreFactory.create {
            File(tempFolder.root, dbName)
        }
        val store = AgriBotLocalStore(ds, testCipher, json)
        val bus = SessionEventBus()
        val endpointManager = ServerEndpointManager()
        endpointManager.setConnectedEndpoint(server.url("/"))
        val coordinator = mockk<BackendConnectionCoordinator>(relaxed = true).apply {
            coEvery { ensureConnectedForLogin() } returns true
        }

        val refreshApi = Retrofit.Builder()
            .baseUrl(ServerEndpointManager.PLACEHOLDER_RETROFIT_BASE_URL)
            .client(
                OkHttpClient.Builder()
                    .addInterceptor(DynamicBaseUrlInterceptor(endpointManager))
                    .build()
            )
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(AgriBotApiService::class.java)

        val client = OkHttpClient.Builder()
            .addInterceptor(DynamicBaseUrlInterceptor(endpointManager))
            .addInterceptor(AuthInterceptor(store))
            .authenticator(TokenAuthenticator(store, Provider { refreshApi }, bus))
            .build()

        val api = Retrofit.Builder()
            .baseUrl(ServerEndpointManager.PLACEHOLDER_RETROFIT_BASE_URL)
            .client(client)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(AgriBotApiService::class.java)

        val deviceRepo = DeviceRepository(api, store, FirebaseConfigChecker(context))
        val authRepo = AuthRepository(
            apiService = api,
            localStore = store,
            errorParser = ApiErrorParser(json),
            firebaseConfigChecker = FirebaseConfigChecker(context),
            deviceRepository = deviceRepo,
            voiceAlertManager = mockk<VoiceAlertManager>(relaxed = true),
            alertScheduler = mockk<AlertScheduler>(relaxed = true),
            notificationManager = mockk<AgriBotNotificationManager>(relaxed = true),
            connectionCoordinator = coordinator,
            endpointManager = endpointManager,
        )
        return Triple(store, authRepo, api)
    }

    @Test
    fun loginPersistsTokensAndConfig() = runTest {
        // 1. POST /api/auth/login/farmer
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "access_token": "jwt-access-1",
                  "refresh_token": "jwt-refresh-1",
                  "token_type": "bearer",
                  "role": "farmer",
                  "user_id": "u-100"
                }
                """.trimIndent()
            )
        )
        // 2. GET /api/farmer/profile
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "user": { "id": "u-100", "full_name": "Ramesh Nayak", "role": "farmer" },
                  "farmer": { "id": "f-doc-1", "user_id": "u-100", "farmer_id": "FMR-100", "preferred_language": "kn" }
                }
                """.trimIndent()
            )
        )
        // 3. POST /api/mobile/device/update-language (returns 404 when optional mobile module not mounted yet)
        server.enqueue(MockResponse().setResponseCode(404))
        // 4. GET /api/mobile/config
        server.enqueue(
            MockResponse().setResponseCode(200).setBody(
                """
                {
                  "customer_care_phone": "+918000001111",
                  "immediate_assistance_phone": "+918000002222",
                  "critical_repeat_minutes": 2,
                  "warning_repeat_minutes": 5,
                  "advisory_reminder_minutes": 15
                }
                """.trimIndent()
            )
        )

        val (store, authRepo, _) = buildTestHarness("auth_ok.preferences_pb")
        val outcome = authRepo.login("farmer@agri.local", "Farmer@123456", AppLanguage.KANNADA)
        assertTrue(outcome is LoginOutcome.Success)
        val ok = outcome as LoginOutcome.Success
        assertEquals("FMR-100", ok.farmerId)
        assertEquals("Ramesh Nayak", ok.fullName)
        assertTrue(store.isLoggedInFlow.first())
        assertEquals("+918000001111", store.configFlow.first().customerCarePhone)
        assertEquals("+918000002222", store.configFlow.first().immediateAssistancePhone)

        val recorded = server.takeRequest()
        assertEquals("POST", recorded.method)
        assertEquals("/api/auth/login/farmer", recorded.path)
        val reqBody = recorded.body.readUtf8()
        assertTrue(reqBody.contains("\"email\":\"farmer@agri.local\""))
        assertTrue(reqBody.contains("\"role\":\"farmer\""))
    }

    @Test
    fun invalidLoginAndErrorKinds() = runTest {
        val parser = ApiErrorParser(json)

        assertEquals(ApiErrorKind.HTTP_400_INVALID_REQUEST, parser.parseHttpFailure(400, """{"detail":"Email or phone required"}""").kind)
        assertEquals(ApiErrorKind.HTTP_401_INVALID_CREDENTIALS, parser.parseHttpFailure(401, """{"error":{"code":"UNAUTHORIZED","message":"Invalid credentials"}}""").kind)
        assertEquals(ApiErrorKind.HTTP_403_PERMISSION_DENIED, parser.parseHttpFailure(403, """{"error":{"code":"FORBIDDEN","message":"Forbidden"}}""").kind)
        assertEquals(ApiErrorKind.INACTIVE_ACCOUNT, parser.parseHttpFailure(403, """{"detail":"Account is inactive"}""").kind)
        assertEquals(ApiErrorKind.HTTP_404_ENDPOINT_NOT_FOUND, parser.parseHttpFailure(404, """{"error":{"code":"ROUTE_NOT_FOUND","message":"Not found"}}""").kind)
        assertEquals(ApiErrorKind.HTTP_422_VALIDATION_FAILED, parser.parseHttpFailure(422, """{"detail":[{"msg":"Field required"}]}""").kind)
        assertEquals(ApiErrorKind.HTTP_500_BACKEND_ERROR, parser.parseHttpFailure(500, """{"detail":"Internal error"}""").kind)
        assertEquals(ApiErrorKind.BACKEND_UNAVAILABLE, parser.parseThrowable(ConnectException("Connection refused")).kind)
        assertEquals(ApiErrorKind.REQUEST_TIMEOUT, parser.parseThrowable(SocketTimeoutException("timeout")).kind)

        val redacted = SafeNetworkLogger.redactJsonOrText("""{"password":"MySecret123","access_token":"jwt.abc.xyz"}""")
        assertFalse(redacted.contains("MySecret123"))
        assertFalse(redacted.contains("jwt.abc.xyz"))
        assertTrue(redacted.contains("***REDACTED***"))

        server.enqueue(
            MockResponse().setResponseCode(401).setBody(
                """{"error":{"code":"UNAUTHORIZED","message":"Invalid credentials"}}"""
            )
        )

        val (_, authRepo, _) = buildTestHarness("auth_fail.preferences_pb")
        val invalidOutcome = authRepo.login("+919449512303", "WrongPass", AppLanguage.ENGLISH)
        assertTrue(invalidOutcome is LoginOutcome.Failure)
        assertEquals(ApiErrorKind.HTTP_401_INVALID_CREDENTIALS, (invalidOutcome as LoginOutcome.Failure).error.kind)

        val recorded = server.takeRequest()
        assertTrue(recorded.body.readUtf8().contains("\"phone\":\"+919449512303\""))
    }

    @Test
    fun expiredTokenClearsSession() = runTest {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val ds = PreferenceDataStoreFactory.create(scope = backgroundScope) {
            File(tempFolder.root, "auth_refresh.preferences_pb")
        }
        val store = AgriBotLocalStore(ds, testCipher, json)
        val bus = SessionEventBus()

        val refreshApi = Retrofit.Builder()
            .baseUrl(server.url("/"))
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(AgriBotApiService::class.java)

        val client = OkHttpClient.Builder()
            .addInterceptor(AuthInterceptor(store))
            .authenticator(TokenAuthenticator(store, Provider { refreshApi }, bus))
            .build()

        val api = Retrofit.Builder()
            .baseUrl(server.url("/"))
            .client(client)
            .addConverterFactory(json.asConverterFactory("application/json".toMediaType()))
            .build()
            .create(AgriBotApiService::class.java)

        store.saveSession("expired-jwt", "expired-refresh", "u1", "FMR-1", "Ramesh", AppLanguage.ENGLISH)
        var expiredNotified = false
        val job = launch {
            bus.sessionExpired.first()
            expiredNotified = true
        }
        server.enqueue(MockResponse().setResponseCode(401))
        server.enqueue(MockResponse().setResponseCode(401))

        val alertsResp = api.getActiveAlerts()
        assertEquals(401, alertsResp.code())
        job.join()
        assertTrue(expiredNotified)
        assertEquals(false, store.isLoggedInFlow.first())
    }
}
