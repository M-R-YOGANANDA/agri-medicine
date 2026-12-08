package com.agribot.notifications

import com.agribot.BuildConfig
import com.agribot.core.utils.DateTimeUtils
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertStatus
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.DeliveryTrackingState
import kotlinx.coroutines.flow.first
import java.time.Instant
import java.time.temporal.ChronoUnit
import javax.inject.Inject
import javax.inject.Singleton

/**
 * Local Development Notification Simulator (Debug Builds Only).
 *
 * Only runs when BuildConfig.ALLOW_LOCAL_SIMULATOR is true and google-services.json
 * has not yet been provided. Lets developers test visual notifications, 4-language TTS,
 * priority queues, and alert acknowledgment locally without faking production FCM delivery.
 */
@Singleton
class LocalDevAlertSimulator @Inject constructor(
    private val localStore: AgriBotLocalStore,
    private val alertProcessor: AlertProcessor,
) {
    fun isSimulatorAvailable(firebaseConfigured: Boolean): Boolean =
        BuildConfig.ALLOW_LOCAL_SIMULATOR && !firebaseConfigured

    suspend fun emitLocalTestAlert(alertType: AlertType = AlertType.PHI_RESTRICTION): Boolean {
        if (!BuildConfig.ALLOW_LOCAL_SIMULATOR) return false
        val session = localStore.sessionFlow.first() ?: return false
        if (!session.isLoggedIn) return false

        val now = Instant.now()
        val sample = AgriculturalAlert(
            alertId = "DEV-SIM-${System.currentTimeMillis()}",
            farmerId = session.farmerId,
            fieldId = "FIELD-DEV-01",
            fieldName = "Hosur North Plot",
            cropName = "Paddy",
            alertType = alertType,
            priority = alertType.defaultPriority,
            status = AlertStatus.ACTIVE,
            titles = emptyMap(), // Falls back cleanly to localized res/values-* strings
            messages = emptyMap(),
            createdAtIso = DateTimeUtils.nowUtcIso(),
            expiresAtIso = now.plus(6, ChronoUnit.HOURS).toString(),
            requiresAcknowledgment = true,
            acknowledged = false,
            deliveryState = DeliveryTrackingState.DELIVERED,
        )
        return alertProcessor.processIncomingAlert(sample, fromPushChannel = false)
    }
}
