package com.pituach770.inbox

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import android.util.Base64
import org.json.JSONObject

/**
 * Debug builds only: stands in for Firebase, to try notifications on an emulator.
 *
 *   adb shell am broadcast -n com.pituach770.inbox/.DebugPush --es data <the message's data, JSON in base64>
 */
class DebugPush : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val data = JSONObject(String(Base64.decode(intent.getStringExtra("data"), Base64.DEFAULT)))
        Notifications.receive(context, data.keys().asSequence().associateWith { data.getString(it) })
    }
}
