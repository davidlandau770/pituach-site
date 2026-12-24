package com.pituach770.inbox

import android.Manifest
import android.annotation.SuppressLint
import android.app.Activity
import android.content.ActivityNotFoundException
import android.content.Intent
import android.net.Uri
import android.os.Build
import android.os.Bundle
import android.provider.Settings
import android.view.Gravity
import android.view.View
import android.webkit.CookieManager
import android.webkit.JavascriptInterface
import android.webkit.RenderProcessGoneDetail
import android.webkit.WebResourceError
import android.webkit.WebResourceRequest
import android.webkit.WebResourceResponse
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.TextView
import androidx.core.view.ViewCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.updatePadding

/** Shows the inbox page. Everything about notifications is outside of it. */
class MainActivity : Activity() {
    private lateinit var web: WebView
    private lateinit var offline: View
    private var failed = false
    private var asked = false

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        WindowCompat.setDecorFitsSystemWindows(window, false)
        WindowCompat.getInsetsController(window, window.decorView).apply {
            isAppearanceLightStatusBars = false
            isAppearanceLightNavigationBars = false
        }

        web = WebView(this).apply {
            setBackgroundColor(getColor(R.color.page))
            settings.javaScriptEnabled = true
            settings.domStorageEnabled = true
            settings.allowFileAccess = false
            settings.allowContentAccess = false
            // client/src/inbox/hubApp.ts. Only our own page is ever shown here (see shouldOverrideUrlLoading).
            addJavascriptInterface(Bridge(), "HubApp")
            webViewClient = Client()
        }
        offline = offlineView()
        val root = FrameLayout(this).apply {
            setBackgroundColor(getColor(R.color.page))
            addView(web)
            addView(offline)
        }
        // Keeps the page clear of the system's bars, and the reply field above the keyboard
        ViewCompat.setOnApplyWindowInsetsListener(root) { view, insets ->
            val space = insets.getInsets(
                WindowInsetsCompat.Type.systemBars() or WindowInsetsCompat.Type.displayCutout() or WindowInsetsCompat.Type.ime(),
            )
            view.updatePadding(space.left, space.top, space.right, space.bottom)
            WindowInsetsCompat.CONSUMED
        }
        setContentView(root)

        if (Build.VERSION.SDK_INT >= 33) onBackInvokedDispatcher.registerOnBackInvokedCallback(0) { back() }

        if (savedInstanceState == null || web.restoreState(savedInstanceState) == null) open(intent)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        // From the launcher icon there is no conversation, and the page stays as it was
        if (intent.data != null) open(intent)
    }

    private fun open(intent: Intent) {
        val conversationId = intent.data?.takeIf { it.scheme == "hub" }?.schemeSpecificPart
        web.loadUrl(if (Notifications.isUuid(conversationId)) "$INBOX/$conversationId" else INBOX)
    }

    override fun onResume() {
        super.onResume()
        web.onResume()
        // Also after a visit to the phone's settings, where notifications may have been turned on or off
        (application as InboxApp).reportPhone()
    }

    override fun onPause() {
        web.onPause()
        CookieManager.getInstance().flush()
        super.onPause()
    }

    override fun onSaveInstanceState(outState: Bundle) {
        super.onSaveInstanceState(outState)
        web.saveState(outState)
    }

    override fun onDestroy() {
        web.destroy()
        super.onDestroy()
    }

    // Newer versions go through the callback registered in onCreate
    @SuppressLint("GestureBackNavigation")
    @Deprecated("For Android 12 and older")
    override fun onBackPressed() = back()

    private fun back() {
        if (failed) {
            moveTaskToBack(true)
            return
        }
        web.evaluateJavascript(BACK) { handled -> if (handled != "true") moveTaskToBack(true) }
    }

    override fun onRequestPermissionsResult(requestCode: Int, permissions: Array<String>, results: IntArray) {
        super.onRequestPermissionsResult(requestCode, permissions, results)
        (application as InboxApp).reportPhone()
    }

    private inner class Bridge {
        @JavascriptInterface
        fun signedIn() = runOnUiThread {
            CookieManager.getInstance().flush()
            (application as InboxApp).reportPhone()
            // Android itself stops asking after two refusals
            if (Build.VERSION.SDK_INT >= 33 && !asked && !Notifications.allowed(this@MainActivity)) {
                asked = true
                requestPermissions(arrayOf(Manifest.permission.POST_NOTIFICATIONS), 1)
            }
        }

        @JavascriptInterface
        fun openNotificationSettings() = runOnUiThread {
            startActivity(Intent(Settings.ACTION_APP_NOTIFICATION_SETTINGS).putExtra(Settings.EXTRA_APP_PACKAGE, packageName))
        }
    }

    private inner class Client : WebViewClient() {
        override fun shouldOverrideUrlLoading(view: WebView, request: WebResourceRequest): Boolean {
            val url = request.url
            if (isInbox(url)) return false
            if (url.scheme in setOf("https", "http", "mailto", "tel")) {
                try {
                    startActivity(Intent(Intent.ACTION_VIEW, url))
                } catch (_: ActivityNotFoundException) {
                }
            }
            return true
        }

        override fun onPageStarted(view: WebView, url: String, favicon: android.graphics.Bitmap?) {
            failed = false
        }

        override fun onPageFinished(view: WebView, url: String) {
            offline.visibility = if (failed) View.VISIBLE else View.GONE
        }

        override fun onReceivedError(view: WebView, request: WebResourceRequest, error: WebResourceError) {
            if (request.isForMainFrame) showOffline()
        }

        override fun onReceivedHttpError(view: WebView, request: WebResourceRequest, response: WebResourceResponse) {
            if (request.isForMainFrame) showOffline()
        }

        // Android may take the page's process while the app is in the background
        override fun onRenderProcessGone(view: WebView, detail: RenderProcessGoneDetail): Boolean {
            recreate()
            return true
        }
    }

    private fun isInbox(url: Uri): Boolean {
        val site = Uri.parse(BuildConfig.SITE)
        val path = url.path.orEmpty()
        return url.scheme == site.scheme && url.authority == site.authority && (path == "/inbox" || path.startsWith("/inbox/"))
    }

    private fun showOffline() {
        failed = true
        offline.visibility = View.VISIBLE
    }

    private fun offlineView() = LinearLayout(this).apply {
        orientation = LinearLayout.VERTICAL
        gravity = Gravity.CENTER
        setBackgroundColor(getColor(R.color.page))
        isClickable = true
        visibility = View.GONE
        addView(
            TextView(context).apply {
                setText(R.string.offline)
                setTextColor(getColor(R.color.text))
                textSize = 18f
                gravity = Gravity.CENTER
            },
        )
        addView(
            Button(context, null, android.R.attr.borderlessButtonStyle).apply {
                setText(R.string.retry)
                setTextColor(getColor(R.color.accent))
                setOnClickListener { web.reload() }
            },
            LinearLayout.LayoutParams(LinearLayout.LayoutParams.WRAP_CONTENT, LinearLayout.LayoutParams.WRAP_CONTENT),
        )
    }

    private companion object {
        const val INBOX = BuildConfig.SITE + "/inbox"

        // Closes what is open over the page, or goes from a conversation to the list, also when it was opened from a
        // notification: by the page's own link, so nothing is loaded again
        val BACK = """
            (function () {
              var open = document.querySelector('[role=dialog], [role=listbox]');
              if (open) {
                open.dispatchEvent(new KeyboardEvent('keydown', { key: 'Escape', bubbles: true }));
                return true;
              }
              if (location.pathname.indexOf('/inbox/') !== 0) return false;
              var list = document.querySelector('a[href="/inbox"]');
              if (list) list.click(); else location.href = '/inbox';
              return true;
            })()
        """.trimIndent()
    }
}
