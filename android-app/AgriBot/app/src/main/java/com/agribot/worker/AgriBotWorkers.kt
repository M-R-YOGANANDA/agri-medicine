package com.agribot.worker

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.hilt.work.HiltWorker
import androidx.work.CoroutineWorker
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import com.agribot.core.constants.AgriBotConstants
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.data.repository.AlertRepository
import com.agribot.notifications.AgriBotNotificationManager
import com.agribot.notifications.AlertScheduler
import com.agribot.voice.LanguageManager
import com.agribot.voice.VoiceAlertManager
import dagger.assisted.Assisted
import dagger.assisted.AssistedInject
import kotlinx.coroutines.flow.first
import java.time.Instant

/**
 * Executed by WorkManager on configured intervals (2m CRITICAL, 5m WARNING, 15m ADVISORY).
 * Verifies the alert is still active, unacknowledged, and non-expired before speaking again,
 * stopping cleanly instead of creating an infinite audio loop.
 */
@HiltWorker
class RepeatVoiceAlertWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val localStore: AgriBotLocalStore,
    private val alertRepository: AlertRepository,
    private val notificationManager: AgriBotNotificationManager,
    private val voiceAlertManager: VoiceAlertManager,
    private val alertScheduler: AlertScheduler,
    private val languageManager: LanguageManager,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val alertId = inputData.getString(AgriBotConstants.EXTRA_ALERT_ID) ?: return Result.success()
        val session = localStore.sessionFlow.first()
        if (session == null || !session.isLoggedIn) {
            return Result.success()
        }

        // Refresh latest server state if reachable so acknowledged/cancelled alerts from web stop immediately
        alertRepository.syncAlertsAndPendingAcks()

        val alert = localStore.getAlertsSnapshot().firstOrNull { it.alertId == alertId }
            ?: return Result.success()

        val now = Instant.now()
        if (!alert.shouldSpeakOrRepeat(now) ||
            alert.speakAttemptCount >= AgriBotConstants.MAX_AUTO_SPEAK_ATTEMPTS_PER_ALERT
        ) {
            notificationManager.cancelNotification(alertId)
            alertScheduler.cancelAlertRepeat(alertId)
            return Result.success()
        }

        val language = languageManager.getSelectedLanguage()
        notificationManager.showAlertNotification(alert, language, isReminder = true)
        voiceAlertManager.enqueueAndSpeakIfReady(alert)

        val config = localStore.configFlow.first()
        alertScheduler.scheduleNextRepeat(alert, config, now)
        return Result.success()
    }
}

/**
 * Synchronizes queued offline acknowledgments and pulls fresh backend alerts whenever network returns.
 */
@HiltWorker
class SyncAlertsAndAcksWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val localStore: AgriBotLocalStore,
    private val alertRepository: AlertRepository,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val session = localStore.sessionFlow.first()
        if (session == null || !session.isLoggedIn) return Result.success()

        val synced = alertRepository.syncAlertsAndPendingAcks()
        return if (synced) Result.success() else Result.retry()
    }
}

/**
 * Restores active alert notifications & repeat reminders after device reboot or app update.
 */
@HiltWorker
class BootRestoreWorker @AssistedInject constructor(
    @Assisted appContext: Context,
    @Assisted params: WorkerParameters,
    private val localStore: AgriBotLocalStore,
    private val notificationManager: AgriBotNotificationManager,
    private val alertScheduler: AlertScheduler,
    private val languageManager: LanguageManager,
) : CoroutineWorker(appContext, params) {

    override suspend fun doWork(): Result {
        val session = localStore.sessionFlow.first()
        if (session == null || !session.isLoggedIn) return Result.success()

        val alerts = localStore.getAlertsSnapshot()
        val config = localStore.configFlow.first()
        val language = languageManager.getSelectedLanguage()
        val now = Instant.now()

        for (alert in alerts) {
            if (alert.shouldSpeakOrRepeat(now)) {
                notificationManager.showAlertNotification(alert, language, isReminder = true)
                alertScheduler.scheduleNextRepeat(alert, config, now)
            }
        }
        alertScheduler.scheduleImmediateConnectedSync()
        return Result.success()
    }
}

class BootCompletedReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val action = intent.action ?: return
        if (action == Intent.ACTION_BOOT_COMPLETED || action == Intent.ACTION_MY_PACKAGE_REPLACED) {
            val request = OneTimeWorkRequestBuilder<BootRestoreWorker>().build()
            WorkManager.getInstance(context).enqueue(request)
        }
    }
}
