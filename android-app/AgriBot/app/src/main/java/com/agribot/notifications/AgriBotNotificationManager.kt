package com.agribot.notifications

import android.Manifest
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.os.Build
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.content.ContextCompat
import com.agribot.MainActivity
import com.agribot.R
import com.agribot.core.constants.AgriBotConstants
import com.agribot.data.repository.AlertRepository
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AppLanguage
import com.agribot.voice.LanguageManager
import dagger.hilt.android.AndroidEntryPoint
import dagger.hilt.android.qualifiers.ApplicationContext
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import javax.inject.Inject
import javax.inject.Singleton

@Singleton
class AgriBotNotificationManager @Inject constructor(
    @ApplicationContext private val context: Context,
    private val languageManager: LanguageManager,
) {
    private val systemManager =
        context.getSystemService(Context.NOTIFICATION_SERVICE) as NotificationManager

    fun ensureNotificationChannels(language: AppLanguage) {
        val critical = NotificationChannel(
            AgriBotConstants.CHANNEL_CRITICAL,
            languageManager.getString(language, R.string.channel_critical_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = languageManager.getString(language, R.string.channel_critical_desc)
            enableVibration(true)
            setShowBadge(true)
        }

        val warning = NotificationChannel(
            AgriBotConstants.CHANNEL_WARNING,
            languageManager.getString(language, R.string.channel_warning_name),
            NotificationManager.IMPORTANCE_HIGH
        ).apply {
            description = languageManager.getString(language, R.string.channel_warning_desc)
            enableVibration(true)
        }

        val advisory = NotificationChannel(
            AgriBotConstants.CHANNEL_ADVISORY,
            languageManager.getString(language, R.string.channel_advisory_name),
            NotificationManager.IMPORTANCE_DEFAULT
        ).apply {
            description = languageManager.getString(language, R.string.channel_advisory_desc)
        }

        systemManager.createNotificationChannels(listOf(critical, warning, advisory))
    }

    fun hasNotificationPermission(): Boolean {
        if (Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU) return true
        return ContextCompat.checkSelfPermission(
            context,
            Manifest.permission.POST_NOTIFICATIONS
        ) == PackageManager.PERMISSION_GRANTED
    }

    fun showAlertNotification(
        alert: AgriculturalAlert,
        language: AppLanguage,
        isReminder: Boolean = false,
    ): Boolean {
        if (!hasNotificationPermission()) return false
        ensureNotificationChannels(language)

        val channelId = when (alert.priority) {
            AlertPriority.CRITICAL -> AgriBotConstants.CHANNEL_CRITICAL
            AlertPriority.WARNING -> AgriBotConstants.CHANNEL_WARNING
            AlertPriority.ADVISORY, AlertPriority.INFO -> AgriBotConstants.CHANNEL_ADVISORY
        }

        val title = languageManager.resolveAlertTitle(alert, language)
        val body = buildString {
            if (!alert.cropName.isNullOrBlank()) {
                append(alert.cropName)
                if (!alert.fieldName.isNullOrBlank()) append(" · ${alert.fieldName}")
                append(" — ")
            }
            append(languageManager.resolveAlertMessage(alert, language))
        }

        val openIntent = Intent(context, MainActivity::class.java).apply {
            flags = Intent.FLAG_ACTIVITY_NEW_TASK or Intent.FLAG_ACTIVITY_CLEAR_TOP
            putExtra(AgriBotConstants.EXTRA_ALERT_ID, alert.alertId)
        }
        val openPending = PendingIntent.getActivity(
            context,
            notificationIdFor(alert.alertId),
            openIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val ackIntent = Intent(context, AlertActionReceiver::class.java).apply {
            action = AgriBotConstants.ACTION_ACK_FROM_NOTIFICATION
            putExtra(AgriBotConstants.EXTRA_ALERT_ID, alert.alertId)
        }
        val ackPending = PendingIntent.getBroadcast(
            context,
            notificationIdFor(alert.alertId) + 10000,
            ackIntent,
            PendingIntent.FLAG_UPDATE_CURRENT or PendingIntent.FLAG_IMMUTABLE
        )

        val ackText = languageManager.getString(language, R.string.dashboard_ack_button)

        val priorityCompat = when (alert.priority) {
            AlertPriority.CRITICAL -> NotificationCompat.PRIORITY_MAX
            AlertPriority.WARNING -> NotificationCompat.PRIORITY_HIGH
            AlertPriority.ADVISORY, AlertPriority.INFO -> NotificationCompat.PRIORITY_DEFAULT
        }

        val builder = NotificationCompat.Builder(context, channelId)
            .setSmallIcon(R.drawable.ic_agribot_notification)
            .setColor(ContextCompat.getColor(context, R.color.agri_green))
            .setContentTitle(title)
            .setContentText(body)
            .setStyle(NotificationCompat.BigTextStyle().bigText(body))
            .setPriority(priorityCompat)
            .setCategory(
                if (alert.priority == AlertPriority.CRITICAL) {
                    NotificationCompat.CATEGORY_ALARM
                } else {
                    NotificationCompat.CATEGORY_REMINDER
                }
            )
            .setContentIntent(openPending)
            .setAutoCancel(false)
            .setOngoing(alert.priority == AlertPriority.CRITICAL && alert.requiresAcknowledgment)
            .setOnlyAlertOnce(isReminder)
            .addAction(0, ackText, ackPending)

        return runCatching {
            NotificationManagerCompat.from(context).notify(notificationIdFor(alert.alertId), builder.build())
            true
        }.getOrDefault(false)
    }

    fun cancelNotification(alertId: String) {
        NotificationManagerCompat.from(context).cancel(notificationIdFor(alertId))
    }

    fun cancelAllNotifications() {
        NotificationManagerCompat.from(context).cancelAll()
    }

    private fun notificationIdFor(alertId: String): Int = (alertId.hashCode() and 0x7FFFFFFF).coerceAtLeast(1)
}

@AndroidEntryPoint
class AlertActionReceiver : BroadcastReceiver() {

    @Inject lateinit var alertRepository: AlertRepository

    override fun onReceive(context: Context, intent: Intent) {
        if (intent.action != AgriBotConstants.ACTION_ACK_FROM_NOTIFICATION) return
        val alertId = intent.getStringExtra(AgriBotConstants.EXTRA_ALERT_ID) ?: return
        val pendingResult = goAsync()
        CoroutineScope(SupervisorJob() + Dispatchers.IO).launch {
            try {
                alertRepository.acknowledgeAlert(alertId = alertId, source = "notification_action")
            } finally {
                pendingResult.finish()
            }
        }
    }
}
