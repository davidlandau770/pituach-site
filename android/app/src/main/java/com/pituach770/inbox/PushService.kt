package com.pituach770.inbox

import com.google.firebase.messaging.FirebaseMessagingService
import com.google.firebase.messaging.RemoteMessage

/** What the hub sends (server/src/hub/hub.notify.ts), also while the app is closed */
class PushService : FirebaseMessagingService() {
    override fun onNewToken(token: String) = (application as InboxApp).reportPhone(token)

    override fun onMessageReceived(message: RemoteMessage) = Notifications.receive(this, message.data)
}
