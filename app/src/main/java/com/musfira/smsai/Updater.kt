package com.musfira.smsai

import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.content.pm.PackageInstaller
import android.content.pm.PackageManager
import android.os.Build
import org.json.JSONObject
import java.io.File
import java.io.IOException
import java.security.MessageDigest

/**
 * One-tap in-app updates from the public GitHub release.
 * The APK is checked against SHA256SUMS.txt, and Android itself refuses any APK that is not
 * signed with the same key as the installed app.
 */
object Updater {
    private const val API = "https://api.github.com/repos/musman550/girlfriend-automate/releases/latest"
    private const val APK_NAME = "GirlfriendAutomate.apk"

    data class Release(val version: String, val apkUrl: String, val sumsUrl: String?, val notes: String)

    fun installedVersion(ctx: Context): String {
        val info = if (Build.VERSION.SDK_INT >= 33) {
            ctx.packageManager.getPackageInfo(ctx.packageName, PackageManager.PackageInfoFlags.of(0))
        } else {
            @Suppress("DEPRECATION") ctx.packageManager.getPackageInfo(ctx.packageName, 0)
        }
        return info.versionName ?: "0"
    }

    fun newer(a: String, b: String): Boolean {
        val x = a.removePrefix("v").split(".").map { it.toIntOrNull() ?: 0 }
        val y = b.removePrefix("v").split(".").map { it.toIntOrNull() ?: 0 }
        for (i in 0 until maxOf(x.size, y.size)) {
            val p = x.getOrElse(i) { 0 }
            val q = y.getOrElse(i) { 0 }
            if (p != q) return p > q
        }
        return false
    }

    suspend fun latest(): Release? {
        val j = JSONObject(ApiClient.getJson(API, null, mapOf("Accept" to "application/vnd.github+json")))
        val assets = j.optJSONArray("assets") ?: return null
        var apk: String? = null
        var sums: String? = null
        for (i in 0 until assets.length()) {
            val a = assets.getJSONObject(i)
            when (a.optString("name")) {
                APK_NAME -> apk = a.optString("browser_download_url")
                "SHA256SUMS.txt" -> sums = a.optString("browser_download_url")
            }
        }
        if (apk == null) return null
        return Release(j.optString("tag_name").removePrefix("v"), apk, sums, j.optString("body"))
    }

    private fun sha256(f: File): String {
        val md = MessageDigest.getInstance("SHA-256")
        f.inputStream().use { input ->
            val buf = ByteArray(64 * 1024)
            while (true) {
                val n = input.read(buf)
                if (n < 0) break
                md.update(buf, 0, n)
            }
        }
        return md.digest().joinToString("") { "%02x".format(it) }
    }

    suspend fun download(ctx: Context, rel: Release): File {
        val dir = File(ctx.cacheDir, "update").apply { mkdirs() }
        val file = File(dir, "update.apk")
        ApiClient.download(rel.apkUrl, file)
        if (rel.sumsUrl != null) {
            val sums = ApiClient.getJson(rel.sumsUrl)
            val expected = sums.lines().firstOrNull { it.contains(APK_NAME) }?.trim()?.split(Regex("\\s+"))?.firstOrNull()
            if (expected == null || !expected.equals(sha256(file), ignoreCase = true)) {
                file.delete()
                throw IOException("Checksum mismatch, update rejected")
            }
        }
        return file
    }

    fun install(ctx: Context, file: File) {
        val installer = ctx.packageManager.packageInstaller
        val params = PackageInstaller.SessionParams(PackageInstaller.SessionParams.MODE_FULL_INSTALL)
        if (Build.VERSION.SDK_INT >= 31) params.setRequireUserAction(PackageInstaller.SessionParams.USER_ACTION_NOT_REQUIRED)
        val id = installer.createSession(params)
        installer.openSession(id).use { session ->
            file.inputStream().use { input ->
                session.openWrite("update", 0, file.length()).use { out ->
                    input.copyTo(out)
                    session.fsync(out)
                }
            }
            val intent = Intent(ctx, InstallReceiver::class.java).setAction("com.musfira.smsai.INSTALL_RESULT")
            val flags = PendingIntent.FLAG_UPDATE_CURRENT or (if (Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0)
            session.commit(PendingIntent.getBroadcast(ctx, id, intent, flags).intentSender)
        }
    }
}
