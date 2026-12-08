package com.agribot.ui.components

import androidx.compose.animation.animateColorAsState
import androidx.compose.animation.core.FastOutSlowInEasing
import androidx.compose.animation.core.RepeatMode
import androidx.compose.animation.core.animateFloat
import androidx.compose.animation.core.infiniteRepeatable
import androidx.compose.animation.core.rememberInfiniteTransition
import androidx.compose.animation.core.tween
import androidx.compose.foundation.background
import androidx.compose.foundation.border
import androidx.compose.foundation.layout.Box
import androidx.compose.foundation.layout.size
import androidx.compose.foundation.shape.CircleShape
import androidx.compose.material.icons.Icons
import androidx.compose.material.icons.automirrored.rounded.ReceiptLong
import androidx.compose.material.icons.rounded.Agriculture
import androidx.compose.material.icons.rounded.AssignmentTurnedIn
import androidx.compose.material.icons.rounded.CalendarMonth
import androidx.compose.material.icons.rounded.CheckCircle
import androidx.compose.material.icons.rounded.Coronavirus
import androidx.compose.material.icons.rounded.CurrencyRupee
import androidx.compose.material.icons.rounded.DoNotDisturbOn
import androidx.compose.material.icons.rounded.Eco
import androidx.compose.material.icons.rounded.GppMaybe
import androidx.compose.material.icons.rounded.Info
import androidx.compose.material.icons.rounded.PauseCircle
import androidx.compose.material.icons.rounded.PestControl
import androidx.compose.material.icons.rounded.ReportProblem
import androidx.compose.material.icons.rounded.Sanitizer
import androidx.compose.material.icons.rounded.Science
import androidx.compose.material.icons.rounded.Thermostat
import androidx.compose.material.icons.rounded.Thunderstorm
import androidx.compose.material.icons.rounded.Verified
import androidx.compose.material.icons.rounded.WarningAmber
import androidx.compose.material.icons.rounded.WbSunny
import androidx.compose.material3.Icon
import androidx.compose.runtime.Composable
import androidx.compose.runtime.getValue
import androidx.compose.ui.Alignment
import androidx.compose.ui.Modifier
import androidx.compose.ui.draw.alpha
import androidx.compose.ui.draw.clip
import androidx.compose.ui.draw.shadow
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.graphics.vector.ImageVector
import androidx.compose.ui.unit.Dp
import androidx.compose.ui.unit.dp
import com.agribot.domain.model.AlertColorBand
import com.agribot.domain.model.AlertPriority
import com.agribot.domain.model.AlertType
import com.agribot.ui.theme.AgriColors
import com.agribot.ui.theme.AgriGradients

@Composable
fun AgriBotLogo(
    modifier: Modifier = Modifier,
    size: Dp = 52.dp,
    elevated: Boolean = true,
) {
    val outerModifier = modifier
        .size(size)
        .let { m -> if (elevated) m.shadow(elevation = 6.dp, shape = CircleShape, clip = false) else m }
        .clip(CircleShape)
        .background(AgriGradients.HeroHeader)
        .border(width = 2.dp, color = Color.White.copy(alpha = 0.28f), shape = CircleShape)

    Box(
        modifier = outerModifier,
        contentAlignment = Alignment.Center,
    ) {
        Icon(
            imageVector = Icons.Rounded.Eco,
            contentDescription = "AgriBot Logo",
            tint = Color.White,
            modifier = Modifier.size(size * 0.56f),
        )
    }
}

@Composable
fun PulsingStatusDot(
    color: Color,
    isPulsing: Boolean,
    size: Dp = 9.dp,
    modifier: Modifier = Modifier,
) {
    val transition = rememberInfiniteTransition(label = "status_pulse")
    val pulseAlpha by transition.animateFloat(
        initialValue = 1f,
        targetValue = if (isPulsing) 0.3f else 1f,
        animationSpec = infiniteRepeatable(
            animation = tween(durationMillis = 850, easing = FastOutSlowInEasing),
            repeatMode = RepeatMode.Reverse,
        ),
        label = "pulse_alpha",
    )
    val animatedColor by animateColorAsState(targetValue = color, label = "dot_color")
    Box(
        modifier = modifier
            .size(size)
            .alpha(pulseAlpha)
            .clip(CircleShape)
            .background(animatedColor),
    )
}

fun AlertType.iconVector(): ImageVector = when (this) {
    AlertType.SPRAYING_SUITABLE -> Icons.Rounded.Agriculture
    AlertType.AVOID_SPRAYING -> Icons.Rounded.DoNotDisturbOn
    AlertType.HEAVY_RAINFALL -> Icons.Rounded.Thunderstorm
    AlertType.HIGH_TEMPERATURE -> Icons.Rounded.Thermostat
    AlertType.PESTICIDE_REMINDER -> Icons.Rounded.PestControl
    AlertType.FERTILIZER_REMINDER -> Icons.Rounded.Sanitizer
    AlertType.PURCHASE_REQUIREMENT -> Icons.AutoMirrored.Rounded.ReceiptLong
    AlertType.PURCHASE_VERIFICATION_HOLD -> Icons.Rounded.PauseCircle
    AlertType.PHI_RESTRICTION -> Icons.Rounded.GppMaybe
    AlertType.PHI_COMPLETED -> Icons.Rounded.CheckCircle
    AlertType.HARVEST_APPROACHING -> Icons.Rounded.CalendarMonth
    AlertType.HARVESTING_SUITABLE -> Icons.Rounded.WbSunny
    AlertType.RAIN_DURING_HARVEST -> Icons.Rounded.Thunderstorm
    AlertType.DISEASE_PEST_RISK -> Icons.Rounded.Coronavirus
    AlertType.SOIL_TESTING_REMINDER -> Icons.Rounded.Science
    AlertType.FAVORABLE_CROP_PRICE -> Icons.Rounded.CurrencyRupee
    AlertType.LAB_REPORT_AVAILABLE -> Icons.Rounded.AssignmentTurnedIn
}

fun AlertPriority.badgeIcon(): ImageVector = when (this) {
    AlertPriority.CRITICAL -> Icons.Rounded.ReportProblem
    AlertPriority.WARNING -> Icons.Rounded.WarningAmber
    AlertPriority.ADVISORY -> Icons.Rounded.Verified
    AlertPriority.INFO -> Icons.Rounded.Info
}

data class AlertPalette(
    val accent: Color,
    val background: Color,
    val surfaceTint: Color,
    val foreground: Color,
    val borderTint: Color,
)

fun AlertColorBand.palette(): AlertPalette = when (this) {
    AlertColorBand.RED -> AlertPalette(
        accent = AgriColors.RedAccent,
        background = AgriColors.RedBg,
        surfaceTint = AgriColors.RedSurfaceTint,
        foreground = AgriColors.RedText,
        borderTint = Color(0xFFFCA5A5),
    )
    AlertColorBand.ORANGE -> AlertPalette(
        accent = AgriColors.OrangeAccent,
        background = AgriColors.OrangeBg,
        surfaceTint = AgriColors.OrangeSurfaceTint,
        foreground = AgriColors.OrangeText,
        borderTint = Color(0xFFFCD34D),
    )
    AlertColorBand.GREEN -> AlertPalette(
        accent = AgriColors.GreenAccent,
        background = AgriColors.GreenBg,
        surfaceTint = AgriColors.GreenSurfaceTint,
        foreground = AgriColors.GreenText,
        borderTint = Color(0xFFBBF7D0),
    )
    AlertColorBand.BLUE -> AlertPalette(
        accent = AgriColors.BlueAccent,
        background = AgriColors.BlueBg,
        surfaceTint = AgriColors.BlueSurfaceTint,
        foreground = AgriColors.BlueText,
        borderTint = Color(0xFFBFDBFE),
    )
}
