package com.agribot.notifications

import com.agribot.data.dto.AlertDto
import com.agribot.data.local.AgriBotLocalStore
import com.agribot.data.models.toDomain
import com.agribot.data.repository.DeviceRepository
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertStatus
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.DeliveryTrackingState
import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage
import dagger.hilt.android.AndroidEntryPoint
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.serialization.json.Json
import java.time.Instant
import javax.inject.Inject

/**
 * Handles Firebase Cloud Messaging token refreshes and incoming agricultural alert payloads
 * even when the application UI is closed.
 */
@AndroidEntryPoint
class AgriBotMessagingService : FirebaseMessagingService() {

    @Inject lateinit var localStore: AgriBotLocalStore
    @Inject lateinit var deviceRepository: DeviceRepository
    @Inject lateinit var alertProcessor: AlertProcessor
    @Inject lateinit var json: Json

    private val serviceScope = CoroutineScope(SupervisorJob() + Dispatchers.IO)

    override fun onNewToken(token: String) {
        super.onNewToken(token)
        serviceScope.launch {
            localStore.saveFcmToken(token)
            deviceRepository.syncDeviceToken(token)
        }
    }

    override fun onMessageReceived(remoteMessage: RemoteMessage) {
        super.onMessageReceived(remoteMessage)
        val alert = parseRemoteMessage(remoteMessage, json) ?: return
        serviceScope.launch {
            alertProcessor.processIncomingAlert(alert, fromPushChannel = true)
        }
    }

    companion object {
        /**
         * Parses FCM data map (supports either a JSON "payload" field or flat FCM data keys).
         */
        fun parseRemoteMessage(message: RemoteMessage, json: Json): AgriculturalAlert? =
            parseDataMap(message.data, json)

        fun parseDataMap(data: Map<String, String>, json: Json): AgriculturalAlert? {
            if (data.isEmpty()) return null

            val rawJson = data["payload"] ?: data["alert"]
            if (!rawJson.isNullOrBlank()) {
                val dto = runCatching { json.decodeFromString<AlertDto>(rawJson) }.getOrNull()
                if (dto != null) {
                    return dto.toDomain()
                }
            }

            val alertId = data["alert_id"]?.takeIf { it.isNotBlank() } ?: return null
            val farmerId = data["farmer_id"].orEmpty()
            val alertType = AlertType.fromWire(data["alert_type"])
            val priority = AlertPriority.fromWire(data["priority"])
            val status = AlertStatus.fromWire(data["status"])

            val titles = buildMap {
                data["title_json"]?.let { raw ->
                    runCatching { json.decodeFromString<Map<String, String>>(raw) }
                        .getOrNull()?.let { putAll(it) }
                }
                listOf("kn", "en", "hi", "te").forEach { code ->
                    data["title_$code"]?.takeIf { it.isNotBlank() }?.let { put(code, it) }
                }
            }

            val messages = buildMap {
                data["message_json"]?.let { raw ->
                    runCatching { json.decodeFromString<Map<String, String>>(raw) }
                        .getOrNull()?.let { putAll(it) }
                }
                listOf("kn", "en", "hi", "te").forEach { code ->
                    data["message_$code"]?.takeIf { it.isNotBlank() }?.let { put(code, it) }
                }
            }

            val voiceScripts = buildMap {
                data["voice_json"]?.let { raw ->
                    runCatching { json.decodeFromString<Map<String, String>>(raw) }
                        .getOrNull()?.let { putAll(it) }
                }
                listOf("kn", "en", "hi", "te").forEach { code ->
                    data["voice_$code"]?.takeIf { it.isNotBlank() }?.let { put(code, it) }
                }
            }

            return AgriculturalAlert(
                alertId = alertId,
                farmerId = farmerId,
                fieldId = data["field_id"],
                fieldName = data["field_name"],
                cropName = data["crop_name"],
                alertType = alertType,
                priority = priority,
                status = status,
                titles = titles,
                messages = messages,
                voiceScripts = voiceScripts,
                createdAtIso = data["created_at"] ?: Instant.now().toString(),
                expiresAtIso = data["expires_at"],
                requiresAcknowledgment = data["requires_acknowledgment"]?.toBooleanStrictOrNull() ?: true,
                acknowledged = data["acknowledged"]?.toBooleanStrictOrNull() ?: false,
                deliveryState = DeliveryTrackingState.DELIVERED,
                repeatIntervalMinutesOverride = data["repeat_interval_minutes"]?.toLongOrNull(),
            )
        }
    }
}
