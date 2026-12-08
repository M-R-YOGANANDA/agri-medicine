package com.agribot.voice

import com.agribot.core.constants.AgriBotConstants
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AppLanguage
import com.agribot.notifications.AlertQueue
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.flow.MutableStateFlow
import kotlinx.coroutines.flow.StateFlow
import kotlinx.coroutines.flow.asStateFlow
import kotlinx.coroutines.launch
import kotlinx.coroutines.sync.Mutex
import kotlinx.coroutines.sync.withLock
import java.time.Instant
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Serializes regional-language voice announcements cleanly:
 * - Processes alerts one by one from AlertQueue (CRITICAL priority first).
 * - Checks fresh acknowledgment & expiration status right before speaking.
 * - Stops speech immediately when the spoken alert is acknowledged.
 */
@Singleton
class VoiceAlertManager @Inject constructor(
    private val alertQueue: AlertQueue,
    private val localStore: AgriBotLocalStore,
    private val languageManager: LanguageManager,
    private val ttsManager: SpeechSynthesizer,
) {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Default)
    private val processingMutex = Mutex()

    private val _currentlySpeakingAlertId = MutableStateFlow<String?>(null)
    val currentlySpeakingAlertId: StateFlow<String?> = _currentlySpeakingAlertId.asStateFlow()

    val ttsAvailabilityFlow: StateFlow<TtsLanguageAvailability> = ttsManager.availabilityFlow

    suspend fun refreshTtsAvailability(): TtsLanguageAvailability {
        val lang = languageManager.getSelectedLanguage()
        return ttsManager.checkLanguageAvailability(lang)
    }

    fun enqueueAndSpeakIfReady(alert: AgriculturalAlert) {
        if (!alert.shouldSpeakOrRepeat(Instant.now())) return
        if (alert.speakAttemptCount >= AgriBotConstants.MAX_AUTO_SPEAK_ATTEMPTS_PER_ALERT) return
        if (alertQueue.enqueue(alert)) {
            triggerQueueDrain()
        }
    }

    fun speakManualReplay(alert: AgriculturalAlert) {
        scope.launch {
            if (alert.isExpired(Instant.now()) || alert.isCancelled()) return@launch
            // Manual replay cancels any current utterance so the farmer hears the tapped card immediately
            ttsManager.stopImmediately()
            val language = languageManager.getSelectedLanguage()
            val script = languageManager.resolveVoiceUtterance(alert, language)
            _currentlySpeakingAlertId.value = alert.alertId
            ttsManager.speakBlocking("manual_${alert.alertId}_${System.currentTimeMillis()}", script, language)
            if (_currentlySpeakingAlertId.value == alert.alertId) {
                _currentlySpeakingAlertId.value = null
            }
        }
    }

    fun stopForAcknowledgedAlert(alertId: String) {
        alertQueue.remove(alertId)
        if (_currentlySpeakingAlertId.value == alertId) {
            _currentlySpeakingAlertId.value = null
            ttsManager.stopImmediately()
        }
    }

    fun stopAll() {
        alertQueue.clear()
        _currentlySpeakingAlertId.value = null
        ttsManager.stopImmediately()
    }

    fun buildInstallVoiceDataIntent() = ttsManager.buildInstallVoiceDataIntent()

    private fun triggerQueueDrain() {
        scope.launch {
            drainQueueSerial()
        }
    }

    internal suspend fun drainQueueSerial() {
        if (!processingMutex.tryLock()) return
        try {
            while (true) {
                val next = alertQueue.pollNextValid(Instant.now()) ?: break
                val latest = localStore.getAlertsSnapshot().firstOrNull { it.alertId == next.alertId } ?: next
                if (!latest.shouldSpeakOrRepeat(Instant.now())) continue
                if (latest.speakAttemptCount >= AgriBotConstants.MAX_AUTO_SPEAK_ATTEMPTS_PER_ALERT) continue

                val language: AppLanguage = languageManager.getSelectedLanguage()
                val script = languageManager.resolveVoiceUtterance(latest, language)

                _currentlySpeakingAlertId.value = latest.alertId
                val outcome = ttsManager.speakBlocking(
                    utteranceId = "alert_${latest.alertId}_${latest.speakAttemptCount + 1}",
                    text = script,
                    language = language,
                )
                if (_currentlySpeakingAlertId.value == latest.alertId) {
                    _currentlySpeakingAlertId.value = null
                }

                if (outcome == SpeakOutcome.SPOKEN) {
                    localStore.incrementSpeakAttempt(latest.alertId)
                }
            }
        } finally {
            processingMutex.unlock()
        }
    }
}
