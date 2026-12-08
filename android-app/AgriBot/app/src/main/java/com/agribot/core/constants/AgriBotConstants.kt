package com.agribot.core.constants

object AgriBotConstants {
    const val DATASTORE_NAME = "agribot_secure_prefs"

    // Notification channels
    const val CHANNEL_CRITICAL = "agribot_critical_alerts"
    const val CHANNEL_WARNING = "agribot_warning_alerts"
    const val CHANNEL_ADVISORY = "agribot_advisory_alerts"

    // Default configurable repeat intervals (minutes), overridden by /api/mobile/config when online
    const val DEFAULT_CRITICAL_REPEAT_MINUTES = 2L
    const val DEFAULT_WARNING_REPEAT_MINUTES = 5L
    const val DEFAULT_ADVISORY_REMINDER_MINUTES = 15L
    const val MIN_WORKMANAGER_PERIODIC_MINUTES = 15L

    // Speech and anti-loop safeguards
    const val MAX_AUTO_SPEAK_ATTEMPTS_PER_ALERT = 12
    const val ALERT_EXPIRE_CHECK_INTERVAL_MS = 60_000L

    // Broadcast & Notification Intent Actions
    const val ACTION_ACK_FROM_NOTIFICATION = "com.agribot.ACTION_ACK_ALERT"
    const val EXTRA_ALERT_ID = "extra_alert_id"

    // WorkManager Unique Work Names
    const val WORK_SYNC_PENDING_ACKS = "agribot_sync_pending_acks"
    const val WORK_REFRESH_ALERTS = "agribot_refresh_alerts"
    const val WORK_REPEAT_VOICE_PREFIX = "agribot_repeat_voice_"
}
