package com.agribot.ui.components

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Column
import androidx.compose.foundation.layout.PaddingValues
import androidx.compose.foundation.layout.Row
import androidx.compose.foundation.layout.Spacer
import androidx.compose.foundation.layout.fillMaxWidth
import androidx.compose.foundation.layout.height
import androidx.compose.foundation.layout.heightIn
import androidx.compose.foundation.layout.padding
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.layout.width
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.CloudOff
import androidx.compose.material.icons.rounded.Refresh
import androidx.compose.material.icons.rounded.SettingsEthernet
import androidx.compose.material.icons.rounded.WifiFind
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.OutlinedButton
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
import androidx.compose.material3.Surface
import androidx.compose.material3.Text
import androidx.compose.material3.TextButton
import androidx.compose.runtime.Composable
import androidx.compose.runtime.LaunchedEffect
import androidx.compose.runtime.getValue
import androidx.compose.runtime.mutableStateOf
import androidx.compose.runtime.remember
import androidx.compose.runtime.setValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import com.agribot.BuildConfig
import com.agribot.R
import com.agribot.core.network.ServerConnectionState
import com.agribot.core.network.ServerEndpointManager
import com.agribot.core.network.ServerUnavailableReason
import com.agribot.ui.theme.AgriColors

@Composable
fun ConnectionStatusBanner(
    state: ServerConnectionState,
    onRetryDiscovery: () -> Unit,
    onManualFallbackSubmit: (String) -> Unit,
    modifier: Modifier = Modifier,
    savedManualUrl: String? = null,
) {
    var showManualFallback by remember { mutableStateOf(false) }
    var manualUrlInput by remember { mutableStateOf(savedManualUrl?.removeSuffix("/").orEmpty()) }
    var manualFormatError by remember { mutableStateOf(false) }

    LaunchedEffect(savedManualUrl) {
        if (manualUrlInput.isBlank() && !savedManualUrl.isNullOrBlank()) {
            manualUrlInput = savedManualUrl.removeSuffix("/")
        }
    }

    LaunchedEffect(state) {
        if (state is ServerConnectionState.Connected) {
            showManualFallback = false
        }
    }

    val (bg, border, fg) = when (state) {
        is ServerConnectionState.Connected -> Triple(AgriColors.MintTint, Color(0xFFB7E1BD), AgriColors.GreenText)
        is ServerConnectionState.SearchingForServer,
        is ServerConnectionState.ServerFound,
        is ServerConnectionState.Connecting -> Triple(AgriColors.BlueBg, Color(0xFFBFDBFE), AgriColors.BlueText)
        is ServerConnectionState.Reconnecting -> Triple(AgriColors.OrangeBg, Color(0xFFFDE68A), AgriColors.OrangeText)
        is ServerConnectionState.ServerUnavailable -> Triple(AgriColors.RedBg, Color(0xFFFECACA), AgriColors.RedText)
    }

    val accentColor = when (state) {
        is ServerConnectionState.Connected -> AgriColors.GreenAccent
        is ServerConnectionState.SearchingForServer,
        is ServerConnectionState.ServerFound,
        is ServerConnectionState.Connecting -> AgriColors.BlueAccent
        is ServerConnectionState.Reconnecting -> AgriColors.OrangeAccent
        is ServerConnectionState.ServerUnavailable -> AgriColors.RedAccent
    }

    val messageText = when (state) {
        is ServerConnectionState.SearchingForServer -> stringResource(R.string.conn_searching)
        is ServerConnectionState.ServerFound -> stringResource(R.string.conn_server_found)
        is ServerConnectionState.Connecting -> stringResource(R.string.conn_connecting)
        is ServerConnectionState.Connected -> stringResource(R.string.conn_connected)
        is ServerConnectionState.Reconnecting -> stringResource(R.string.conn_reconnecting)
        is ServerConnectionState.ServerUnavailable -> when (state.reason) {
            ServerUnavailableReason.NO_WIFI_OR_NETWORK -> stringResource(R.string.conn_unavailable_no_wifi)
            ServerUnavailableReason.DISCOVERY_TIMEOUT_OR_BLOCKED -> stringResource(R.string.conn_unavailable_not_found)
            ServerUnavailableReason.PORT_UNREACHABLE_FIREWALL_OR_ISOLATION -> stringResource(R.string.conn_unavailable_blocked)
            ServerUnavailableReason.SERVICE_IDENTITY_MISMATCH -> stringResource(R.string.conn_unavailable_mismatch)
        }
    }

    val canShowManualEntry = state !is ServerConnectionState.Connected &&
        !(state is ServerConnectionState.ServerUnavailable && state.reason == ServerUnavailableReason.NO_WIFI_OR_NETWORK)

    Surface(
        modifier = modifier.fillMaxWidth(),
        shape = RoundedCornerShape(16.dp),
        color = bg,
        border = BorderStroke(1.dp, border),
    ) {
        Column(modifier = Modifier.padding(horizontal = 14.dp, vertical = 11.dp)) {
            Row(
                modifier = Modifier.fillMaxWidth(),
                verticalAlignment = Alignment.CenterVertically,
                horizontalArrangement = Arrangement.SpaceBetween,
            ) {
                Row(
                    verticalAlignment = Alignment.CenterVertically,
                    modifier = Modifier.weight(1f),
                ) {
                    when (state) {
                        is ServerConnectionState.SearchingForServer,
                        is ServerConnectionState.Connecting,
                        is ServerConnectionState.Reconnecting -> {
                            CircularProgressIndicator(
                                color = accentColor,
                                strokeWidth = 2.dp,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                        is ServerConnectionState.ServerFound -> {
                            Icon(
                                imageVector = Icons.Rounded.WifiFind,
                                contentDescription = null,
                                tint = accentColor,
                                modifier = Modifier.size(22.dp),
                            )
                        }
                        is ServerConnectionState.Connected -> {
                            Icon(
                                imageVector = Icons.Rounded.CheckCircle,
                                contentDescription = null,
                                tint = accentColor,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                        is ServerConnectionState.ServerUnavailable -> {
                            Icon(
                                imageVector = Icons.Rounded.CloudOff,
                                contentDescription = null,
                                tint = accentColor,
                                modifier = Modifier.size(20.dp),
                            )
                        }
                    }

                    Spacer(modifier = Modifier.width(10.dp))

                    Column {
                        Row(
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(6.dp),
                        ) {
                            Text(
                                text = messageText,
                                color = fg,
                                fontSize = 13.5.sp,
                                fontWeight = FontWeight.Bold,
                            )
                            if (state is ServerConnectionState.Connected) {
                                PulsingStatusDot(
                                    color = AgriColors.SoftLeaf,
                                    isPulsing = true,
                                    size = 7.dp,
                                )
                            }
                        }
                        if (BuildConfig.DEBUG && state is ServerConnectionState.Connected) {
                            Text(
                                text = state.baseUrl.removeSuffix("/") +
                                    if (state.isManualFallback) " (manual)" else "",
                                color = fg.copy(alpha = 0.78f),
                                fontSize = 11.5.sp,
                            )
                        } else if (BuildConfig.DEBUG && state is ServerConnectionState.ServerUnavailable && !state.detail.isNullOrBlank()) {
                            Text(
                                text = state.detail,
                                color = fg.copy(alpha = 0.85f),
                                fontSize = 11.5.sp,
                            )
                        }
                    }
                }

                if (state is ServerConnectionState.ServerUnavailable) {
                    Spacer(modifier = Modifier.width(8.dp))
                    OutlinedButton(
                        onClick = onRetryDiscovery,
                        modifier = Modifier.heightIn(min = 42.dp),
                        shape = RoundedCornerShape(12.dp),
                        border = BorderStroke(1.dp, accentColor.copy(alpha = 0.6f)),
                        colors = ButtonDefaults.outlinedButtonColors(
                            contentColor = fg,
                            containerColor = Color.White,
                        ),
                        contentPadding = PaddingValues(horizontal = 12.dp, vertical = 6.dp),
                    ) {
                        Icon(Icons.Rounded.Refresh, contentDescription = null, modifier = Modifier.size(16.dp))
                        Spacer(modifier = Modifier.width(4.dp))
                        Text(
                            text = stringResource(R.string.conn_retry_button),
                            fontSize = 12.5.sp,
                            fontWeight = FontWeight.Bold,
                        )
                    }
                }
            }

            if (canShowManualEntry) {
                TextButton(
                    onClick = { showManualFallback = !showManualFallback },
                    contentPadding = PaddingValues(horizontal = 2.dp, vertical = 2.dp),
                ) {
                    Icon(Icons.Rounded.SettingsEthernet, contentDescription = null, tint = fg, modifier = Modifier.size(15.dp))
                    Spacer(modifier = Modifier.width(5.dp))
                    Text(
                        text = stringResource(R.string.conn_manual_toggle),
                        color = fg,
                        fontSize = 12.sp,
                        fontWeight = FontWeight.SemiBold,
                    )
                }

                AnimatedVisibility(visible = showManualFallback) {
                    Column {
                        Spacer(modifier = Modifier.height(6.dp))
                        Row(
                            modifier = Modifier.fillMaxWidth(),
                            verticalAlignment = Alignment.CenterVertically,
                            horizontalArrangement = Arrangement.spacedBy(8.dp),
                        ) {
                            OutlinedTextField(
                                value = manualUrlInput,
                                onValueChange = {
                                    manualUrlInput = it
                                    manualFormatError = false
                                },
                                placeholder = { Text(stringResource(R.string.conn_manual_hint), fontSize = 12.sp) },
                                singleLine = true,
                                isError = manualFormatError,
                                shape = RoundedCornerShape(12.dp),
                                colors = OutlinedTextFieldDefaults.colors(
                                    focusedBorderColor = AgriColors.PrimaryGreen,
                                    unfocusedContainerColor = Color.White,
                                    focusedContainerColor = Color.White,
                                ),
                                modifier = Modifier.weight(1f),
                            )
                            Button(
                                onClick = {
                                    val cleaned = manualUrlInput.trim()
                                    val normalized = ServerEndpointManager.normalizeUserProvidedUrl(cleaned)
                                    if (normalized == null) {
                                        manualFormatError = true
                                    } else {
                                        manualUrlInput = normalized.toString().removeSuffix("/")
                                        onManualFallbackSubmit(normalized.toString())
                                    }
                                },
                                modifier = Modifier.heightIn(min = 50.dp),
                                shape = RoundedCornerShape(12.dp),
                                colors = ButtonDefaults.buttonColors(
                                    containerColor = AgriColors.PrimaryGreen,
                                    contentColor = Color.White,
                                ),
                            ) {
                                Text(stringResource(R.string.conn_manual_connect), fontWeight = FontWeight.Bold)
                            }
                        }
                        if (manualFormatError) {
                            Text(
                                text = stringResource(R.string.conn_manual_invalid),
                                color = AgriColors.RedText,
                                fontSize = 12.sp,
                                modifier = Modifier.padding(top = 4.dp),
                            )
                        }
                    }
                }
            }
        }
    }
}
