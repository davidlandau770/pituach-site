package com.pituach770.inbox

import android.content.BroadcastReceiver
import android.content.Context
import android.content.Intent
import androidx.core.app.RemoteInput
import androidx.work.BackoffPolicy
import androidx.work.Constraints
import androidx.work.CoroutineWorker
import androidx.work.ForegroundInfo
import androidx.work.NetworkType
import androidx.work.OneTimeWorkRequestBuilder
import androidx.work.OutOfQuotaPolicy
import androidx.work.WorkManager
import androidx.work.WorkerParameters
import androidx.work.workDataOf
import java.io.IOException
import java.util.UUID
import java.util.concurrent.TimeUnit

/** An answer typed in the notification. It is sent by work of its own, which waits for a connection when there is none. */
class ReplyReceiver : BroadcastReceiver() {
    override fun onReceive(context: Context, intent: Intent) {
        val conversationId = intent.getStringExtra(CONVERSATION) ?: return
        val text = RemoteInput.getResultsFromIntent(intent)?.getCharSequence(Notifications.REPLY)?.toString()?.trim().orEmpty()
        if (text.isEmpty()) {
            Notifications.replied(context, conversationId, "")
            return
        }
        Notifications.replying(context, conversationId, text)
        val work = OneTimeWorkRequestBuilder<ReplyWorker>()
            .setInputData(
                workDataOf(
                    CONVERSATION to conversationId,
                    MESSAGE to intent.getStringExtra(MESSAGE),
                    NAME to intent.getStringExtra(NAME),
                    TEXT to text,
                    REPLY_ID to UUID.randomUUID().toString(),
                ),
            )
            .setConstraints(Constraints.Builder().setRequiredNetworkType(NetworkType.CONNECTED).build())
            .setBackoffCriteria(BackoffPolicy.EXPONENTIAL, 10, TimeUnit.SECONDS)
            .setExpedited(OutOfQuotaPolicy.RUN_AS_NON_EXPEDITED_WORK_REQUEST)
            .build()
        WorkManager.getInstance(context).enqueue(work)
    }

    companion object {
        const val CONVERSATION = "conversation"
        const val MESSAGE = "message"
        const val NAME = "name"
        const val TEXT = "text"
        const val REPLY_ID = "replyId"
    }
}

class ReplyWorker(context: Context, params: WorkerParameters) : CoroutineWorker(context, params) {
    override suspend fun doWork(): Result {
        val conversationId = inputData.getString(ReplyReceiver.CONVERSATION)!!
        val text = inputData.getString(ReplyReceiver.TEXT)!!
        val answered = inputData.getString(ReplyReceiver.MESSAGE).orEmpty()
        val sent = try {
            Hub.reply(conversationId, inputData.getString(ReplyReceiver.REPLY_ID)!!, text)
        } catch (error: HubException) {
            // Signed out, too long, or the conversation is gone: trying again would not help
            if (error.status in 400..499 && error.status != 429) return failed(conversationId, text)
            false
        } catch (_: IOException) {
            false
        }
        if (!sent) return if (runAttemptCount < LAST_TRY) Result.retry() else failed(conversationId, text)
        Notifications.replied(applicationContext, conversationId, answered)
        // The answer is out. If this fails, the message only stays marked as unread.
        runCatching { Hub.markRead(conversationId, answered) }
        return Result.success()
    }

    private fun failed(conversationId: String, text: String): Result {
        Notifications.notReplied(applicationContext, conversationId, inputData.getString(ReplyReceiver.NAME).orEmpty(), text)
        return Result.failure()
    }

    override suspend fun getForegroundInfo() = ForegroundInfo(2, Notifications.sending(applicationContext))

    private companion object {
        // Six tries, over about five minutes
        const val LAST_TRY = 5
    }
}
