package com.glyphengine.livewallpaper

import android.annotation.SuppressLint
import android.app.Presentation
import android.content.Context
import android.graphics.Color
import android.hardware.Sensor
import android.hardware.SensorEvent
import android.hardware.SensorEventListener
import android.hardware.SensorManager
import android.hardware.display.DisplayManager
import android.hardware.display.VirtualDisplay
import android.os.Bundle
import android.os.Handler
import android.os.Looper
import android.service.wallpaper.WallpaperService
import android.view.MotionEvent
import android.view.SurfaceHolder
import android.view.View
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient

class LiveWallpaperService : WallpaperService() {

    override fun onCreateEngine(): Engine = GlyphWebWallpaperEngine()

    inner class GlyphWebWallpaperEngine : Engine(), SensorEventListener {

        private val mainHandler = Handler(Looper.getMainLooper())
        private var virtualDisplay: VirtualDisplay? = null
        private var presentation: WallpaperPresentation? = null
        private var webView: WebView? = null
        private var surfaceWidth = 1080
        private var surfaceHeight = 2400
        private var sensorManager: SensorManager? = null
        private var accelSensor: Sensor? = null
        private var lastAppliedVersion = 0L
        private var lastAppliedBgVersion = 0L
        private var lastGyroEmitMs = 0L
        private var smoothGx = 0.5f
        private var smoothGy = 0.5f
        private var homeOffsetX = 0.5f
        private var lastTapMs = 0L
        private var tapStreak = 0
        private var lastCornerTapMs = 0L

        override fun onCreate(surfaceHolder: SurfaceHolder?) {
            super.onCreate(surfaceHolder)
            setTouchEventsEnabled(true)
            setOffsetNotificationsEnabled(true)
            sensorManager = getSystemService(Context.SENSOR_SERVICE) as? SensorManager
            accelSensor = sensorManager?.getDefaultSensor(Sensor.TYPE_ACCELEROMETER)
        }

        override fun onSurfaceChanged(
            holder: SurfaceHolder,
            format: Int,
            width: Int,
            height: Int
        ) {
            super.onSurfaceChanged(holder, format, width, height)
            surfaceWidth = width.coerceAtLeast(1)
            surfaceHeight = height.coerceAtLeast(1)
            teardownDisplay()
            setupDisplay(holder, surfaceWidth, surfaceHeight)
        }

        private fun setupDisplay(holder: SurfaceHolder, width: Int, height: Int) {
            val dm = getSystemService(Context.DISPLAY_SERVICE) as DisplayManager
            val dpi = resources.displayMetrics.densityDpi
            virtualDisplay = dm.createVirtualDisplay(
                "GlyphWallpaperVD",
                width,
                height,
                dpi,
                holder.surface,
                0
            )
            val display = virtualDisplay?.display ?: return
            lastAppliedVersion = 0L
            lastAppliedBgVersion = 0L
            presentation = WallpaperPresentation(this@LiveWallpaperService, display).also {
                it.show()
                webView = it.webView
                syncSettingsIfUpdated()
            }
        }

        override fun onVisibilityChanged(visible: Boolean) {
            super.onVisibilityChanged(visible)
            if (visible) {
                webView?.onResume()
                webView?.resumeTimers()
                syncSettingsIfUpdated()
                accelSensor?.let {
                    sensorManager?.registerListener(this, it, SensorManager.SENSOR_DELAY_GAME)
                }
            } else {
                sensorManager?.unregisterListener(this)
                webView?.onPause()
            }
        }

        private fun syncSettingsIfUpdated() {
            val prefs = getSharedPreferences(MainActivity.PREFS_NAME, Context.MODE_PRIVATE)
            val version = prefs.getLong(MainActivity.KEY_SETTINGS_VERSION, 0L)
            if (version > lastAppliedVersion) {
                lastAppliedVersion = version
                val raw = prefs.getString(MainActivity.KEY_SETTINGS_JSON, null)
                if (raw != null) {
                    val escaped = raw
                        .replace("\\", "\\\\")
                        .replace("'", "\\'")
                        .replace("\n", "")
                    mainHandler.post {
                        webView?.evaluateJavascript(
                            "if (typeof window.__GE_APPLY_SETTINGS_JSON === 'function') window.__GE_APPLY_SETTINGS_JSON('$escaped', false);",
                            null
                        )
                    }
                }
            }
            val bgVersion = prefs.getLong(MainActivity.KEY_BG_VERSION, 0L)
            if (bgVersion > lastAppliedBgVersion) {
                lastAppliedBgVersion = bgVersion
                mainHandler.post {
                    webView?.evaluateJavascript(
                        "if (typeof window.__GE_LOAD_SAVED_ANDROID_IMAGE === 'function') window.__GE_LOAD_SAVED_ANDROID_IMAGE();",
                        null
                    )
                }
            }
        }

        override fun onTouchEvent(event: MotionEvent) {
            super.onTouchEvent(event)
            val nx = (event.x / surfaceWidth.toFloat()).coerceIn(0f, 1f)
            val ny = (event.y / surfaceHeight.toFloat()).coerceIn(0f, 1f)
            val action = when (event.actionMasked) {
                MotionEvent.ACTION_DOWN -> {
                    val now = System.currentTimeMillis()
                    // Double-tap top-right corner opens Gear Settings right from the home screen
                    if (nx > 0.78f && ny < 0.16f) {
                        if (now - lastCornerTapMs in 80L..480L) {
                            lastCornerTapMs = 0L
                            openSettingsActivity()
                        } else {
                            lastCornerTapMs = now
                        }
                    } else {
                        lastCornerTapMs = 0L
                    }
                    // Triple-tap anywhere on the home screen also opens Gear Settings
                    if (now - lastTapMs <= 550L) {
                        tapStreak += 1
                    } else {
                        tapStreak = 1
                    }
                    lastTapMs = now
                    if (tapStreak >= 3) {
                        tapStreak = 0
                        openSettingsActivity()
                    }
                    "down"
                }
                MotionEvent.ACTION_MOVE -> "move"
                MotionEvent.ACTION_UP -> "up"
                MotionEvent.ACTION_CANCEL -> "cancel"
                else -> return
            }
            mainHandler.post {
                webView?.evaluateJavascript(
                    "if (window.__GE_ANDROID_TOUCH) window.__GE_ANDROID_TOUCH($nx, $ny, '$action');",
                    null
                )
            }
        }

        private fun openSettingsActivity() {
            try {
                val launch = android.content.Intent(this@LiveWallpaperService, MainActivity::class.java).apply {
                    addFlags(
                        android.content.Intent.FLAG_ACTIVITY_NEW_TASK or
                            android.content.Intent.FLAG_ACTIVITY_SINGLE_TOP or
                            android.content.Intent.FLAG_ACTIVITY_CLEAR_TOP
                    )
                    putExtra(MainActivity.EXTRA_OPEN_GEAR, true)
                }
                startActivity(launch)
            } catch (_: Exception) {
            }
        }

        override fun onOffsetsChanged(
            xOffset: Float,
            yOffset: Float,
            xOffsetStep: Float,
            yOffsetStep: Float,
            xPixelOffset: Int,
            yPixelOffset: Int
        ) {
            super.onOffsetsChanged(
                xOffset,
                yOffset,
                xOffsetStep,
                yOffsetStep,
                xPixelOffset,
                yPixelOffset
            )
            homeOffsetX = xOffset.coerceIn(0f, 1f)
            emitParallax(homeOffsetX, smoothGy)
        }

        override fun onSensorChanged(event: SensorEvent?) {
            if (event == null || event.sensor.type != Sensor.TYPE_ACCELEROMETER) return
            val now = System.currentTimeMillis()
            if (now - lastGyroEmitMs < 40L) return
            lastGyroEmitMs = now
            // Normalize gentle device tilt into 0..1 parallax range
            val targetX = (0.5f - (event.values[0] / 14f) * 0.4f + (homeOffsetX - 0.5f) * 0.45f)
                .coerceIn(0.05f, 0.95f)
            val targetY = (0.5f + ((event.values[1] - 4.5f) / 14f) * 0.4f)
                .coerceIn(0.05f, 0.95f)
            smoothGx += (targetX - smoothGx) * 0.22f
            smoothGy += (targetY - smoothGy) * 0.22f
            emitParallax(smoothGx, smoothGy)
        }

        override fun onAccuracyChanged(sensor: Sensor?, accuracy: Int) = Unit

        private fun emitParallax(nx: Float, ny: Float) {
            mainHandler.post {
                webView?.evaluateJavascript(
                    "if (window.__GE_ANDROID_GYRO) window.__GE_ANDROID_GYRO($nx, $ny);",
                    null
                )
            }
        }

        private fun teardownDisplay() {
            sensorManager?.unregisterListener(this)
            presentation?.dismiss()
            presentation = null
            webView?.destroy()
            webView = null
            virtualDisplay?.release()
            virtualDisplay = null
        }

        override fun onSurfaceDestroyed(holder: SurfaceHolder) {
            teardownDisplay()
            super.onSurfaceDestroyed(holder)
        }

        override fun onDestroy() {
            teardownDisplay()
            super.onDestroy()
        }
    }

    private class WallpaperPresentation(
        context: Context,
        display: android.view.Display
    ) : Presentation(context, display) {

        lateinit var webView: WebView
            private set

        @SuppressLint("SetJavaScriptEnabled")
        override fun onCreate(savedInstanceState: Bundle?) {
            super.onCreate(savedInstanceState)
            webView = WebView(context).apply {
                setBackgroundColor(Color.parseColor("#0B0D10"))
                isVerticalScrollBarEnabled = false
                isHorizontalScrollBarEnabled = false
                overScrollMode = View.OVER_SCROLL_NEVER
                settings.apply {
                    javaScriptEnabled = true
                    domStorageEnabled = true
                    allowFileAccess = true
                    allowContentAccess = true
                    mediaPlaybackRequiresUserGesture = false
                    loadWithOverviewMode = true
                    useWideViewPort = true
                    cacheMode = WebSettings.LOAD_DEFAULT
                }
                webChromeClient = WebChromeClient()
                webViewClient = object : WebViewClient() {
                    override fun onPageFinished(view: WebView?, url: String?) {
                        super.onPageFinished(view, url)
                        // Always pull latest gear settings & custom photo into the live wallpaper surface
                        view?.evaluateJavascript(
                            "(function(){try{var raw=window.GlyphAndroid&&window.GlyphAndroid.getSavedSettingsJson?window.GlyphAndroid.getSavedSettingsJson():'';if(raw&&window.__GE_APPLY_SETTINGS_JSON){window.__GE_APPLY_SETTINGS_JSON(raw,false);}if(window.__GE_LOAD_SAVED_ANDROID_IMAGE){window.__GE_LOAD_SAVED_ANDROID_IMAGE();}}catch(_){}})();",
                            null
                        )
                    }
                }
                addJavascriptInterface(WallpaperReadBridge(context), "GlyphAndroid")
                loadUrl("file:///android_asset/wallpaper/index.html?wallpaper=1")
            }
            setContentView(webView)
        }
    }

    private class WallpaperReadBridge(private val context: Context) {
        @android.webkit.JavascriptInterface
        fun getCustomImageDataUrl(): String {
            return MainActivity.readCustomImageAsDataUrl(context)
        }

        @android.webkit.JavascriptInterface
        fun getSavedSettingsJson(): String {
            val prefs = context.getSharedPreferences(MainActivity.PREFS_NAME, Context.MODE_PRIVATE)
            return prefs.getString(MainActivity.KEY_SETTINGS_JSON, "") ?: ""
        }
    }
}
