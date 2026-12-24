import java.util.Properties

plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

// Without Firebase's settings the app still builds and shows the inbox, only without notifications
if (file("google-services.json").exists()) apply(plugin = "com.google.gms.google-services")

// The key that signs what is uploaded to Google Play, kept outside the project
val releaseSigning = File(System.getProperty("user.home"), ".pituach770/keystore.properties")
    .takeIf { it.exists() }
    ?.let { file -> Properties().apply { file.inputStream().use(::load) } }

// The owner's inbox (client/src/inbox) as an app, with a notification for each message and a reply from it
android {
    namespace = "com.pituach770.inbox"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.pituach770.inbox"
        minSdk = 26
        targetSdk = 36
        versionCode = 1
        versionName = "1.0"
    }

    signingConfigs {
        if (releaseSigning != null) {
            create("release") {
                storeFile = file(releaseSigning.getProperty("storeFile"))
                storePassword = releaseSigning.getProperty("storePassword")
                keyAlias = releaseSigning.getProperty("keyAlias")
                keyPassword = releaseSigning.getProperty("storePassword")
            }
        }
    }

    buildFeatures {
        buildConfig = true
    }

    buildTypes {
        debug {
            // With `adb reverse tcp:5190 tcp:5190`, the phone's localhost reaches the development site
            buildConfigField("String", "SITE", "\"http://localhost:5190\"")
            manifestPlaceholders["usesCleartext"] = "true"
        }
        release {
            buildConfigField("String", "SITE", "\"https://pituach770.com\"")
            manifestPlaceholders["usesCleartext"] = "false"
            isMinifyEnabled = true
            isShrinkResources = true
            signingConfig = signingConfigs.findByName("release")
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"))
        }
    }

    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }

    kotlinOptions {
        jvmTarget = "17"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.15.0")
    implementation("androidx.work:work-runtime-ktx:2.10.0")
    implementation(platform("com.google.firebase:firebase-bom:33.7.0"))
    implementation("com.google.firebase:firebase-messaging")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-play-services:1.9.0")
}
