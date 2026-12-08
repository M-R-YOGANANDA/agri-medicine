// Top-level build file for AgriBot (AGP 9.x with built-in Kotlin support)
plugins {
    id("com.android.application") version "9.4.1" apply false
    id("org.jetbrains.kotlin.plugin.compose") version "2.3.21" apply false
    id("org.jetbrains.kotlin.plugin.serialization") version "2.3.21" apply false
    id("com.google.dagger.hilt.android") version "2.59.2" apply false
    id("com.google.devtools.ksp") version "2.3.6" apply false
    id("com.google.gms.google-services") version "4.4.2" apply false
}

// Keep Gradle intermediates outside OneDrive to prevent Windows Cloud Files reparse-point snapshotting errors
if (rootDir.absolutePath.contains("OneDrive", ignoreCase = true)) {
    val externalBuildRoot = java.io.File(System.getProperty("java.io.tmpdir"), "AgriBotGradleBuild")
    allprojects {
        layout.buildDirectory.set(java.io.File(externalBuildRoot, project.name))
    }
}
