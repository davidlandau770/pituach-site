package com.pituach770.inbox

import android.annotation.SuppressLint
import android.app.Notification
import android.app.NotificationChannel
import android.app.NotificationManager
import android.app.PendingIntent
import android.content.Context
import android.content.Intent
import android.net.Uri
import android.os.Bundle
import androidx.core.app.NotificationCompat
import androidx.core.app.NotificationManagerCompat
import androidx.core.app.Person
import androidx.core.app.RemoteInput
import java.util.UUID

/** One notification for each conversation, with its messages and a reply field */
object Notifications {
    private const val CHANNEL = "messages"
    private const val ID = 1
    const val REPLY = "reply"

    // Kept inside the notification itself, to build it again when a message or an answer is added
    private const val SITE = "hub.site"
    private const val NAME = "hub.name"
    private const val MESSAGE_ID = "hub.messageId"
    private const val AT = "hub.at"
    private const val CAN_REPLY = "hub.canReply"

    fun createChannel(context: Context) {
        manager(context).createNotificationChannel(
            NotificationChannel(CHANNEL, context.getString(R.string.channel_messages), NotificationManager.IMPORTANCE_HIGH),
        )
    }

    fun allowed(context: Context) = manager(context).areNotificationsEnabled() &&
        manager(context).getNotificationChannel(CHANNEL)?.importance != NotificationManager.IMPORTANCE_NONE

    private fun manager(context: Context) = context.getSystemService(NotificationManager::class.java)

    private fun shown(context: Context, conversationId: String): Notification? =
        manager(context).activeNotifications.firstOrNull { it.tag == conversationId }?.notification

    @SuppressLint("MissingPermission") // Without the permission Android just does not show it
    private fun post(context: Context, tag: String, notification: Notification) =
        NotificationManagerCompat.from(context).notify(tag, ID, notification)

    fun isUuid(value: String?) = value != null && runCatching { UUID.fromString(value) }.isSuccess

    fun receive(context: Context, data: Map<String, String>) {
        when (data["type"]) {
            "message" -> message(context, data)
            "read" -> read(context, data)
            "test" -> post(
                context,
                "test",
                base(context, openIntent(context, null))
                    .setContentTitle(context.getString(R.string.test_title))
                    .setContentText(context.getString(R.string.test_text))
                    .build(),
            )
        }
    }

    private fun message(context: Context, data: Map<String, String>) {
        val conversationId = data["conversationId"].takeIf(::isUuid) ?: return
        val at = data["at"]?.toLongOrNull() ?: return
        val old = shown(context, conversationId)
        // The hub may send the same message again when it did not hear that the first arrived
        if (old != null && old.extras.getString(MESSAGE_ID) == data["messageId"]) return
        val name = data["name"].orEmpty().ifEmpty { context.getString(R.string.no_name) }
        val extras = Bundle().apply {
            putString(SITE, data["site"])
            putString(NAME, name)
            putString(MESSAGE_ID, data["messageId"])
            putLong(AT, at)
            putBoolean(CAN_REPLY, data["canReply"] == "true")
        }
        val style = styleOf(context, old).addMessage(data["body"].orEmpty(), at, Person.Builder().setName(name).build())
        post(context, conversationId, build(context, conversationId, style, extras).build())
    }

    /** Read or answered somewhere else. What arrived after that stays. */
    private fun read(context: Context, data: Map<String, String>) {
        val conversationId = data["conversationId"] ?: return
        val old = shown(context, conversationId) ?: return
        if (old.extras.getLong(AT) <= (data["at"]?.toLongOrNull() ?: return)) manager(context).cancel(conversationId, ID)
    }

    /** Android shows the reply field as busy until the notification is posted again */
    fun replying(context: Context, conversationId: String, text: String) {
        val old = shown(context, conversationId) ?: return
        val style = styleOf(context, old).addMessage(text, System.currentTimeMillis(), null as Person?)
        post(
            context,
            conversationId,
            build(context, conversationId, style, old.extras).setSilent(true).setSubText(context.getString(R.string.sending)).build(),
        )
    }

    /** Leaves by itself, unless the customer wrote again meanwhile */
    fun replied(context: Context, conversationId: String, answeredId: String) {
        val old = shown(context, conversationId) ?: return
        val notification = build(context, conversationId, styleOf(context, old), old.extras).setSilent(true)
        if (old.extras.getString(MESSAGE_ID) == answeredId) {
            notification.setSubText(context.getString(R.string.sent)).setTimeoutAfter(4_000)
        }
        post(context, conversationId, notification.build())
    }

    fun notReplied(context: Context, conversationId: String, name: String, text: String) {
        shown(context, conversationId)?.let {
            post(context, conversationId, build(context, conversationId, styleOf(context, it), it.extras).setSilent(true).build())
        }
        val explained = context.getString(R.string.not_sent_text, text)
        post(
            context,
            "failed:$conversationId",
            base(context, openIntent(context, conversationId))
                .setContentTitle(context.getString(R.string.not_sent, name))
                .setContentText(explained)
                .setStyle(NotificationCompat.BigTextStyle().bigText(explained))
                .build(),
        )
    }

    /** Only shown on Android 11 and older, which run urgent work under a notification */
    fun sending(context: Context): Notification =
        base(context, openIntent(context, null)).setContentTitle(context.getString(R.string.sending)).setSilent(true).build()

    private fun styleOf(context: Context, old: Notification?) =
        old?.let(NotificationCompat.MessagingStyle::extractMessagingStyleFromNotification)
            ?: NotificationCompat.MessagingStyle(Person.Builder().setName(context.getString(R.string.me)).build())

    private fun base(context: Context, open: PendingIntent) = NotificationCompat.Builder(context, CHANNEL)
        .setSmallIcon(R.drawable.ic_notification)
        .setColor(context.getColor(R.color.accent))
        .setContentIntent(open)
        .setAutoCancel(true)

    private fun build(context: Context, conversationId: String, style: NotificationCompat.MessagingStyle, details: Bundle): NotificationCompat.Builder {
        val kept = Bundle().apply {
            for (key in listOf(SITE, NAME, MESSAGE_ID)) putString(key, details.getString(key))
            putLong(AT, details.getLong(AT))
            putBoolean(CAN_REPLY, details.getBoolean(CAN_REPLY))
        }
        style.setConversationTitle("${kept.getString(NAME)} · ${kept.getString(SITE)}")
        val builder = base(context, openIntent(context, conversationId))
            .setCategory(NotificationCompat.CATEGORY_MESSAGE)
            .setPriority(NotificationCompat.PRIORITY_HIGH)
            // On a locked screen, by the phone's own setting, only that there is a message
            .setVisibility(NotificationCompat.VISIBILITY_PRIVATE)
            .setWhen(kept.getLong(AT))
            .setShowWhen(true)
            .setStyle(style)
            .addExtras(kept)
        if (kept.getBoolean(CAN_REPLY)) builder.addAction(replyAction(context, conversationId, kept))
        return builder
    }

    private fun replyAction(context: Context, conversationId: String, kept: Bundle): NotificationCompat.Action {
        val intent = Intent(context, ReplyReceiver::class.java)
            // Makes the pending intents of different conversations different
            .setData(Uri.parse("hub:$conversationId"))
            .putExtra(ReplyReceiver.CONVERSATION, conversationId)
            .putExtra(ReplyReceiver.MESSAGE, kept.getString(MESSAGE_ID))
            .putExtra(ReplyReceiver.NAME, kept.getString(NAME))
        // Mutable, because Android adds what was typed
        val mutable = if (android.os.Build.VERSION.SDK_INT >= 31) PendingIntent.FLAG_MUTABLE else 0
        val pending = PendingIntent.getBroadcast(context, 0, intent, PendingIntent.FLAG_UPDATE_CURRENT or mutable)
        return NotificationCompat.Action.Builder(R.drawable.ic_notification, context.getString(R.string.reply), pending)
            .addRemoteInput(RemoteInput.Builder(REPLY).setLabel(context.getString(R.string.reply_hint)).build())
            .setSemanticAction(NotificationCompat.Action.SEMANTIC_ACTION_REPLY)
            .setShowsUserInterface(false)
            // Only the owner answers customers: whoever holds a locked phone has to unlock it first
            .setAuthenticationRequired(true)
            .build()
    }

    private fun openIntent(context: Context, conversationId: String?): PendingIntent {
        val intent = Intent(context, MainActivity::class.java).addFlags(Intent.FLAG_ACTIVITY_NEW_TASK)
        if (conversationId != null) intent.setData(Uri.parse("hub:$conversationId"))
        return PendingIntent.getActivity(context, 0, intent, PendingIntent.FLAG_IMMUTABLE or PendingIntent.FLAG_UPDATE_CURRENT)
    }
}
