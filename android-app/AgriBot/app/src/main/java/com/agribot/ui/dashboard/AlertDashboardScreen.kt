package com.agribot.ui.dashboard

import android.Manifest
import android.content.Context
import android.content.Intent
import android.content.pm.PackageManager
import android.net.Uri
import android.os.Build
import android.widget.Toast
import androidx.activity.compose.rememberLauncherForActivityResult
import androidx.activity.result.contract.ActivityResultContracts
import androidx.compose.animation.core.LinearEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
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
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.navigationBarsPadding
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.statusBarsPadding
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Logout
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.NotificationsActive
import androidx.compose.material.icons.rounded.Phone
import androidx.compose.material.icons.rounded.PhoneInTalk
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SupportAgent
import androidx.compose.material.icons.rounded.WifiOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.HorizontalDivider
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.LinearProgressIndicator
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.Scaffold
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.rotate
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.platform.LocalContext
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.core.content.ContextCompat
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.agribot.R
import com.agribot.ui.components.AgriBotLogo
import com.agribot.ui.components.PulsingStatusDot
import com.agribot.ui.theme.AgriColors
import com.agribot.ui.theme.AgriGradients

@Composable
fun AlertDashboardScreen(
    viewModel: DashboardViewModel = hiltViewModel(),
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    val context = LocalContext.current

    var hasNotifPerm by remember {
        mutableStateOf(
            Build.VERSION.SDK_INT < Build.VERSION_CODES.TIRAMISU ||
                ContextCompat.checkSelfPermission(context, Manifest.permission.POST_NOTIFICATIONS) ==
                PackageManager.PERMISSION_GRANTED
        )
    }

    val notifPermLauncher = rememberLauncherForActivityResult(
        contract = ActivityResultContracts.RequestPermission()
    ) { granted ->
        hasNotifPerm = granted
    }

    Scaffold(
        containerColor = AgriColors.Background,
        topBar = {
            DashboardTopBar(
                farmerName = state.farmerName,
                activeAlertCount = state.activeUnacknowledgedCount,
                isOnline = state.isOnline,
                isRefreshing = state.isRefreshing,
                onRefresh = viewModel::refreshAlerts,
                onLogout = viewModel::logout,
            )
        },
        bottomBar = {
            ContactBottomBar(
                customerCarePhone = state.config.customerCarePhone,
                immediateHelpPhone = state.config.immediateAssistancePhone,
                onDial = { phone -> openDialer(context, phone) },
            )
        }
    ) { innerPadding ->
        Column(
            modifier = Modifier
                .fillMaxSize()
                .padding(innerPadding)
        ) {
            if (state.isRefreshing && state.alerts.isNotEmpty()) {
                LinearProgressIndicator(
                    modifier = Modifier.fillMaxWidth(),
                    color = AgriColors.PrimaryGreen,
                    trackColor = AgriColors.MintTint,
                )
            }

            AlertFeed(
                alerts = state.alerts,
                language = state.selectedLanguage,
                isOnline = state.isOnline,
                isRefreshing = state.isRefreshing,
                connectionState = state.connectionState,
                savedManualUrl = state.savedManualUrl,
                hasNotifPerm = hasNotifPerm,
                showNotifPrompt = Build.VERSION.SDK_INT >= Build.VERSION_CODES.TIRAMISU,
                ttsAvailability = state.ttsAvailability,
                currentlySpeakingAlertId = state.currentlySpeakingAlertId,
                showLocalDevSimulator = state.showLocalDevSimulator,
                resolveTitle = { viewModel.resolveTitle(it, state.selectedLanguage) },
                resolveMessage = { viewModel.resolveMessage(it, state.selectedLanguage) },
                resolvePriorityLabel = { viewModel.resolvePriorityLabel(it, state.selectedLanguage) },
                onRetryDiscovery = viewModel::retryServerDiscovery,
                onManualFallbackSubmit = viewModel::applyManualServerUrl,
                onRequestNotifPerm = { notifPermLauncher.launch(Manifest.permission.POST_NOTIFICATIONS) },
                onInstallTts = {
                    runCatching { context.startActivity(viewModel.buildInstallTtsIntent()) }
                    viewModel.refreshTtsStatus()
                },
                onRefresh = viewModel::refreshAlerts,
                onSimAlert = viewModel::emitLocalSimulatedAlert,
                onAcknowledge = viewModel::acknowledgeAlert,
                onListenAgain = viewModel::listenAgain,
            )
        }
    }
}

@Composable
private fun DashboardTopBar(
    farmerName: String,
    activeAlertCount: Int,
    isOnline: Boolean,
    isRefreshing: Boolean,
    onRefresh: () -> Unit,
    onLogout: () -> Unit,
) {
    val infiniteTransition = rememberInfiniteTransition(label = "refresh_spin")
    val spinAngle by infiniteTransition.animateFloat(
        initialValue = 0f,
        targetValue = 360f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 900, easing = LinearEasing),
            repeatMode = RepeatMode.Restart,
        ),
        label = "refresh_angle",
    )

    Surface(
        color = Color.Transparent,
        shadowElevation = 4.dp,
        shape = RoundedCornerShape(bottomStart = 24.dp, bottomEnd = 24.dp),
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .background(AgriGradients.HeroHeader)
                .statusBarsPadding()
                .padding(horizontal = 16.dp, vertical = 14.dp)
        ) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f),
                ) {
                    AgriBotLogo(size = 46.dp, elevated = false)
                    Spacer(modifier = Modifier.width(12.dp))
                    Column {
                        Text(
                            text = stringResource(R.string.app_name),
                            color = Color.White,
                            fontSize = 20.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                        Text(
                            text = if (farmerName.isNotBlank()) {
                                stringResource(R.string.dashboard_greeting_named, farmerName)
                            } else {
                                stringResource(R.string.dashboard_greeting)
                            },
                            color = Color.White.copy(alpha = 0.9f),
                            fontSize = 14.sp,
                            maxLines = 1,
                            overflow = TextOverflow.Ellipsis,
                        )
                    }
                }

                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(8.dp),
                ) {
                    Surface(
                        shape = CircleShape,
                        color = Color.White.copy(alpha = 0.14f),
                    ) {
                        IconButton(
                            onClick = onRefresh,
                            enabled = !isRefreshing,
                            modifier = Modifier.size(42.dp),
                        ) {
                            Icon(
                                imageVector = Icons.Rounded.Refresh,
                                contentDescription = stringResource(R.string.dashboard_refresh),
                                tint = Color.White,
                                modifier = Modifier
                                    .size(22.dp)
                                    .let { m -> if (isRefreshing) m.rotate(spinAngle) else m },
                            )
                        }
                    }

                    Surface(
                        shape = CircleShape,
                        color = Color.White.copy(alpha = 0.14f),
                    ) {
                        IconButton(
                            onClick = onLogout,
                            modifier = Modifier.size(42.dp),
                        ) {
                            Icon(
                                imageVector = Icons.AutoMirrored.Rounded.Logout,
                                contentDescription = stringResource(R.string.dashboard_logout),
                                tint = Color.White,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(12.dp))

            Row(
                modifier = Modifier.fillMaxWidth(),
                horizontalArrangement = Arrangement.SpaceBetween,
                verticalAlignment = Alignment.CenterVertically,
            ) {
                Surface(
                    shape = CircleShape,
                    color = if (activeAlertCount > 0) Color(0xFFFEF3C7) else Color(0xFFDCFCE7),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            imageVector = if (activeAlertCount > 0) Icons.Rounded.NotificationsActive else Icons.Rounded.CheckCircle,
                            contentDescription = null,
                            tint = if (activeAlertCount > 0) Color(0xFF92400E) else Color(0xFF14532D),
                            modifier = Modifier.size(16.dp),
                        )
                        Text(
                            text = stringResource(R.string.dashboard_active_alerts_count, activeAlertCount),
                            color = if (activeAlertCount > 0) Color(0xFF92400E) else Color(0xFF14532D),
                            fontSize = 13.5.sp,
                            fontWeight = FontWeight.ExtraBold,
                        )
                    }
                }

                Surface(
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.15f),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 10.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        if (isOnline) {
                            PulsingStatusDot(
                                color = Color(0xFF86EFAC),
                                isPulsing = true,
                                size = 7.dp,
                            )
                        } else {
                            Icon(
                                imageVector = Icons.Rounded.WifiOff,
                                contentDescription = null,
                                tint = Color(0xFFFDE68A),
                                modifier = Modifier.size(14.dp),
                            )
                        }
                        Text(
                            text = if (isOnline) {
                                stringResource(R.string.dashboard_online_status)
                            } else {
                                stringResource(R.string.dashboard_offline_status)
                            },
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }
    }
}

@Composable
private fun ContactBottomBar(
    customerCarePhone: String?,
    immediateHelpPhone: String?,
    onDial: (String) -> Unit,
) {
    Surface(
        color = Color.White,
        shadowElevation = 10.dp,
    ) {
        Column(
            modifier = Modifier
                .fillMaxWidth()
                .navigationBarsPadding(),
        ) {
            HorizontalDivider(thickness = 1.dp, color = AgriColors.DividerLight)
            Column(
                modifier = Modifier
                    .fillMaxWidth()
                    .padding(horizontal = 14.dp, vertical = 10.dp),
                verticalArrangement = Arrangement.spacedBy(8.dp),
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    horizontalArrangement = Arrangement.spacedBy(6.dp),
                ) {
                    Icon(
                        imageVector = Icons.Rounded.SupportAgent,
                        contentDescription = null,
                        tint = AgriColors.PrimaryGreen,
                        modifier = Modifier.size(16.dp),
                    )
                    Text(
                        text = stringResource(R.string.dashboard_assistance_section),
                        color = AgriColors.TextSecondary,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.Bold,
                    )
                }

                Row(
                    modifier = Modifier.fillMaxWidth(),
                    horizontalArrangement = Arrangement.spacedBy(10.dp),
                ) {
                    ContactCardButton(
                        title = stringResource(R.string.contact_customer_care),
                        phoneNumber = customerCarePhone,
                        icon = Icons.Rounded.Phone,
                        filledStyle = false,
                        onClick = { customerCarePhone?.let(onDial) },
                        modifier = Modifier.weight(1f),
                    )
                    ContactCardButton(
                        title = stringResource(R.string.contact_immediate_help),
                        phoneNumber = immediateHelpPhone,
                        icon = Icons.Rounded.PhoneInTalk,
                        filledStyle = true,
                        onClick = { immediateHelpPhone?.let(onDial) },
                        modifier = Modifier.weight(1f),
                    )
                }
            }
        }
    }
}

@Composable
private fun ContactCardButton(
    title: String,
    phoneNumber: String?,
    icon: ImageVector,
    filledStyle: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val isAvailable = !phoneNumber.isNullOrBlank()
    val containerColor = when {
        !isAvailable -> Color(0xFFF3F4F6)
        filledStyle -> AgriColors.PrimaryGreen
        else -> AgriColors.MintTint
    }
    val contentColor = when {
        !isAvailable -> Color(0xFF6B7280)
        filledStyle -> Color.White
        else -> AgriColors.PrimaryGreenDark
    }
    val borderStroke = when {
        !isAvailable -> BorderStroke(1.dp, Color(0xFFE5E7EB))
        filledStyle -> null
        else -> BorderStroke(1.25.dp, AgriColors.PrimaryGreen.copy(alpha = 0.45f))
    }

    Button(
        onClick = onClick,
        enabled = isAvailable,
        modifier = modifier.heightIn(min = 66.dp),
        shape = RoundedCornerShape(16.dp),
        border = borderStroke,
        elevation = ButtonDefaults.buttonElevation(
            defaultElevation = if (filledStyle && isAvailable) 2.dp else 0.dp,
            pressedElevation = 0.dp,
        ),
        colors = ButtonDefaults.buttonColors(
            containerColor = containerColor,
            contentColor = contentColor,
            disabledContainerColor = Color(0xFFF3F4F6),
            disabledContentColor = Color(0xFF6B7280),
        ),
        contentPadding = PaddingValues(horizontal = 10.dp, vertical = 10.dp),
    ) {
        Box(
            modifier = Modifier
                .size(32.dp)
                .clip(CircleShape)
                .background(
                    when {
                        !isAvailable -> Color(0xFFE5E7EB)
                        filledStyle -> Color.White.copy(alpha = 0.18f)
                        else -> AgriColors.PrimaryGreen
                    }
                ),
            contentAlignment = Alignment.Center,
        ) {
            Icon(
                imageVector = icon,
                contentDescription = null,
                tint = Color.White,
                modifier = Modifier.size(17.dp),
            )
        }
        Spacer(modifier = Modifier.width(8.dp))
        Column(modifier = Modifier.weight(1f)) {
            Text(
                text = title,
                fontSize = 13.sp,
                lineHeight = 16.sp,
                fontWeight = FontWeight.ExtraBold,
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
            Spacer(modifier = Modifier.height(2.dp))
            Text(
                text = phoneNumber ?: stringResource(R.string.contact_unavailable),
                fontSize = 11.5.sp,
                lineHeight = 14.sp,
                fontWeight = FontWeight.SemiBold,
                color = contentColor.copy(alpha = 0.92f),
                maxLines = 2,
                overflow = TextOverflow.Ellipsis,
            )
        }
    }
}

@Composable
internal fun StatusBanner(
    icon: ImageVector,
    text: String,
    bg: Color,
    border: Color,
    fg: Color,
) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = bg,
        border = BorderStroke(1.dp, border.copy(alpha = 0.55f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Row(
            modifier = Modifier.padding(13.dp),
            verticalAlignment = Alignment.CenterVertically,
        ) {
            Box(
                modifier = Modifier
                    .size(36.dp)
                    .clip(CircleShape)
                    .background(border.copy(alpha = 0.14f)),
                contentAlignment = Alignment.Center,
            ) {
                Icon(icon, contentDescription = null, tint = border, modifier = Modifier.size(20.dp))
            }
            Spacer(modifier = Modifier.width(10.dp))
            Text(text = text, color = fg, fontSize = 13.5.sp, fontWeight = FontWeight.SemiBold)
        }
    }
}

@Composable
internal fun ActionBanner(
    icon: ImageVector,
    text: String,
    actionText: String?,
    bg: Color,
    border: Color,
    fg: Color,
    onAction: () -> Unit,
) {
    Surface(
        shape = RoundedCornerShape(16.dp),
        color = bg,
        border = BorderStroke(1.dp, border.copy(alpha = 0.55f)),
        modifier = Modifier.fillMaxWidth(),
    ) {
        Column(modifier = Modifier.padding(13.dp)) {
            Row(verticalAlignment = Alignment.CenterVertically) {
                Box(
                    modifier = Modifier
                        .size(36.dp)
                        .clip(CircleShape)
                        .background(border.copy(alpha = 0.14f)),
                    contentAlignment = Alignment.Center,
                ) {
                    Icon(icon, contentDescription = null, tint = border, modifier = Modifier.size(20.dp))
                }
                Spacer(modifier = Modifier.width(10.dp))
                Text(
                    text = text,
                    color = fg,
                    fontSize = 13.5.sp,
                    fontWeight = FontWeight.SemiBold,
                    modifier = Modifier.weight(1f),
                )
            }
            if (actionText != null) {
                Spacer(modifier = Modifier.height(10.dp))
                OutlinedButton(
                    onClick = onAction,
                    modifier = Modifier.heightIn(min = 44.dp),
                    shape = RoundedCornerShape(12.dp),
                    border = BorderStroke(1.dp, border.copy(alpha = 0.6f)),
                    colors = ButtonDefaults.outlinedButtonColors(contentColor = fg, containerColor = Color.White),
                ) {
                    Text(text = actionText, fontSize = 13.sp, fontWeight = FontWeight.Bold)
                }
            }
        }
    }
}

private fun openDialer(context: Context, phoneNumber: String) {
    val sanitized = phoneNumber.trim()
    val intent = Intent(Intent.ACTION_DIAL, Uri.parse("tel:$sanitized")).apply {
        addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
    }
    runCatching {
        context.startActivity(intent)
    }.onFailure {
        Toast.makeText(
            context,
            context.getString(R.string.contact_dialer_error),
            Toast.LENGTH_SHORT
        ).show()
    }
}
