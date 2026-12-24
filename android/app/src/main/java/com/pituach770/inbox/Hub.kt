package com.pituach770.inbox

import android.webkit.CookieManager
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.withContext
import org.json.JSONObject
import java.io.IOException
import java.net.HttpURLConnection
import java.net.URL

/** The answer had a status that is not success. The server asked for something else than trying again when it is 4xx. */
class HubException(val status: Int) : IOException("HTTP $status")

/** The contact hub's API (server/src/hub), signed in with the same cookie as the page in the WebView. */
object Hub {
    private const val API = BuildConfig.SITE + "/api/hub"

    private fun cookie(): String? = CookieManager.getInstance().getCookie(API)

    val signedIn get() = cookie()?.contains("hub_session=") == true

    suspend fun saveDevice(token: String, allowed: Boolean) {
        post("/device", JSONObject().put("token", token).put("allowed", allowed))
    }

    /** `id` stays the same when trying again, so the customer never gets the answer twice. Returns whether it was sent. */
    suspend fun reply(conversationId: String, id: String, body: String): Boolean =
        post("/conversations/$conversationId/reply", JSONObject().put("id", id).put("body", body))
            .optString("delivery") == "sent"

    suspend fun markRead(conversationId: String, lastMessageId: String) {
        post("/conversations/$conversationId/read", JSONObject().put("lastMessageId", lastMessageId))
    }

    private suspend fun post(path: String, body: JSONObject): JSONObject = withContext(Dispatchers.IO) {
        val connection = URL(API + path).openConnection() as HttpURLConnection
        try {
            connection.requestMethod = "POST"
            connection.instanceFollowRedirects = false
            connection.connectTimeout = 20_000
            // The server may be asleep, and takes about a minute to wake up
            connection.readTimeout = 90_000
            connection.doOutput = true
            connection.setRequestProperty("Content-Type", "application/json")
            cookie()?.let { connection.setRequestProperty("Cookie", it) }
            connection.outputStream.use { it.write(body.toString().toByteArray()) }
            val status = connection.responseCode
            // The server renews the sign-in now and then
            connection.headerFields.forEach { (name, values) ->
                if (name.equals("Set-Cookie", ignoreCase = true)) {
                    values.forEach { CookieManager.getInstance().setCookie(API, it) }
                    CookieManager.getInstance().flush()
                }
            }
            if (status !in 200..299) throw HubException(status)
            JSONObject(connection.inputStream.bufferedReader().use { it.readText() })
        } finally {
            connection.disconnect()
        }
    }
}
