package com.agribot.ui.dashboard

import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxSize
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.lazy.LazyColumn
import androidx.compose.foundation.lazy.items
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircleOutline
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.RecordVoiceOver
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.agribot.R
import com.agribot.core.network.ServerConnectionState
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertType
import com.agribot.domain.model.AppLanguage
import com.agribot.ui.components.AlertCard
import com.agribot.ui.components.ConnectionStatusBanner
import com.agribot.ui.theme.AgriColors
import com.agribot.voice.TtsLanguageAvailability

/** Top-level LazyColumn feed extracted to keep Kotlin inline lambda class paths short on Windows. */
@Composable
fun AlertFeed(
    alerts: List<AgriculturalAlert>,
    language: AppLanguage,
    isOnline: Boolean,
    isRefreshing: Boolean,
    connectionState: ServerConnectionState,
    savedManualUrl: String? = null,
    hasNotifPerm: Boolean,
    showNotifPrompt: Boolean,
    ttsAvailability: TtsLanguageAvailability,
    currentlySpeakingAlertId: String?,
    showLocalDevSimulator: Boolean,
    resolveTitle: (AgriculturalAlert) -> String,
    resolveMessage: (AgriculturalAlert) -> String,
    resolvePriorityLabel: (AgriculturalAlert) -> String,
    onRetryDiscovery: () -> Unit,
    onManualFallbackSubmit: (String) -> Unit,
    onRequestNotifPerm: () -> Unit,
    onInstallTts: () -> Unit,
    onRefresh: () -> Unit,
    onSimAlert: (AlertType) -> Unit,
    onAcknowledge: (String) -> Unit,
    onListenAgain: (AgriculturalAlert) -> Unit,
) {
    LazyColumn(
        modifier = Modifier.fillMaxSize(),
        contentPadding = PaddingValues(horizontal = 16.dp, vertical = 14.dp),
        verticalArrangement = Arrangement.spacedBy(12.dp),
    ) {
        if (!isOnline) {
            item(key = "offline_banner") {
                StatusBanner(
                    icon = Icons.Rounded.CloudOff,
                    text = stringResource(R.string.dashboard_offline_banner),
                    bg = AgriColors.OrangeBg,
                    border = AgriColors.OrangeAccent,
                    fg = AgriColors.OrangeText,
                )
            }
        }

        if (isOnline) {
            item(key = "conn_status_banner") {
                ConnectionStatusBanner(
                    state = connectionState,
                    savedManualUrl = savedManualUrl,
                    onRetryDiscovery = onRetryDiscovery,
                    onManualFallbackSubmit = onManualFallbackSubmit,
                )
            }
        }

        if (!hasNotifPerm && showNotifPrompt) {
            item(key = "notif_perm_banner") {
                ActionBanner(
                    icon = Icons.Rounded.NotificationsActive,
                    text = stringResource(R.string.notification_permission_banner),
                    actionText = stringResource(R.string.notification_allow_button),
                    bg = AgriColors.BlueBg,
                    border = AgriColors.BlueAccent,
                    fg = AgriColors.BlueText,
                    onAction = onRequestNotifPerm,
                )
            }
        }

        if (ttsAvailability is TtsLanguageAvailability.MissingVoiceData ||
            ttsAvailability is TtsLanguageAvailability.Unsupported
        ) {
            item(key = "tts_banner") {
                ActionBanner(
                    icon = Icons.Rounded.RecordVoiceOver,
                    text = stringResource(R.string.tts_missing_banner, language.nativeDisplayName),
                    actionText = if (ttsAvailability is TtsLanguageAvailability.MissingVoiceData) {
                        stringResource(R.string.tts_install_button)
                    } else null,
                    bg = AgriColors.OrangeBg,
                    border = AgriColors.OrangeAccent,
                    fg = AgriColors.OrangeText,
                    onAction = onInstallTts,
                )
            }
        }

        if (showLocalDevSimulator) {
            item(key = "local_sim_bar") {
                Surface(
                    shape = RoundedCornerShape(14.dp),
                    color = Color(0xFFF1F5F9),
                    border = BorderStroke(1.dp, Color(0xFFCBD5E1)),
                    modifier = Modifier.fillMaxWidth(),
                ) {
                    Row(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.SpaceBetween,
                    ) {
                        Text(
                            text = "DEV SIMULATOR (FCM not configured)",
                            fontSize = 11.sp,
                            fontWeight = FontWeight.Bold,
                            color = Color(0xFF475569),
                        )
                        Row(horizontalArrangement = Arrangement.spacedBy(4.dp)) {
                            TextButton(
                                onClick = { onSimAlert(AlertType.PHI_RESTRICTION) },
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                            ) {
                                Text("Test Critical", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                            TextButton(
                                onClick = { onSimAlert(AlertType.SPRAYING_SUITABLE) },
                                contentPadding = PaddingValues(horizontal = 8.dp, vertical = 2.dp),
                            ) {
                                Text("Test Good", fontSize = 12.sp, fontWeight = FontWeight.Bold)
                            }
                        }
                    }
                }
            }
        }

        if (alerts.isEmpty() && isRefreshing) {
            item(key = "loading_alerts") {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 12.dp),
                    shape = RoundedCornerShape(22.dp),
                    color = AgriColors.Surface,
                    shadowElevation = 2.dp,
                    border = BorderStroke(1.dp, AgriColors.BorderSubtle),
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(32.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                        verticalArrangement = Arrangement.spacedBy(14.dp),
                    ) {
                        CircularProgressIndicator(
                            color = AgriColors.PrimaryGreen,
                            strokeWidth = 3.dp,
                            modifier = Modifier.size(38.dp),
                        )
                        Text(
                            text = stringResource(R.string.dashboard_syncing_alerts),
                            style = MaterialTheme.typography.titleMedium,
                            color = AgriColors.TextPrimary,
                            textAlign = TextAlign.Center,
                        )
                    }
                }
            }
        } else if (alerts.isEmpty()) {
            item(key = "empty_alerts") {
                Surface(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 12.dp),
                    shape = RoundedCornerShape(22.dp),
                    color = AgriColors.Surface,
                    shadowElevation = 2.dp,
                    border = BorderStroke(1.dp, AgriColors.BorderSubtle),
                ) {
                    Column(
                        modifier = Modifier
                            .fillMaxWidth()
                            .padding(28.dp),
                        horizontalAlignment = Alignment.CenterHorizontally,
                    ) {
                        Box(
                            modifier = Modifier
                                .size(76.dp)
                                .clip(CircleShape)
                                .background(AgriColors.MintTint),
                            contentAlignment = Alignment.Center,
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircleOutline,
                                contentDescription = null,
                                tint = AgriColors.PrimaryGreen,
                                modifier = Modifier.size(44.dp),
                            )
                        }
                        Spacer(modifier = Modifier.height(16.dp))
                        Text(
                            text = stringResource(R.string.dashboard_no_active_alerts),
                            style = MaterialTheme.typography.headlineMedium,
                            color = AgriColors.TextPrimary,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(8.dp))
                        Text(
                            text = stringResource(R.string.dashboard_no_alerts_sub),
                            style = MaterialTheme.typography.bodyMedium,
                            color = AgriColors.TextSecondary,
                            textAlign = TextAlign.Center,
                        )
                        Spacer(modifier = Modifier.height(16.dp))
                        OutlinedButton(
                            onClick = onRefresh,
                            shape = RoundedCornerShape(12.dp),
                            border = BorderStroke(1.dp, AgriColors.PrimaryGreen.copy(alpha = 0.5f)),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Refresh,
                                contentDescription = null,
                                tint = AgriColors.PrimaryGreen,
                                modifier = Modifier.size(18.dp),
                            )
                            Spacer(modifier = Modifier.size(6.dp))
                            Text(
                                text = stringResource(R.string.dashboard_refresh),
                                color = AgriColors.PrimaryGreen,
                                fontWeight = FontWeight.Bold,
                            )
                        }
                    }
                }
            }
        } else {
            item(key = "alerts_section_header") {
                Row(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(top = 4.dp, bottom = 2.dp),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Text(
                        text = stringResource(R.string.dashboard_alerts_section),
                        style = MaterialTheme.typography.titleLarge,
                        color = AgriColors.TextPrimary,
                    )
                    Surface(
                        shape = CircleShape,
                        color = AgriColors.MintTint,
                    ) {
                        Text(
                            text = alerts.size.toString(),
                            color = AgriColors.PrimaryGreenDark,
                            fontSize = 12.5.sp,
                            fontWeight = FontWeight.ExtraBold,
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 3.dp),
                        )
                    }
                }
            }

            items(
                items = alerts,
                key = { it.alertId },
            ) { alert ->
                AlertCard(
                    alert = alert,
                    title = resolveTitle(alert),
                    message = resolveMessage(alert),
                    priorityLabel = resolvePriorityLabel(alert),
                    language = language,
                    isCurrentlySpeaking = currentlySpeakingAlertId == alert.alertId,
                    onAcknowledge = { onAcknowledge(alert.alertId) },
                    onListenAgain = { onListenAgain(alert) },
                )
            }
        }
    }
}
