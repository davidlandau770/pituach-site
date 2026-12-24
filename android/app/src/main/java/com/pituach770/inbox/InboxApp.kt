package com.pituach770.inbox

import android.app.Application
import android.util.Log
import com.google.firebase.FirebaseApp
import com.google.firebase.messaging.FirebaseMessaging
import kotlinx.coroutines.CancellationException
import kotlinx.coroutines.CoroutineScope
import kotlinx.coroutines.Dispatchers
import kotlinx.coroutines.SupervisorJob
import kotlinx.coroutines.launch
import kotlinx.coroutines.tasks.await

class InboxApp : Application() {
    private val scope = CoroutineScope(SupervisorJob() + Dispatchers.Main)

    override fun onCreate() {
        super.onCreate()
        Notifications.createChannel(this)
    }

    /**
     * Tells the hub where to send this phone's notifications, and whether the phone shows them. Called whenever the
     * app opens, so what failed once is tried again. Needs a signed-in page.
     */
    fun reportPhone(newToken: String? = null) {
        if (!Hub.signedIn) return
        scope.launch {
            try {
                val token = newToken ?: pushToken() ?: return@launch
                Hub.saveDevice(token, Notifications.allowed(this@InboxApp))
            } catch (error: CancellationException) {
                throw error
            } catch (error: Exception) {
                Log.w("Inbox", "This phone was not reported to the hub: $error")
            }
        }
    }

    private suspend fun pushToken(): String? = when {
        FirebaseApp.getApps(this).isNotEmpty() -> FirebaseMessaging.getInstance().token.await()
        // Built without Firebase's settings: DebugPush stands in for it
        BuildConfig.DEBUG -> "debug-phone"
        else -> null
    }
}
