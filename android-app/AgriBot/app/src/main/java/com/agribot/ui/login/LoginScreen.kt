package com.agribot.ui.login

import androidx.compose.animation.AnimatedVisibility
import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.animateFloatAsState
import androidx.compose.animation.expandVertically
import androidx.compose.animation.fadeIn
import androidx.compose.animation.fadeOut
import androidx.compose.animation.shrinkVertically
import androidx.compose.foundation.BorderStroke
import androidx.compose.foundation.background
import androidx.compose.foundation.clickable
import androidx.compose.foundation.interaction.MutableInteractionSource
import androidx.compose.foundation.interaction.collectIsPressedAsState
import androidx.compose.foundation.layout.Arrangement
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.Column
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
import androidx.compose.foundation.rememberScrollState
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.foundation.shape.RoundedCornerShape
import androidx.compose.foundation.text.KeyboardActions
import androidx.compose.foundation.text.KeyboardOptions
import androidx.compose.foundation.verticalScroll
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.Login
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.ErrorOutline
import androidx.compose.material.icons.rounded.Lock
import androidx.compose.material.icons.rounded.Person
import androidx.compose.material.icons.rounded.Translate
import androidx.compose.material.icons.rounded.VerifiedUser
import androidx.compose.material.icons.rounded.Visibility
import androidx.compose.material.icons.rounded.VisibilityOff
import androidx.compose.material3.Button
import androidx.compose.material3.ButtonDefaults
import androidx.compose.material3.CircularProgressIndicator
import androidx.compose.material3.Icon
import androidx.compose.material3.IconButton
import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.OutlinedTextField
import androidx.compose.material3.OutlinedTextFieldDefaults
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
import androidx.compose.ui.draw.scale
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.res.stringResource
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.text.input.ImeAction
import androidx.compose.ui.text.input.KeyboardType
import androidx.compose.ui.text.input.PasswordVisualTransformation
import androidx.compose.ui.text.input.VisualTransformation
import androidx.compose.ui.text.style.TextAlign
import androidx.compose.ui.text.style.TextOverflow
import androidx.compose.ui.unit.dp
import androidx.compose.ui.unit.sp
import androidx.hilt.navigation.compose.hiltViewModel
import androidx.lifecycle.compose.collectAsStateWithLifecycle
import com.agribot.R
import com.agribot.domain.model.AppLanguage
import com.agribot.ui.components.AgriBotLogo
import com.agribot.ui.components.ConnectionStatusBanner
import com.agribot.ui.theme.AgriColors
import com.agribot.ui.theme.AgriGradients

@Composable
fun LoginScreen(
    viewModel: LoginViewModel = hiltViewModel(),
) {
    val state by viewModel.uiState.collectAsStateWithLifecycle()
    var showPassword by remember { mutableStateOf(false) }

    val loginInteractionSource = remember { MutableInteractionSource() }
    val isLoginPressed by loginInteractionSource.collectIsPressedAsState()
    val loginButtonScale by animateFloatAsState(
        targetValue = if (isLoginPressed && !state.isLoading) 0.98f else 1f,
        label = "login_btn_scale",
    )

    Column(
        modifier = Modifier
            .fillMaxSize()
            .background(AgriGradients.SurfaceWash)
            .verticalScroll(rememberScrollState())
            .navigationBarsPadding(),
        horizontalAlignment = Alignment.CenterHorizontally,
    ) {
        // Subtle Emerald Brand Hero Header
        Box(
            modifier = Modifier
                .fillMaxWidth()
                .clip(RoundedCornerShape(bottomStart = 30.dp, bottomEnd = 30.dp))
                .background(AgriGradients.HeroHeader)
                .statusBarsPadding()
                .padding(horizontal = 24.dp, vertical = 26.dp),
            contentAlignment = Alignment.Center,
        ) {
            Column(horizontalAlignment = Alignment.CenterHorizontally) {
                AgriBotLogo(size = 76.dp)
                Spacer(modifier = Modifier.height(14.dp))

                Text(
                    text = stringResource(R.string.app_name),
                    style = MaterialTheme.typography.displaySmall,
                    color = Color.White,
                )
                Spacer(modifier = Modifier.height(4.dp))

                Text(
                    text = stringResource(R.string.app_tagline),
                    style = MaterialTheme.typography.bodyMedium,
                    color = Color.White.copy(alpha = 0.88f),
                    textAlign = TextAlign.Center,
                )

                Spacer(modifier = Modifier.height(12.dp))

                Surface(
                    shape = CircleShape,
                    color = Color.White.copy(alpha = 0.14f),
                    border = BorderStroke(1.dp, Color.White.copy(alpha = 0.22f)),
                ) {
                    Row(
                        modifier = Modifier.padding(horizontal = 12.dp, vertical = 6.dp),
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(6.dp),
                    ) {
                        Icon(
                            imageVector = Icons.Rounded.VerifiedUser,
                            contentDescription = null,
                            tint = Color(0xFFA7F3D0),
                            modifier = Modifier.size(15.dp),
                        )
                        Text(
                            text = stringResource(R.string.login_welcome_badge),
                            color = Color.White,
                            fontSize = 12.sp,
                            fontWeight = FontWeight.SemiBold,
                        )
                    }
                }
            }
        }

        Column(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 18.dp, vertical = 18.dp),
            verticalArrangement = Arrangement.spacedBy(16.dp),
        ) {
            ConnectionStatusBanner(
                state = state.connectionState,
                savedManualUrl = state.savedManualUrl,
                onRetryDiscovery = viewModel::retryDiscovery,
                onManualFallbackSubmit = viewModel::applyManualServerUrl,
            )

            // Login Card
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(22.dp),
                color = AgriColors.Surface,
                shadowElevation = 3.dp,
                border = BorderStroke(1.dp, AgriColors.BorderSubtle),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 18.dp, vertical = 20.dp),
                    verticalArrangement = Arrangement.spacedBy(14.dp),
                ) {
                    Column {
                        Text(
                            text = stringResource(R.string.login_title),
                            style = MaterialTheme.typography.headlineMedium,
                            color = AgriColors.TextPrimary,
                        )
                        Spacer(modifier = Modifier.height(2.dp))
                        Text(
                            text = stringResource(R.string.login_subtitle),
                            style = MaterialTheme.typography.bodyMedium,
                            color = AgriColors.TextSecondary,
                        )
                    }

                    AnimatedVisibility(
                        visible = state.errorKind != null,
                        enter = fadeIn() + expandVertically(),
                        exit = fadeOut() + shrinkVertically(),
                    ) {
                        val errText = when (state.errorKind) {
                            LoginErrorType.EMPTY_FIELDS -> stringResource(R.string.login_error_empty)
                            LoginErrorType.INVALID_CREDENTIALS -> stringResource(R.string.login_error_invalid)
                            LoginErrorType.INACTIVE_ACCOUNT -> stringResource(R.string.login_error_inactive)
                            LoginErrorType.PERMISSION_DENIED -> stringResource(R.string.login_error_forbidden)
                            LoginErrorType.BAD_REQUEST -> stringResource(R.string.login_error_bad_request)
                            LoginErrorType.ENDPOINT_NOT_FOUND -> stringResource(R.string.login_error_not_found)
                            LoginErrorType.VALIDATION_FAILED -> stringResource(R.string.login_error_validation)
                            LoginErrorType.BACKEND_ERROR -> stringResource(R.string.login_error_backend)
                            LoginErrorType.JSON_PARSING_ERROR -> stringResource(R.string.login_error_json_parse)
                            LoginErrorType.REQUEST_TIMEOUT -> stringResource(R.string.login_error_timeout)
                            LoginErrorType.NETWORK_OFFLINE -> stringResource(R.string.login_error_network)
                            LoginErrorType.BACKEND_UNAVAILABLE -> stringResource(R.string.login_error_server)
                            null -> ""
                        }
                        Surface(
                            color = AgriColors.RedBg,
                            shape = RoundedCornerShape(14.dp),
                            border = BorderStroke(1.dp, AgriColors.RedAccent.copy(alpha = 0.55f)),
                            modifier = Modifier.fillMaxWidth(),
                        ) {
                            Row(
                                modifier = Modifier.padding(12.dp),
                                verticalAlignment = Alignment.CenterVertically,
                            ) {
                                Icon(
                                    imageVector = Icons.Rounded.ErrorOutline,
                                    contentDescription = null,
                                    tint = AgriColors.RedAccent,
                                    modifier = Modifier.size(22.dp),
                                )
                                Spacer(modifier = Modifier.width(10.dp))
                                Column {
                                    Text(
                                        text = errText,
                                        color = AgriColors.RedText,
                                        fontSize = 14.sp,
                                        fontWeight = FontWeight.SemiBold,
                                    )
                                    if (!state.diagnosticDetail.isNullOrBlank()) {
                                        Text(
                                            text = state.diagnosticDetail.orEmpty(),
                                            color = AgriColors.RedText.copy(alpha = 0.8f),
                                            fontSize = 11.5.sp,
                                            modifier = Modifier.padding(top = 3.dp),
                                        )
                                    }
                                }
                            }
                        }
                    }

                    OutlinedTextField(
                        value = state.username,
                        onValueChange = viewModel::onUsernameChange,
                        label = { Text(stringResource(R.string.login_username_label), fontSize = 14.sp) },
                        placeholder = { Text(stringResource(R.string.login_username_hint), fontSize = 14.sp) },
                        leadingIcon = {
                            Icon(
                                imageVector = Icons.Rounded.Person,
                                contentDescription = null,
                                tint = AgriColors.PrimaryGreen,
                            )
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Email,
                            imeAction = ImeAction.Next,
                        ),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = AgriColors.PrimaryGreen,
                            unfocusedBorderColor = AgriColors.BorderSubtle,
                            focusedLabelColor = AgriColors.PrimaryGreen,
                            focusedContainerColor = Color.White,
                            unfocusedContainerColor = AgriColors.SurfaceSubtle,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                        textStyle = MaterialTheme.typography.bodyLarge,
                    )

                    OutlinedTextField(
                        value = state.password,
                        onValueChange = viewModel::onPasswordChange,
                        label = { Text(stringResource(R.string.login_password_label), fontSize = 14.sp) },
                        placeholder = { Text(stringResource(R.string.login_password_hint), fontSize = 14.sp) },
                        leadingIcon = {
                            Icon(
                                imageVector = Icons.Rounded.Lock,
                                contentDescription = null,
                                tint = AgriColors.PrimaryGreen,
                            )
                        },
                        trailingIcon = {
                            IconButton(
                                onClick = { showPassword = !showPassword },
                                modifier = Modifier.size(48.dp),
                            ) {
                                Icon(
                                    imageVector = if (showPassword) Icons.Rounded.VisibilityOff else Icons.Rounded.Visibility,
                                    contentDescription = null,
                                    tint = AgriColors.TextSecondary,
                                )
                            }
                        },
                        singleLine = true,
                        shape = RoundedCornerShape(14.dp),
                        visualTransformation = if (showPassword) VisualTransformation.None else PasswordVisualTransformation(),
                        keyboardOptions = KeyboardOptions(
                            keyboardType = KeyboardType.Password,
                            imeAction = ImeAction.Done,
                        ),
                        keyboardActions = KeyboardActions(onDone = { viewModel.submitLogin() }),
                        colors = OutlinedTextFieldDefaults.colors(
                            focusedBorderColor = AgriColors.PrimaryGreen,
                            unfocusedBorderColor = AgriColors.BorderSubtle,
                            focusedLabelColor = AgriColors.PrimaryGreen,
                            focusedContainerColor = Color.White,
                            unfocusedContainerColor = AgriColors.SurfaceSubtle,
                        ),
                        modifier = Modifier.fillMaxWidth(),
                        textStyle = MaterialTheme.typography.bodyLarge,
                    )

                    Button(
                        onClick = viewModel::submitLogin,
                        enabled = !state.isLoading,
                        interactionSource = loginInteractionSource,
                        modifier = Modifier
                            .fillMaxWidth()
                            .scale(loginButtonScale)
                            .heightIn(min = 58.dp),
                        shape = RoundedCornerShape(16.dp),
                        elevation = ButtonDefaults.buttonElevation(
                            defaultElevation = 3.dp,
                            pressedElevation = 1.dp,
                        ),
                        colors = ButtonDefaults.buttonColors(
                            containerColor = AgriColors.PrimaryGreen,
                            contentColor = Color.White,
                            disabledContainerColor = AgriColors.PrimaryGreen.copy(alpha = 0.7f),
                            disabledContentColor = Color.White,
                        ),
                    ) {
                        if (state.isLoading) {
                            CircularProgressIndicator(
                                color = Color.White,
                                strokeWidth = 2.5.dp,
                                modifier = Modifier.size(22.dp),
                            )
                            Spacer(modifier = Modifier.width(10.dp))
                            Text(
                                text = stringResource(R.string.login_loading),
                                fontSize = 17.sp,
                                fontWeight = FontWeight.Bold,
                            )
                        } else {
                            Icon(
                                imageVector = Icons.AutoMirrored.Rounded.Login,
                                contentDescription = null,
                                modifier = Modifier.size(22.dp),
                            )
                            Spacer(modifier = Modifier.width(8.dp))
                            Text(
                                text = stringResource(R.string.login_button),
                                fontSize = 18.sp,
                                fontWeight = FontWeight.ExtraBold,
                                letterSpacing = 0.5.sp,
                            )
                        }
                    }
                }
            }

            // Attractive Regional Language Selector Card
            Surface(
                modifier = Modifier.fillMaxWidth(),
                shape = RoundedCornerShape(20.dp),
                color = AgriColors.Surface,
                shadowElevation = 2.dp,
                border = BorderStroke(1.dp, AgriColors.BorderSubtle),
            ) {
                Column(
                    modifier = Modifier
                        .fillMaxWidth()
                        .padding(horizontal = 16.dp, vertical = 16.dp),
                    verticalArrangement = Arrangement.spacedBy(12.dp),
                ) {
                    Row(
                        verticalAlignment = Alignment.CenterVertically,
                        horizontalArrangement = Arrangement.spacedBy(8.dp),
                    ) {
                        Surface(
                            shape = CircleShape,
                            color = AgriColors.MintTint,
                            modifier = Modifier.size(32.dp),
                        ) {
                            Box(contentAlignment = Alignment.Center) {
                                Icon(
                                    imageVector = Icons.Rounded.Translate,
                                    contentDescription = null,
                                    tint = AgriColors.PrimaryGreen,
                                    modifier = Modifier.size(18.dp),
                                )
                            }
                        }
                        Text(
                            text = stringResource(R.string.login_select_language),
                            style = MaterialTheme.typography.titleMedium,
                            color = AgriColors.TextPrimary,
                        )
                    }

                    val languages = AppLanguage.entries
                    Column(verticalArrangement = Arrangement.spacedBy(10.dp)) {
                        languages.chunked(2).forEach { rowItems ->
                            Row(
                                modifier = Modifier.fillMaxWidth(),
                                horizontalArrangement = Arrangement.spacedBy(10.dp),
                            ) {
                                rowItems.forEach { lang ->
                                    LanguageOptionTile(
                                        language = lang,
                                        selected = lang == state.selectedLanguage,
                                        onClick = { viewModel.onSelectLanguage(lang) },
                                        modifier = Modifier.weight(1f),
                                    )
                                }
                            }
                        }
                    }
                }
            }

            Spacer(modifier = Modifier.height(8.dp))
        }
    }
}

@Composable
private fun LanguageOptionTile(
    language: AppLanguage,
    selected: Boolean,
    onClick: () -> Unit,
    modifier: Modifier = Modifier,
) {
    val containerColor by animateColorAsState(
        targetValue = if (selected) AgriColors.MintTint else AgriColors.SurfaceSubtle,
        label = "lang_bg",
    )
    val borderColor by animateColorAsState(
        targetValue = if (selected) AgriColors.PrimaryGreen else AgriColors.BorderSubtle,
        label = "lang_border",
    )

    Surface(
        modifier = modifier
            .heightIn(min = 58.dp)
            .clip(RoundedCornerShape(14.dp))
            .clickable(onClick = onClick),
        shape = RoundedCornerShape(14.dp),
        color = containerColor,
        border = BorderStroke(width = if (selected) 2.dp else 1.dp, color = borderColor),
        shadowElevation = if (selected) 2.dp else 0.dp,
    ) {
        Row(
            modifier = Modifier
                .fillMaxWidth()
                .padding(horizontal = 12.dp, vertical = 12.dp),
            verticalAlignment = Alignment.CenterVertically,
            horizontalArrangement = Arrangement.SpaceBetween,
        ) {
            Row(
                verticalAlignment = Alignment.CenterVertically,
                modifier = Modifier.weight(1f),
            ) {
                Surface(
                    shape = RoundedCornerShape(8.dp),
                    color = if (selected) AgriColors.PrimaryGreen else Color.White,
                    border = if (selected) null else BorderStroke(1.dp, AgriColors.BorderSubtle),
                ) {
                    Text(
                        text = language.code.uppercase(),
                        fontSize = 11.sp,
                        fontWeight = FontWeight.Bold,
                        color = if (selected) Color.White else AgriColors.TextSecondary,
                        modifier = Modifier.padding(horizontal = 7.dp, vertical = 3.dp),
                    )
                }
                Spacer(modifier = Modifier.width(8.dp))
                Text(
                    text = language.nativeDisplayName,
                    fontSize = 16.sp,
                    fontWeight = FontWeight.Bold,
                    color = if (selected) AgriColors.PrimaryGreenDark else AgriColors.TextPrimary,
                    maxLines = 1,
                    overflow = TextOverflow.Ellipsis,
                )
            }

            if (selected) {
                Icon(
                    imageVector = Icons.Rounded.CheckCircle,
                    contentDescription = null,
                    tint = AgriColors.PrimaryGreen,
                    modifier = Modifier.size(20.dp),
                )
            }
        }
    }
}
