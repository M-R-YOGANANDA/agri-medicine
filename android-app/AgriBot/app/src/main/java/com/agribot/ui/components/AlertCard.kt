package com.agribot.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.IntrinsicSize
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxHeight
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.VolumeUp
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.Done
import androidx.compose.material.icons.rounded.Grass
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.Card
import androidx.compose.material3.CardDefaults
import androidx.compose.material3.Icon
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.remember
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.agribot.R
import com.agribot.core.utils.DateTimeUtils
import com.agribot.domain.model.AgriculturalAlert
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AppLanguage
import com.agribot.ui.theme.AgriColors

@Composable
fun AlertCard(
    alert: AgriculturalAlert,
    title: String,
    message: String,
    priorityLabel: String,
    language: AppLanguage,
    isCurrentlySpeaking: Boolean,
    onAcknowledge: () -> Unit,
    onListenAgain: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val palette = alert.resolveColorBand().palette()
    val localDateTime = DateTimeUtils.formatLocalDateTime(alert.createdAtIso, language.code)

    val cardBg by animateColorAsState(
        targetValue = when {
            alert.acknowledged -> Color(0xFFFAFDF9)
            alert.priority == AlertPriority.CRITICAL -> palette.surfaceTint
            alert.priority == AlertPriority.WARNING -> palette.surfaceTint
            else -> Color.White
        },
        label = "card_bg",
    )

    val cardBorderColor by animateColorAsState(
        targetValue = when {
            alert.acknowledged -> AgriColors.BorderSubtle
            alert.priority == AlertPriority.CRITICAL -> palette.accent.copy(alpha = 0.55f)
            alert.priority == AlertPriority.WARNING -> palette.accent.copy(alpha = 0.45f)
            else -> palette.borderTint
        },
        label = "card_border",
    )

    val ackInteractionSource = remember { MutableInteractionSource() }
    val isAckPressed by ackInteractionSource.collectIsPressedAsState()
    val ackScale by animateFloatAsState(
        targetValue = if (isAckPressed) 0.98f else 1f,
        label = "ack_scale",
    )

    val accentStripeColor = if (alert.acknowledged) Color(0xFF94A3B8) else palette.accent

    Card(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(20.dp),
        colors = CardDefaults.cardColors(containerColor = cardBg),
        border = BorderStroke(
            width = if (alert.acknowledged) 1.dp else 1.5.dp,
            color = cardBorderColor,
        ),
        elevation = CardDefaults.cardElevation(
            defaultElevation = if (alert.acknowledged) 1.dp else 3.dp,
        ),
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .height(IntrinsicSize.Min),
        ) {
            // Subtle vertical priority stripe on the leading edge
            Box(
                modifier = Modifier
                    .width(5.dp)
                    .fillMaxHeight()
                    .background(accentStripeColor),
            )

            Column(
                modifier = Modifier
                    .weight(1f)
                    .padding(horizontal = 15.dp, vertical = 14.dp),
            ) {
                // Header Row: Priority Badge + Live Speaking Badge + Timestamp
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.SpaceBetween,
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                        modifier = Modifier.weight(1f),
                    ) {
                        Surface(
                            shape = CircleShape,
                            color = if (alert.acknowledged) Color(0xFFEFF3EF) else palette.background,
                            border = BorderStroke(
                                width = 1.dp,
                                color = if (alert.acknowledged) Color(0xFFD5DDD5) else palette.accent.copy(alpha = 0.35f),
                            ),
                        ) {
                            Row(
                                modifier = Modifier.padding(horizontal = 10.dp, vertical = 4.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.spacedBy(5.dp),
                            ) {
                                if (!alert.acknowledged && alert.priority == AlertPriority.CRITICAL) {
                                    PulsingStatusDot(
                                        color = palette.accent,
                                        isPulsing = true,
                                        size = 7.dp,
                                    )
                                } else {
                                    Icon(
                                        imageVector = alert.priority.badgeIcon(),
                                        contentDescription = null,
                                        tint = if (alert.acknowledged) AgriColors.MutedSlate else palette.accent,
                                        modifier = Modifier.size(14.dp),
                                    )
                                }
                                Text(
                                    text = priorityLabel,
                                    color = if (alert.acknowledged) AgriColors.TextSecondary else palette.foreground,
                                    fontSize = 12.sp,
                                    fontWeight = FontWeight.ExtraBold,
                                    letterSpacing = 0.4.sp,
                                )
                            }
                        }

                        if (isCurrentlySpeaking) {
                            Surface(
                                shape = CircleShape,
                                color = AgriColors.MintTint,
                                border = BorderStroke(1.dp, AgriColors.PrimaryGreen.copy(alpha = 0.4f)),
                            ) {
                                Row(
                                    modifier = Modifier.padding(horizontal = 8.dp, vertical = 4.dp),
                                    verticalAlignment = Alignment.CenterVertically,
                                    horizontalArrangement = Arrangement.spacedBy(4.dp),
                                ) {
                                    PulsingStatusDot(
                                        color = AgriColors.PrimaryGreen,
                                        isPulsing = true,
                                        size = 6.dp,
                                    )
                                    Text(
                                        text = stringResource(R.string.dashboard_voice_speaking),
                                        color = AgriColors.PrimaryGreenDark,
                                        fontSize = 11.sp,
                                        fontWeight = FontWeight.Bold,
                                    )
                                }
                            }
                        }
                    }

                    if (localDateTime.isNotBlank()) {
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = localDateTime,
                            color = AgriColors.MutedSlate,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.Medium,
                        )
                    }
                }

                Spacer(modifier = Modifier.height(12.dp))

                // Body Row: Alert Category Icon + Title & Description
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    verticalAlignment = Alignment.Top,
                ) {
                    Box(
                        modifier = Modifier
                            .size(54.dp)
                            .clip(RoundedCornerShape(16.dp))
                            .background(
                                if (alert.acknowledged) Color(0xFFEFF3EF) else palette.background
                            ),
                        contentAlignment = Alignment.Center,
                    ) {
                        Icon(
                            imageVector = alert.alertType.iconVector(),
                            contentDescription = title,
                            tint = if (alert.acknowledged) Color(0xFF64748B) else palette.accent,
                            modifier = Modifier.size(30.dp),
                        )
                    }

                    Spacer(modifier = Modifier.width(13.dp))

                    Column(modifier = Modifier.weight(1f)) {
                        Text(
                            text = title,
                            style = MaterialTheme.typography.headlineMedium,
                            color = if (alert.acknowledged) AgriColors.TextPrimary else palette.foreground,
                        )

                        Spacer(modifier = Modifier.height(5.dp))

                        Text(
                            text = message,
                            style = MaterialTheme.typography.bodyLarge,
                            color = if (alert.acknowledged) AgriColors.TextSecondary else AgriColors.TextPrimary,
                        )
                    }
                }

                // Crop and Field Tag
                val cropFieldText = when {
                    !alert.cropName.isNullOrBlank() && !alert.fieldName.isNullOrBlank() ->
                        stringResource(R.string.dashboard_crop_field_label, alert.cropName, alert.fieldName)
                    !alert.cropName.isNullOrBlank() ->
                        stringResource(R.string.dashboard_crop_only_label, alert.cropName)
                    !alert.fieldName.isNullOrBlank() ->
                        stringResource(R.string.dashboard_field_only_label, alert.fieldName)
                    else -> null
                }

                if (cropFieldText != null) {
                    Spacer(modifier = Modifier.height(12.dp))
                    Surface(
                        shape = RoundedCornerShape(10.dp),
                        color = AgriColors.SurfaceSubtle,
                        border = BorderStroke(1.dp, AgriColors.BorderSubtle),
                    ) {
                        Row(
                            modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Grass,
                                contentDescription = null,
                                tint = AgriColors.PrimaryGreen,
                                modifier = Modifier.size(16.dp),
                            )
                            Text(
                                text = cropFieldText,
                                fontSize = 13.5.sp,
                                fontWeight = FontWeight.SemiBold,
                                color = AgriColors.TextPrimary,
                            )
                        }
                    }
                }

                Spacer(modifier = Modifier.height(14.dp))

                // Action Row: Listen Again + Acknowledge / Status Badge
                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                    verticalAlignment = Alignment.CenterVertically,
                ) {
                    OutlinedButton(
                        onClick = onListenAgain,
                        modifier = Modifier.heightIn(min = 54.dp),
                        shape = RoundedCornerShape(14.dp),
                        border = BorderStroke(
                            width = if (isCurrentlySpeaking) 2.dp else 1.25.dp,
                            color = if (isCurrentlySpeaking) AgriColors.PrimaryGreen else AgriColors.BorderSubtle,
                        ),
                        colors = ButtonDefaults.outlinedButtonColors(
                            contentColor = if (isCurrentlySpeaking) AgriColors.PrimaryGreenDark else AgriColors.TextPrimary,
                            containerColor = if (isCurrentlySpeaking) AgriColors.MintTint else Color.White,
                        ),
                        contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                    ) {
                        Icon(
                            imageVector = Icons.AutoMirrored.Rounded.VolumeUp,
                            contentDescription = stringResource(R.string.dashboard_listen_button),
                            tint = if (isCurrentlySpeaking) AgriColors.PrimaryGreen else AgriColors.PrimaryGreen,
                            modifier = Modifier.size(22.dp),
                        )
                        Spacer(modifier = Modifier.width(6.dp))
                        Text(
                            text = stringResource(R.string.dashboard_listen_button),
                            fontSize = 14.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }

                    if (!alert.acknowledged && alert.requiresAcknowledgment) {
                        Button(
                            onClick = onAcknowledge,
                            interactionSource = ackInteractionSource,
                            modifier = Modifier
                                .weight(1f)
                                .scale(ackScale)
                                .heightIn(min = 54.dp),
                            shape = RoundedCornerShape(14.dp),
                            elevation = ButtonDefaults.buttonElevation(
                                defaultElevation = 2.dp,
                                pressedElevation = 0.dp,
                            ),
                            colors = ButtonDefaults.buttonColors(
                                containerColor = palette.accent,
                                contentColor = Color.White,
                            ),
                            contentPadding = PaddingValues(horizontal = 14.dp, vertical = 10.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Done,
                                contentDescription = null,
                                modifier = Modifier.size(22.dp),
                            )
                            Spacer(modifier = Modifier.width(6.dp))
                            Text(
                                text = stringResource(R.string.dashboard_ack_button),
                                fontSize = 16.sp,
                                fontWeight = FontWeight.ExtraBold,
                            )
                        }
                    } else if (alert.acknowledged) {
                        Surface(
                            modifier = Modifier
                                .weight(1f)
                                .heightIn(min = 54.dp),
                            shape = RoundedCornerShape(14.dp),
                            color = AgriColors.MintTint,
                            border = BorderStroke(1.dp, AgriColors.GreenAccent.copy(alpha = 0.45f)),
                        ) {
                            Row(
                                modifier = Modifier
                                    .fillMaxWidth()
                                    .padding(horizontal = 12.dp, vertical = 10.dp),
                                verticalAlignment = Alignment.CenterVertically,
                                horizontalArrangement = Arrangement.Center,
                            ) {
                                Icon(
                                    imageVector = if (alert.pendingSync) Icons.Rounded.CloudOff else Icons.Rounded.CheckCircle,
                                    contentDescription = null,
                                    tint = AgriColors.GreenText,
                                    modifier = Modifier.size(20.dp),
                                )
                                Spacer(modifier = Modifier.width(6.dp))
                                Text(
                                    text = if (alert.pendingSync) {
                                        stringResource(R.string.dashboard_pending_sync)
                                    } else {
                                        stringResource(R.string.dashboard_acknowledged_badge)
                                    },
                                    color = AgriColors.GreenText,
                                    fontSize = 13.5.sp,
                                    fontWeight = FontWeight.Bold,
                                )
                            }
                        }
                    }
                }
            }
        }
    }
}
