package com.agribot.ui.theme

import androidx.compose.material3.MaterialTheme
import androidx.compose.material3.Typography
import androidx.compose.material3.lightColorScheme
import androidx.compose.runtime.Composable
import androidx.compose.ui.graphics.Brush
import androidx.compose.ui.graphics.Color
import androidx.compose.ui.text.TextStyle
import androidx.compose.ui.text.font.FontWeight
import androidx.compose.ui.unit.sp

object AgriColors {
    val PrimaryGreen = Color(0xFF1B5E20)
    val PrimaryGreenDark = Color(0xFF0E3D16)
    val FreshGreen = Color(0xFF2E7D32)
    val SoftLeaf = Color(0xFF43A047)
    val MintTint = Color(0xFFEAF5EC)

    val Background = Color(0xFFF5F8F5)
    val Surface = Color(0xFFFFFFFF)
    val SurfaceSubtle = Color(0xFFF8FBF8)
    val BorderSubtle = Color(0xFFDCE6DC)
    val DividerLight = Color(0xFFE9EFE9)

    val TextPrimary = Color(0xFF111827)
    val TextSecondary = Color(0xFF4B5563)
    val MutedSlate = Color(0xFF6B7280)

    // Semantic Priority Palette (clear hierarchy without visual clutter)
    val RedAccent = Color(0xFFC62828)
    val RedBg = Color(0xFFFFF1F1)
    val RedSurfaceTint = Color(0xFFFFFAFA)
    val RedText = Color(0xFF7F1D1D)

    val OrangeAccent = Color(0xFFD97706)
    val OrangeBg = Color(0xFFFFF7ED)
    val OrangeSurfaceTint = Color(0xFFFFFCF7)
    val OrangeText = Color(0xFF92400E)

    val GreenAccent = Color(0xFF2E7D32)
    val GreenBg = Color(0xFFE8F5E9)
    val GreenSurfaceTint = Color(0xFFF8FCF8)
    val GreenText = Color(0xFF14532D)

    val BlueAccent = Color(0xFF1565C0)
    val BlueBg = Color(0xFFEFF6FF)
    val BlueSurfaceTint = Color(0xFFF8FBFF)
    val BlueText = Color(0xFF1E3A8A)
}

object AgriGradients {
    val HeroHeader = Brush.linearGradient(
        colors = listOf(
            AgriColors.PrimaryGreenDark,
            AgriColors.PrimaryGreen,
            AgriColors.FreshGreen,
        )
    )

    val SurfaceWash = Brush.verticalGradient(
        colors = listOf(
            Color(0xFFF1F7F1),
            AgriColors.Background,
        )
    )
}

private val LightColors = lightColorScheme(
    primary = AgriColors.PrimaryGreen,
    onPrimary = Color.White,
    primaryContainer = AgriColors.GreenBg,
    onPrimaryContainer = AgriColors.PrimaryGreenDark,
    secondary = AgriColors.FreshGreen,
    onSecondary = Color.White,
    secondaryContainer = AgriColors.MintTint,
    onSecondaryContainer = AgriColors.PrimaryGreen,
    background = AgriColors.Background,
    onBackground = AgriColors.TextPrimary,
    surface = AgriColors.Surface,
    onSurface = AgriColors.TextPrimary,
    surfaceVariant = AgriColors.SurfaceSubtle,
    onSurfaceVariant = AgriColors.TextSecondary,
    outline = AgriColors.BorderSubtle,
    error = AgriColors.RedAccent,
    onError = Color.White,
)

private val FarmerFriendlyTypography = Typography(
    displaySmall = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 28.sp,
        lineHeight = 34.sp,
        letterSpacing = (-0.25).sp,
    ),
    headlineLarge = TextStyle(
        fontWeight = FontWeight.ExtraBold,
        fontSize = 24.sp,
        lineHeight = 30.sp,
    ),
    headlineMedium = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 19.sp,
        lineHeight = 25.sp,
    ),
    titleLarge = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 18.sp,
        lineHeight = 24.sp,
    ),
    titleMedium = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 16.sp,
        lineHeight = 22.sp,
    ),
    bodyLarge = TextStyle(
        fontWeight = FontWeight.Normal,
        fontSize = 15.5.sp,
        lineHeight = 22.sp,
    ),
    bodyMedium = TextStyle(
        fontWeight = FontWeight.Normal,
        fontSize = 14.sp,
        lineHeight = 20.sp,
    ),
    labelLarge = TextStyle(
        fontWeight = FontWeight.Bold,
        fontSize = 15.sp,
        lineHeight = 20.sp,
    ),
    labelMedium = TextStyle(
        fontWeight = FontWeight.SemiBold,
        fontSize = 12.5.sp,
        lineHeight = 16.sp,
    ),
)

@Composable
fun AgriBotTheme(content: @Composable () -> Unit) {
    MaterialTheme(
        colorScheme = LightColors,
        typography = FarmerFriendlyTypography,
        content = content,
    )
}
