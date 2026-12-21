plugins {
    id("com.android.application")
    id("org.jetbrains.kotlin.android")
}

kotlin {
    compilerOptions { jvmTarget.set(org.jetbrains.kotlin.gradle.dsl.JvmTarget.JVM_17) }
}

android {
    namespace = "com.musfira.smsai"
    compileSdk = 36

    defaultConfig {
        applicationId = "com.musfira.smsai"
        minSdk = 28          // Android 9.0
        targetSdk = 36
        // CI passes -PversionNameOverride=1.5.<run> and -PversionCodeOverride=<100+run>
        versionCode = (project.findProperty("versionCodeOverride") as String?)?.toIntOrNull() ?: 6
        versionName = (project.findProperty("versionNameOverride") as String?) ?: "1.5.0"
    }

    signingConfigs {
        create("release") {
            val ks = System.getenv("KEYSTORE_PATH")
            if (ks != null) {
                storeFile = file(ks)
                storePassword = System.getenv("KEYSTORE_PASSWORD")
                keyAlias = System.getenv("KEY_ALIAS")
                keyPassword = System.getenv("KEYSTORE_PASSWORD")
            }
        }
    }

    buildTypes {
        release {
            if (System.getenv("KEYSTORE_PATH") != null) {
                signingConfig = signingConfigs.getByName("release")
            }
            isMinifyEnabled = true
            isShrinkResources = true
            proguardFiles(getDefaultProguardFile("proguard-android-optimize.txt"), "proguard-rules.pro")
        }
    }
    compileOptions {
        sourceCompatibility = JavaVersion.VERSION_17
        targetCompatibility = JavaVersion.VERSION_17
    }
    lint {
        abortOnError = false
        xmlReport = true
        htmlReport = false
        textReport = false
        // Newer androidx releases need compileSdk 37 and a newer Android Gradle Plugin.
        // Dependabot opens a tested pull request when that toolchain is adopted, so this check is informational only.
        disable += "GradleDependency"
        // targetSdk 36 is the highest this toolchain can compile against (37 needs a newer Android Gradle Plugin).
        disable += "OldTargetApi"
        // Gradle patch releases appear weekly; the weekly maintenance job and Dependabot keep tooling current.
        disable += "AndroidGradlePluginVersion"
    }
}

dependencies {
    implementation("androidx.core:core-ktx:1.17.0")
    implementation("androidx.appcompat:appcompat:1.7.1")
    implementation("com.google.android.material:material:1.13.0")
    implementation("org.jetbrains.kotlinx:kotlinx-coroutines-android:1.11.0")
    implementation("com.squareup.okhttp3:okhttp:4.12.1")
    implementation("androidx.work:work-runtime-ktx:2.11.0")
}
