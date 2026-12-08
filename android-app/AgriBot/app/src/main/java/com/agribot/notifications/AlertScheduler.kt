package com.agribot.notifications

import android.content.Context
import androidx.work.Constraints
import androidx.work.ExistingWorkPolicy
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.workDataOf
import com.agribot.core.constants.AgriBotConstants
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.MobileAppConfig
import com.agribot.worker.RepeatVoiceAlertWorker
import com.agribot.worker.SyncAlertsAndAcksWorker
import dagger.hilt.android.qualifiers.ApplicationContext
import java.time.Instant
import java.util.concurrent.TimeUnit
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Schedules priority-aware WorkManager voice repeat checks and connected-network sync jobs.
 * Avoids unrestricted background loops and stops scheduling upon acknowledgment, expiration, or attempt limit.
 */
@Singleton
class AlertScheduler @Inject constructor(
    @ApplicationContext private val context: Context,
) {
    private val workManager: WorkManager by lazy { WorkManager.getInstance(context) }

    fun computeRepeatIntervalMinutes(alert: AgriculturalAlert, config: MobileAppConfig): Long {
        alert.repeatIntervalMinutesOverride?.takeIf { it > 0 }?.let { return it }
        return when (alert.priority) {
            AlertPriority.CRITICAL -> config.criticalRepeatMinutes.coerceAtLeast(1L)
            AlertPriority.WARNING -> config.warningRepeatMinutes.coerceAtLeast(1L)
            AlertPriority.ADVISORY, AlertPriority.INFO -> config.advisoryReminderMinutes.coerceAtLeast(1L)
        }
    }

    fun scheduleNextRepeat(alert: AgriculturalAlert, config: MobileAppConfig, now: Instant = Instant.now()) {
        if (!alert.shouldSpeakOrRepeat(now)) {
            cancelAlertRepeat(alert.alertId)
            return
        }
        if (alert.speakAttemptCount >= AgriBotConstants.MAX_AUTO_SPEAK_ATTEMPTS_PER_ALERT) {
            cancelAlertRepeat(alert.alertId)
            return
        }

        val delayMinutes = computeRepeatIntervalMinutes(alert, config)
        val request = OneTimeWorkRequestBuilder<RepeatVoiceAlertWorker>()
            .setInitialDelay(delayMinutes, TimeUnit.MINUTES)
            .setInputData(workDataOf(AgriBotConstants.EXTRA_ALERT_ID to alert.alertId))
            .addTag(AgriBotConstants.WORK_REPEAT_VOICE_PREFIX + alert.alertId)
            .build()

        workManager.enqueueUniqueWork(
            AgriBotConstants.WORK_REPEAT_VOICE_PREFIX + alert.alertId,
            ExistingWorkPolicy.REPLACE,
            request
        )
    }

    fun cancelAlertRepeat(alertId: String) {
        workManager.cancelUniqueWork(AgriBotConstants.WORK_REPEAT_VOICE_PREFIX + alertId)
    }

    fun scheduleImmediateConnectedSync() {
        val constraints = Constraints.Builder()
            .setRequiredNetworkType(NetworkType.CONNECTED)
            .build()

        val request = OneTimeWorkRequestBuilder<SyncAlertsAndAcksWorker>()
            .setConstraints(constraints)
            .build()

        workManager.enqueueUniqueWork(
            AgriBotConstants.WORK_SYNC_PENDING_ACKS,
            ExistingWorkPolicy.REPLACE,
            request
        )
    }

    fun cancelAll() {
        workManager.cancelAllWork()
    }
}
