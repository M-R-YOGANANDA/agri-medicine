package com.agribot.notifications

import com.agribot.core.utils.DateTimeUtils
import com.agribot.data.api.AgriBotApiService
import com.agribot.data.dto.DeliveryAckRequestDto
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.voice.LanguageManager
import com.agribot.voice.VoiceAlertManager
import kotlinx.coroutines.flow.first
import java.time.Instant
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Central pipeline for every incoming alert (FCM push or local debug simulator):
 * 1. Validates alert belongs to logged-in farmer.
 * 2. Prevents duplicate delivery/notifications using alert_id idempotency.
 * 3. Reports delivery separately from farmer acknowledgment.
 * 4. Posts localized notification + enqueues regional voice announcement + schedules repeat until acknowledged.
 */
@Singleton
class AlertProcessor @Inject constructor(
    private val localStore: AgriBotLocalStore,
    private val apiService: AgriBotApiService,
    private val notificationManager: AgriBotNotificationManager,
    private val voiceAlertManager: VoiceAlertManager,
    private val alertScheduler: AlertScheduler,
    private val languageManager: LanguageManager,
) {
    suspend fun processIncomingAlert(
        alert: AgriculturalAlert,
        fromPushChannel: Boolean,
    ): Boolean {
        val session = localStore.sessionFlow.first() ?: return false
        if (!session.isLoggedIn) return false

        // Enforce tenant boundary: ignore any message intended for another farmer
        if (alert.farmerId.isNotBlank() &&
            session.farmerId.isNotBlank() &&
            alert.farmerId != session.farmerId
        ) {
            return false
        }

        val now = Instant.now()
        if (alert.isExpired(now) || alert.isCancelled() || alert.acknowledged) {
            localStore.insertIncomingAlertIfNew(alert)
            alertScheduler.cancelAlertRepeat(alert.alertId)
            voiceAlertManager.stopForAcknowledgedAlert(alert.alertId)
            notificationManager.cancelNotification(alert.alertId)
            return false
        }

        val isNew = localStore.insertIncomingAlertIfNew(alert)
        if (!isNew) {
            // Duplicate push prevention: already processed this active alert
            return false
        }

        if (fromPushChannel) {
            val deviceId = localStore.getOrCreateDeviceId()
            runCatching {
                apiService.reportAlertDelivered(
                    alertId = alert.alertId,
                    request = DeliveryAckRequestDto(
                        deliveredAt = DateTimeUtils.nowUtcIso(),
                        deviceId = deviceId,
                        channel = "fcm",
                    )
                )
            }
        }

        val language = languageManager.getSelectedLanguage()
        val shown = notificationManager.showAlertNotification(alert, language, isReminder = false)
        if (shown) {
            localStore.markAlertDisplayed(alert.alertId)
        }

        voiceAlertManager.enqueueAndSpeakIfReady(alert)

        val config = localStore.configFlow.first()
        alertScheduler.scheduleNextRepeat(alert, config, now)
        return true
    }
}
