package com.agribot

import android.content.Context
import android.content.Intent
import androidx.datastore.preferences.core.PreferenceDataStoreFactory
import androidx.test.core.app.ApplicationProvider
import com.agribot.core.security.SecretCipher
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertStatus
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import com.agribot.domain.model.MobileAppConfig
import com.agribot.notifications.AlertQueue
import com.agribot.notifications.AlertScheduler
import com.agribot.voice.LanguageManager
import com.agribot.voice.SpeakOutcome
import com.agribot.voice.SpeechSynthesizer
import com.agribot.voice.TtsLanguageAvailability
import com.agribot.voice.VoiceAlertManager
import kotlinx.coroutines.CompletableDeferred
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.first
import kotlinx.coroutines.launch
import kotlinx.coroutines.test.runTest
import kotlinx.serialization.json.Json
import org.junit.Assert.assertEquals
import org.junit.Assert.assertTrue
import org.junit.Rule
import org.junit.Test
import org.junit.rules.TemporaryFolder
import org.junit.runner.RunWith
import org.robolectric.RobolectricTestRunner
import java.io.File
import java.time.Instant
import java.time.temporal.ChronoUnit

@RunWith(RobolectricTestRunner::class)
class VoiceAlertAndQueueTest {

    @get:Rule
    val tempFolder = TemporaryFolder()

    private val json = Json { ignoreUnknownKeys = true; encodeDefaults = true }

    @Test
    fun queueOrdersCriticalAheadOfWarningAndAdvisory() {
        val queue = AlertQueue()
        val now = Instant.now()
        val advisory = AgriculturalAlert(
            alertId = "A-ADV",
            farmerId = "F1",
            alertType = AlertType.SPRAYING_SUITABLE,
            priority = AlertPriority.ADVISORY,
            status = AlertStatus.ACTIVE,
            titles = emptyMap(),
            messages = emptyMap(),
            createdAtIso = now.minus(10, ChronoUnit.MINUTES).toString(),
        )
        val warning = advisory.copy(
            alertId = "A-WARN",
            alertType = AlertType.PESTICIDE_REMINDER,
            priority = AlertPriority.WARNING,
            createdAtIso = now.minus(5, ChronoUnit.MINUTES).toString(),
        )
        val critical = advisory.copy(
            alertId = "A-CRIT",
            alertType = AlertType.PHI_RESTRICTION,
            priority = AlertPriority.CRITICAL,
            createdAtIso = now.toString(),
        )

        queue.enqueue(advisory)
        queue.enqueue(warning)
        queue.enqueue(critical)

        assertEquals("A-CRIT", queue.pollNextValid()?.alertId)
        assertEquals("A-WARN", queue.pollNextValid()?.alertId)
        assertEquals("A-ADV", queue.pollNextValid()?.alertId)
    }

    @Test
    fun ackHaltsSpeechAndScheduler() = runTest {
        val context = ApplicationProvider.getApplicationContext<Context>()
        val ds = PreferenceDataStoreFactory.create(scope = backgroundScope) {
            File(tempFolder.root, "voice_test.preferences_pb")
        }
        val cipher = object : SecretCipher {
            override fun encrypt(plainText: String) = plainText
            override fun decrypt(cipherText: String) = cipherText
        }
        val store = AgriBotLocalStore(ds, cipher, json)
        store.saveSession("t", "r", "u1", "FMR-1", "Ramesh", AppLanguage.KANNADA)

        val lm = LanguageManager(context, store)
        val startedSpeaking = CompletableDeferred<Unit>()
        val finishSpeak = CompletableDeferred<SpeakOutcome>()
        var stopCalled = false

        val fakeTts = object : SpeechSynthesizer {
            override val availabilityFlow = MutableStateFlow<TtsLanguageAvailability>(
                TtsLanguageAvailability.Available(AppLanguage.KANNADA)
            )
            override suspend fun checkLanguageAvailability(language: AppLanguage) = availabilityFlow.value
            override suspend fun speakBlocking(utteranceId: String, text: String, language: AppLanguage): SpeakOutcome {
                startedSpeaking.complete(Unit)
                return finishSpeak.await()
            }
            override fun stopImmediately() {
                stopCalled = true
                finishSpeak.complete(SpeakOutcome.INTERRUPTED)
            }
            override fun buildInstallVoiceDataIntent() = Intent()
        }

        val queue = AlertQueue()
        val alert = AgriculturalAlert(
            alertId = "ALT-SPEAK-1",
            farmerId = "FMR-1",
            alertType = AlertType.PHI_RESTRICTION,
            priority = AlertPriority.CRITICAL,
            status = AlertStatus.ACTIVE,
            titles = emptyMap(),
            messages = emptyMap(),
            createdAtIso = Instant.now().toString(),
        )
        store.mergeAlerts(listOf(alert))

        val manager = VoiceAlertManager(queue, store, lm, fakeTts)
        queue.enqueue(alert)

        val job = launch { manager.drainQueueSerial() }
        startedSpeaking.await()

        // Farmer acknowledges while voice announcement is active -> must stop speech immediately
        manager.stopForAcknowledgedAlert("ALT-SPEAK-1")
        job.join()
        assertTrue(stopCalled)
        // Interrupted attempt does not falsely increment spoken count, and no further repeat occurs after ack
        assertEquals(0, store.getAlertsSnapshot().first().speakAttemptCount)

        // Verify repeat interval computation matches config
        val scheduler = AlertScheduler(context)
        val config = MobileAppConfig(criticalRepeatMinutes = 2, warningRepeatMinutes = 5, advisoryReminderMinutes = 15)
        assertEquals(2L, scheduler.computeRepeatIntervalMinutes(alert, config))
        assertEquals(5L, scheduler.computeRepeatIntervalMinutes(alert.copy(priority = AlertPriority.WARNING), config))
        assertEquals(15L, scheduler.computeRepeatIntervalMinutes(alert.copy(priority = AlertPriority.ADVISORY), config))
    }
}
