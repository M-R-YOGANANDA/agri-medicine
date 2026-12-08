package com.agribot

import android.content.Context
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.test.core.app.ApplicationProvider
import com.agribot.core.network.AgriBotNsdDiscovery
import com.agribot.core.network.BackendConnectionCoordinator
import com.agribot.core.network.BackendHealthChecker
import com.agribot.core.network.BackendNotDiscoveredException
import com.agribot.core.network.ConnectivityObserver
import com.agribot.core.network.DiscoveredBackendService
import com.agribot.core.network.DynamicBaseUrlInterceptor
import com.agribot.core.network.HealthCheckResult
import com.agribot.core.network.NetworkChangeEvent
import com.agribot.core.network.ServerConnectionState
import com.agribot.core.network.ServerEndpointManager
import com.agribot.core.security.SecretCipher
import com.agribot.data.local.AgriBotLocalStore
import io.mockk.coEvery
import io.mockk.mockk
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import okhttp3.OkHttpClient
import okhttp3.Request
import okhttp3.mockwebserver.MockResponse
import okhttp3.mockwebserver.MockWebServer
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File

@RunWith(RobolectricTestRunner::class)
class LanDiscoveryAndReconnectionTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true; isLenient = true }
    private val testCipher = object : SecretCipher {
        override fun encrypt(plainText: String) = plainText
        override fun decrypt(cipherText: String) = cipherText
    }

    private fun buildStore(name: String): AgriBotLocalStore {
        val ds = PreferenceDataStoreFactory.create { File(tempFolder.root, name) }
        return AgriBotLocalStore(ds, testCipher, json)
    }

    private fun onlineConnectivity(): ConnectivityObserver {
        val online = MutableStateFlow(true)
        val events = MutableStateFlow<NetworkChangeEvent>(NetworkChangeEvent.Available(101L, true))
        return object : ConnectivityObserver {
            override val isOnlineFlow = online
            override val networkChangeEvents = events
            override fun isCurrentlyOnline() = true
            override fun isOnWifiOrEthernet() = true
        }
    }

    @Test
    fun discoveredServiceValidationRejectsLoopbackAndBadServices() {
        val valid = DiscoveredBackendService(
            serviceName = "AgriBot Backend",
            hostAddress = "192.168.1.5",
            port = 3001,
            attributes = mapOf("app" to "agribot", "service" to "agri-gateway"),
        )
        assertTrue(valid.isExpectedAgriBotService())
        assertTrue(valid.copy(attributes = mapOf("app" to "agribot", "service" to "agripathway")).isExpectedAgriBotService())
        assertTrue(valid.copy(attributes = emptyMap()).isExpectedAgriBotService())

        assertFalse(valid.copy(hostAddress = "127.0.0.1").isExpectedAgriBotService())
        assertFalse(valid.copy(hostAddress = "169.254.1.9").isExpectedAgriBotService())
        assertFalse(valid.copy(serviceName = "Printer").isExpectedAgriBotService())
        assertFalse(valid.copy(attributes = mapOf("app" to "other", "service" to "agri-gateway")).isExpectedAgriBotService())
        assertFalse(valid.copy(attributes = mapOf("app" to "agribot", "service" to "other-service")).isExpectedAgriBotService())
        assertFalse(valid.copy(port = 0).isExpectedAgriBotService())
    }

    @Test
    fun normalizeUserProvidedUrlHandlesIpPortAndHealthSuffix() {
        assertEquals(
            "http://10.192.76.222:3001/",
            ServerEndpointManager.normalizeUserProvidedUrl("http://10.192.76.222:3001")?.toString()
        )
        assertEquals(
            "http://10.192.76.222:3001/",
            ServerEndpointManager.normalizeUserProvidedUrl("http://10.192.76.222:3001/health")?.toString()
        )
        assertEquals(
            "http://10.192.76.222:3001/",
            ServerEndpointManager.normalizeUserProvidedUrl("10.192.76.222:3001")?.toString()
        )
        assertEquals(
            "http://10.192.76.222:3001/",
            ServerEndpointManager.normalizeUserProvidedUrl("10.192.76.222")?.toString()
        )
        assertNull(ServerEndpointManager.normalizeUserProvidedUrl("   "))
    }

    @Test
    fun healthCheckerValidatesGatewayIdentityAndDynamicUrlSwitchesWithoutRebuild() = runTest {
        val serverA = MockWebServer()
        val serverB = MockWebServer()
        val serverPathway = MockWebServer()
        val degradedServer = MockWebServer()
        val wrongServer = MockWebServer()
        serverA.start()
        serverB.start()
        serverPathway.start()
        degradedServer.start()
        wrongServer.start()

        try {
            serverA.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agri-gateway"}""")
            )
            serverB.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agri-gateway"}""")
            )
            serverPathway.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agripathway"}""")
            )
            degradedServer.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"degraded","service":"agri-gateway"}""")
            )
            wrongServer.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"other-app"}""")
            )

            val checker = BackendHealthChecker()
            assertEquals(HealthCheckResult.VALID_AGRIBOT_GATEWAY, checker.verifyGatewayHealth(serverA.url("/")))
            assertEquals(HealthCheckResult.VALID_AGRIBOT_GATEWAY, checker.verifyGatewayHealth(serverB.url("/")))
            assertEquals(HealthCheckResult.VALID_AGRIBOT_GATEWAY, checker.verifyGatewayHealth(serverPathway.url("/")))
            assertEquals(HealthCheckResult.WRONG_SERVICE_OR_ERROR, checker.verifyGatewayHealth(degradedServer.url("/")))
            assertEquals(HealthCheckResult.WRONG_SERVICE_OR_ERROR, checker.verifyGatewayHealth(wrongServer.url("/")))

            val endpointMgr = ServerEndpointManager()
            val client = OkHttpClient.Builder()
                .addInterceptor(DynamicBaseUrlInterceptor(endpointMgr))
                .build()

            // Before discovery -> throws BackendNotDiscoveredException without sending traffic
            var refusedWithoutEndpoint = false
            try {
                client.newCall(Request.Builder().url("http://agribot.invalid/api/test").get().build()).execute()
            } catch (_: BackendNotDiscoveredException) {
                refusedWithoutEndpoint = true
            }
            assertTrue(refusedWithoutEndpoint)

            // Network 1 discovered -> hits serverA
            endpointMgr.setConnectedEndpoint(serverA.url("/"))
            serverA.enqueue(MockResponse().setResponseCode(200).setBody("""{"server":"A"}"""))
            val respA = client.newCall(Request.Builder().url("http://agribot.invalid/api/ping").get().build()).execute()
            assertEquals("""{"server":"A"}""", respA.body?.string())

            // Simulate connection lost on Wi-Fi change -> clears stale IP and reconnects to serverB
            endpointMgr.reportConnectionLost(serverA.url("/"))
            assertNull(endpointMgr.getResolvedHttpUrl())
            assertTrue(endpointMgr.connectionState.value is ServerConnectionState.Reconnecting)

            endpointMgr.setConnectedEndpoint(serverB.url("/"))
            serverB.enqueue(MockResponse().setResponseCode(200).setBody("""{"server":"B"}"""))
            val respB = client.newCall(Request.Builder().url("http://agribot.invalid/api/ping").get().build()).execute()
            assertEquals("""{"server":"B"}""", respB.body?.string())
        } finally {
            serverA.shutdown()
            serverB.shutdown()
            serverPathway.shutdown()
            degradedServer.shutdown()
            wrongServer.shutdown()
        }
    }

    @Test
    fun coordinatorConnectsWithManualFallbackWhenMdnsFailsOrReturnsUnhealthyService() = runTest {
        ApplicationProvider.getApplicationContext<Context>()
        val manualGateway = MockWebServer()
        val staleNsdServer = MockWebServer()
        manualGateway.start()
        staleNsdServer.start()

        try {
            val store = buildStore("manual_fallback.preferences_pb")
            val endpointMgr = ServerEndpointManager()
            val nsd = mockk<AgriBotNsdDiscovery>()
            coEvery { nsd.discoverBackend(any()) } returns null

            val coordinator = BackendConnectionCoordinator(
                nsdDiscovery = nsd,
                endpointManager = endpointMgr,
                healthChecker = BackendHealthChecker(),
                connectivityObserver = onlineConnectivity(),
                localStore = store,
            )

            // 1. User enters manual Server URL -> connects and is saved
            manualGateway.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agri-gateway"}""")
            )
            val manualOk = coordinator.saveManualFallbackAndConnect(manualGateway.url("/").toString())
            assertTrue(manualOk)
            val connectedState = endpointMgr.connectionState.value as ServerConnectionState.Connected
            assertTrue(connectedState.isManualFallback)
            assertEquals(manualGateway.url("/"), endpointMgr.getResolvedHttpUrl())

            // 2. Active manual connection stays preserved during non-reconnect ensureConnectedForLogin
            manualGateway.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agri-gateway"}""")
            )
            assertTrue(coordinator.ensureConnectedForLogin())
            assertEquals(manualGateway.url("/"), endpointMgr.getResolvedHttpUrl())

            // 3. Even if NSD returns a host whose /health mismatches or fails, coordinator does NOT abort early:
            //    it still falls back cleanly to the saved manual URL (Step C).
            staleNsdServer.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"unrelated"}""")
            )
            coEvery { nsd.discoverBackend(any()) } returns DiscoveredBackendService(
                serviceName = "AgriBot Backend",
                hostAddress = staleNsdServer.hostName,
                port = staleNsdServer.port,
                attributes = mapOf("app" to "agribot", "service" to "agri-gateway"),
            )
            endpointMgr.clearResolvedEndpoint(ServerConnectionState.SearchingForServer)
            manualGateway.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agri-gateway"}""")
            )
            assertTrue(coordinator.discoverAndVerifyOnce(isReconnect = false))
            assertTrue((endpointMgr.connectionState.value as ServerConnectionState.Connected).isManualFallback)
            assertEquals(manualGateway.url("/"), endpointMgr.getResolvedHttpUrl())

            // 4. When NSD times out (returns null), saved manual URL still recovers connectivity.
            coEvery { nsd.discoverBackend(any()) } returns null
            endpointMgr.clearResolvedEndpoint(ServerConnectionState.SearchingForServer)
            manualGateway.enqueue(
                MockResponse().setResponseCode(200)
                    .setBody("""{"status":"ok","service":"agri-gateway"}""")
            )
            assertTrue(coordinator.discoverAndVerifyOnce(isReconnect = false))
            assertTrue((endpointMgr.connectionState.value as ServerConnectionState.Connected).isManualFallback)
            assertEquals(manualGateway.url("/"), endpointMgr.getResolvedHttpUrl())
        } finally {
            manualGateway.shutdown()
            staleNsdServer.shutdown()
        }
    }
}
