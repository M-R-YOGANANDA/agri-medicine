package com.agribot

import android.content.Context
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.test.core.app.ApplicationProvider
import androidx.work.ListenableWorker
import androidx.work.testing.TestListenableWorkerBuilder
import com.agribot.core.network.ConnectivityObserver
import com.agribot.core.network.NetworkChangeEvent
import com.agribot.core.security.SecretCipher
import com.agribot.data.api.AgriBotApiService
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.data.repository.AlertRepository
import com.agribot.data.repository.DeviceRepository
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertStatus
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import com.agribot.domain.model.DeliveryTrackingState
import com.agribot.notifications.AgriBotNotificationManager
import com.agribot.notifications.AlertQueue
import com.agribot.notifications.AlertScheduler
import com.agribot.notifications.FirebaseConfigChecker
import com.agribot.voice.AndroidTextToSpeechManager
import com.agribot.voice.LanguageManager
import com.agribot.voice.SpeakOutcome
import com.agribot.voice.SpeechSynthesizer
import com.agribot.voice.TtsLanguageAvailability
import com.agribot.voice.VoiceAlertManager
import com.agribot.worker.BootRestoreWorker
import io.mockk.coEvery
import io.mockk.coVerify
import io.mockk.every
import io.mockk.mockk
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.cancelAndJoin
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.job
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import okhttp3.MediaType.Companion.toMediaType
import okhttp3.ResponseBody.Companion.toResponseBody
import org.junit.Assert.assertEquals
import org.junit.Assert.assertFalse
import org.junit.Assert.assertNull
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import retrofit2.Response
import java.io.File
import java.time.Instant
import java.time.temporal.ChronoUnit

@RunWith(RobolectricTestRunner::class)
class OfflineStorageAndSyncTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    private val testCipher = object : SecretCipher {
        override fun encrypt(plainText: String) = "enc:$plainText"
        override fun decrypt(cipherText: String) =
            if (cipherText.startsWith("enc:")) cipherText.removePrefix("enc:") else null
    }

    @Test
    fun sessionAndLangPersist() = runTest {
        val backingFile = File(tempFolder.root, "session_persist.preferences_pb")
        val scope1 = CoroutineScope(SupervisorJob() + Dispatchers.IO)
        val ds1 = PreferenceDataStoreFactory.create(scope = scope1) { backingFile }
        val store1 = AgriBotLocalStore(ds1, testCipher, json)

        store1.saveSession(
            accessToken = "acc-123",
            refreshToken = "ref-456",
            userId = "usr-1",
            farmerId = "FMR-1",
            fullName = "Ramesh Nayak",
            language = AppLanguage.KANNADA,
        )
        scope1.coroutineContext.job.cancelAndJoin()

        val scope2 = CoroutineScope(SupervisorJob() + Dispatchers.IO)
        val ds2 = PreferenceDataStoreFactory.create(scope = scope2) { backingFile }
        val store2 = AgriBotLocalStore(ds2, testCipher, json)

        assertTrue(store2.isLoggedInFlow.first())
        assertEquals("acc-123", store2.getAccessToken())
        assertEquals("ref-456", store2.getRefreshToken())
        assertEquals(AppLanguage.KANNADA, store2.getSelectedLanguage())

        store2.clearSessionKeepLanguage()
        assertFalse(store2.isLoggedInFlow.first())
        assertNull(store2.getAccessToken())
        assertEquals(AppLanguage.KANNADA, store2.getSelectedLanguage())
        scope2.coroutineContext.job.cancelAndJoin()
    }

    @Test
    fun dupAlertsAndOfflineSync() = runTest {
        val backingFile = File(tempFolder.root, "offline_sync.preferences_pb")
        val ds = PreferenceDataStoreFactory.create(scope = backgroundScope) { backingFile }
        val store = AgriBotLocalStore(ds, testCipher, json)
        store.saveSession("tok", "ref", "u1", "FMR-1", "Ramesh", AppLanguage.HINDI)

        val sampleAlert = AgriculturalAlert(
            alertId = "ALT-DUP-1",
            farmerId = "FMR-1",
            alertType = AlertType.PHI_RESTRICTION,
            priority = AlertPriority.CRITICAL,
            status = AlertStatus.ACTIVE,
            titles = mapOf("en" to "Do not harvest"),
            messages = mapOf("en" to "Wait 5 days"),
            createdAtIso = Instant.now().toString(),
            expiresAtIso = Instant.now().plus(6, ChronoUnit.HOURS).toString(),
            deliveryState = DeliveryTrackingState.DELIVERED,
        )

        assertTrue(store.insertIncomingAlertIfNew(sampleAlert))
        assertFalse("Duplicate alert_id must not re-trigger", store.insertIncomingAlertIfNew(sampleAlert))

        val onlineFlow = MutableStateFlow(false)
        val eventsFlow = MutableStateFlow<NetworkChangeEvent>(NetworkChangeEvent.Disconnected)
        val connectivity = object : ConnectivityObserver {
            override val isOnlineFlow = onlineFlow
            override val networkChangeEvents = eventsFlow
            override fun isCurrentlyOnline() = onlineFlow.value
            override fun isOnWifiOrEthernet() = onlineFlow.value
        }

        val apiService = mockk<AgriBotApiService>(relaxed = true)
        coEvery { apiService.acknowledgeAlert(any(), any()) } returns
            Response.success(com.agribot.data.dto.GenericStatusResponseDto("ok", "ack"))
        // Refresh farmer profile & optional mobile alerts/notifications fallback
        coEvery { apiService.getFarmerProfile() } returns Response.success(
            com.agribot.data.dto.ExistingFarmerProfileWrapperDto()
        )
        coEvery { apiService.getAllAlerts() } returns
            Response.success(com.agribot.data.dto.AlertListResponseDto(emptyList(), 0, 0))
        coEvery { apiService.getConfig() } returns
            Response.success(com.agribot.data.dto.MobileConfigResponseDto("+918000000000", "+918000000001"))

        val context = ApplicationProvider.getApplicationContext<Context>()
        val lm = LanguageManager(context, store)
        val tts = mockk<SpeechSynthesizer>(relaxed = true).apply {
            every { availabilityFlow } returns MutableStateFlow(TtsLanguageAvailability.Available(AppLanguage.HINDI))
        }
        val voiceMgr = VoiceAlertManager(AlertQueue(), store, lm, tts)
        val nm = mockk<AgriBotNotificationManager>(relaxed = true)
        val scheduler = mockk<AlertScheduler>(relaxed = true)
        val deviceRepo = DeviceRepository(apiService, store, FirebaseConfigChecker(context))
        val repo = AlertRepository(apiService, store, deviceRepo, connectivity, voiceMgr, scheduler, nm, lm)

        // Acknowledge while offline -> saved locally with pendingSync = true, zero network call yet
        repo.acknowledgeAlert("ALT-DUP-1", "android_dashboard")
        val afterOfflineAck = store.getAlertsSnapshot().first { it.alertId == "ALT-DUP-1" }
        assertTrue(afterOfflineAck.acknowledged)
        assertTrue(afterOfflineAck.pendingSync)
        assertEquals(1, store.getPendingAcks().size)
        coVerify(exactly = 0) { apiService.acknowledgeAlert("ALT-DUP-1", any()) }

        // Connectivity returns -> pending acknowledgment uploads & clears queue
        onlineFlow.value = true
        assertTrue(repo.syncAlertsAndPendingAcks())
        coVerify(exactly = 1) { apiService.acknowledgeAlert("ALT-DUP-1", any()) }
        assertTrue(store.getPendingAcks().isEmpty())
        assertFalse(store.getAlertsSnapshot().first { it.alertId == "ALT-DUP-1" }.pendingSync)
    }

    @Test
    fun bootRestoreActiveAlertsOnly() = runTest {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val backingFile = File(tempFolder.root, "boot_restore.preferences_pb")
        val ds = PreferenceDataStoreFactory.create(scope = backgroundScope) { backingFile }
        val store = AgriBotLocalStore(ds, testCipher, json)
        store.saveSession("tok", "ref", "u1", "FMR-1", "Ramesh", AppLanguage.TELUGU)

        val activeAlert = AgriculturalAlert(
            alertId = "ALT-ACTIVE-1",
            farmerId = "FMR-1",
            alertType = AlertType.AVOID_SPRAYING,
            priority = AlertPriority.CRITICAL,
            status = AlertStatus.ACTIVE,
            titles = emptyMap(),
            messages = emptyMap(),
            createdAtIso = Instant.now().toString(),
            expiresAtIso = Instant.now().plus(4, ChronoUnit.HOURS).toString(),
        )
        val expiredAlert = activeAlert.copy(
            alertId = "ALT-EXPIRED-2",
            expiresAtIso = Instant.now().minus(1, ChronoUnit.HOURS).toString(),
        )
        store.mergeAlerts(listOf(activeAlert, expiredAlert))

        val nm = mockk<AgriBotNotificationManager>(relaxed = true)
        val scheduler = mockk<AlertScheduler>(relaxed = true)
        val lm = LanguageManager(context, store)

        val worker = TestListenableWorkerBuilder<BootRestoreWorker>(context)
            .setWorkerFactory(object : androidx.work.WorkerFactory() {
                override fun createWorker(
                    appContext: Context,
                    workerClassName: String,
                    workerParameters: androidx.work.WorkerParameters,
                ): ListenableWorker = BootRestoreWorker(appContext, workerParameters, store, nm, scheduler, lm)
            })
            .build()

        val result = worker.doWork()
        assertEquals(ListenableWorker.Result.success(), result)
        io.mockk.verify(exactly = 1) { scheduler.scheduleNextRepeat(match { it.alertId == "ALT-ACTIVE-1" }, any(), any()) }
        io.mockk.verify(exactly = 0) { scheduler.scheduleNextRepeat(match { it.alertId == "ALT-EXPIRED-2" }, any(), any()) }
    }
}
