import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.plugin.compose")
    id("org.jetbrains.kotlin.plugin.serialization")
    id("com.google.dagger.hilt.android")
    id("com.google.devtools.ksp")
}

// Conditionally apply Google Services plugin only when google-services.json is present.
// Never fabricate Firebase credentials; keep builds working cleanly until developer adds google-services.json.
val googleServicesFile = file("google-services.json")
val hasGoogleServices = googleServicesFile.exists()
if (hasGoogleServices) {
    apply(plugin = "com.google.gms.google-services")
}

val localProps = Properties().apply {
    val propFile = rootProject.file("local.properties")
    if (propFile.exists()) {
        propFile.inputStream().use { load(it) }
    }
}

fun resolveUrl(propKey: String, defaultUrl: String): String {
    val raw = localProps.getProperty(propKey)?.trim().orEmpty().ifEmpty { defaultUrl }
    return if (raw.endsWith("/")) raw else "$raw/"
}

val devBaseUrl = resolveUrl("agribot.devBaseUrl", "http://10.0.2.2:3001/")
val prodBaseUrl = resolveUrl("agribot.prodBaseUrl", "https://api.example.com/")

android {
    namespace = "com.agribot"
    compileSdk = 35

    defaultConfig {
        applicationId = "com.agribot"
        minSdk = 26
        targetSdk = 35
        versionCode = 1
        versionName = "1.0.0"

        testInstrumentationRunner = "androidx.test.runner.AndroidJUnitRunner"
        vectorDrawables {
            useSupportLibrary = true
        }

        buildConfigField("boolean", "FIREBASE_CONFIGURED", hasGoogleServices.toString())
    }

    buildTypes {
        debug {
            isMinifyEnabled = false
            buildConfigField("String", "BASE_URL", "\"$devBaseUrl\"")
            buildConfigField("boolean", "ALLOW_LOCAL_SIMULATOR", "true")
            manifestPlaceholders["usesCleartextTraffic"] = "true"
        }
        release {
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(
                getDefaultProguardFile("proguard-android-optimize.txt"),
                "proguard-rules.pro"
            )
            // Release builds strictly use HTTPS and disallow cleartext HTTP and simulator triggers
            buildConfigField("String", "BASE_URL", "\"$prodBaseUrl\"")
            buildConfigField("boolean", "ALLOW_LOCAL_SIMULATOR", "false")
            manifestPlaceholders["usesCleartextTraffic"] = "false"
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlin {
        compilerOptions {
            freeCompilerArgs.add("-Xannotation-default-target=param-property")
        }
    }

    buildFeatures {
        compose = true
        buildConfig = true
    }

    packaging {
        resources {
            excludes += "/META-INF/{AL2.0,LGPL2.1}"
        }
    }

    testOptions {
        unitTests {
            isIncludeAndroidResources = true
            isReturnDefaultValues = true
        }
    }
}

dependencies {
    val composeBom = platform("androidx.compose:compose-bom:2025.02.00")
    implementation(composeBom)
    androidTestImplementation(composeBom)

    // Core AndroidX
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.appcompat:appcompat:1.7.0")
    implementation("androidx.lifecycle:lifecycle-runtime-ktx:2.8.7")
    implementation("androidx.lifecycle:lifecycle-runtime-compose:2.8.7")
    implementation("androidx.lifecycle:lifecycle-viewmodel-compose:2.8.7")
    implementation("androidx.activity:activity-compose:1.10.0")

    // Jetpack Compose Material 3 & Icons
    implementation("androidx.compose.ui:ui")
    implementation("androidx.compose.ui:ui-graphics")
    implementation("androidx.compose.ui:ui-tooling-preview")
    implementation("androidx.compose.material3:material3")
    implementation("androidx.compose.material:material-icons-extended")
    debugImplementation("androidx.compose.ui:ui-tooling")
    debugImplementation("androidx.compose.ui:ui-test-manifest")

    // Navigation Compose
    implementation("androidx.navigation:navigation-compose:2.8.8")
    implementation("androidx.hilt:hilt-navigation-compose:1.2.0")

    // Dependency Injection - Hilt + WorkManager Hilt integration
    implementation("com.google.dagger:hilt-android:2.59.2")
    ksp("com.google.dagger:hilt-android-compiler:2.59.2")
    implementation("androidx.hilt:hilt-work:1.2.0")
    ksp("androidx.hilt:hilt-compiler:1.2.0")

    // Networking - Retrofit + OkHttp + Kotlin Serialization
    implementation("com.squareup.retrofit2:retrofit:2.11.0")
    implementation("com.squareup.retrofit2:converter-kotlinx-serialization:2.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.0")
    implementation("com.squareup.okhttp3:logging-interceptor:4.12.0")
    implementation("org.jetbrains.kotlinx:kotlinx-serialization-json:1.8.0")

    // Coroutines & Play Services Tasks
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.10.1")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.10.1")

    // Local Storage - DataStore
    implementation("androidx.datastore:datastore-preferences:1.1.2")

    // Background Scheduling - WorkManager
    implementation("androidx.work:work-runtime-ktx:2.10.0")

    // Push Notifications - Firebase Cloud Messaging
    implementation(platform("com.google.firebase:firebase-bom:33.9.0"))
    implementation("com.google.firebase:firebase-messaging-ktx")

    // Unit Testing
    testImplementation("junit:junit:4.13.2")
    testImplementation("org.jetbrains.kotlinx:kotlinx-coroutines-test:1.10.1")
    testImplementation("com.squareup.okhttp3:mockwebserver:4.12.0")
    testImplementation("io.mockk:mockk:1.13.16")
    testImplementation("org.robolectric:robolectric:4.14.1")
    // Ensure ASM supports JDK 25 bytecode (major version 69) used by Android Studio JBR
    testImplementation("org.ow2.asm:asm:9.9")
    testImplementation("org.ow2.asm:asm-commons:9.9")
    testImplementation("org.ow2.asm:asm-tree:9.9")
    testImplementation("org.ow2.asm:asm-analysis:9.9")
    testImplementation("org.ow2.asm:asm-util:9.9")
    testImplementation("androidx.test:core:1.6.1")
    testImplementation("androidx.work:work-testing:2.10.0")

    // Instrumented / Compose Testing
    androidTestImplementation("androidx.test.ext:junit:1.2.1")
    androidTestImplementation("androidx.test.espresso:espresso-core:3.6.1")
    androidTestImplementation("androidx.compose.ui:ui-test-junit4")
}

configurations.matching { it.name.contains("UnitTest", ignoreCase = true) }.configureEach {
    resolutionStrategy {
        force(
            "org.ow2.asm:asm:9.9",
            "org.ow2.asm:asm-commons:9.9",
            "org.ow2.asm:asm-tree:9.9",
            "org.ow2.asm:asm-analysis:9.9",
            "org.ow2.asm:asm-util:9.9",
        )
    }
}

// Mirror final APKs back to app/build/outputs/apk when intermediates reside outside OneDrive
if (rootDir.absolutePath.contains("OneDrive", ignoreCase = true)) {
    val localApkTarget = projectDir.resolve("build/outputs/apk")
    val externalApkDirProvider = layout.buildDirectory.dir("outputs/apk")
    tasks.configureEach {
        if (name == "assembleDebug" || name == "assembleRelease") {
            doLast {
                val srcDir = externalApkDirProvider.get().asFile
                if (srcDir.exists()) {
                    localApkTarget.mkdirs()
                    srcDir.copyRecursively(localApkTarget, overwrite = true)
                }
            }
        }
    }
}
