package com.glyphengine.livewallpaper

import android.annotation.SuppressLint
import android.app.Activity
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.content.res.ColorStateList
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.graphics.Typeface
import android.graphics.drawable.GradientDrawable
import android.graphics.drawable.RippleDrawable
import android.media.ExifInterface
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.util.TypedValue
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.FrameLayout
import android.widget.ImageView
import android.widget.LinearLayout
import android.widget.TextView
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.content.ContextCompat
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors
import kotlin.math.max

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var actionBar: LinearLayout
    private lateinit var showDockFab: FrameLayout
    private var uiVisible = true
    private var openGearOnLoad = false
    private var filePathCallback: ValueCallback<Array<Uri>>? = null
    private val ioExecutor = Executors.newSingleThreadExecutor()

    private val nativeImagePickerLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        if (result.resultCode == Activity.RESULT_OK) {
            val uri = result.data?.data
            if (uri != null) {
                persistAndApplyPickedImage(uri)
            }
        }
    }

    private val webFileChooserLauncher = registerForActivityResult(
        ActivityResultContracts.StartActivityForResult()
    ) { result ->
        val cb = filePathCallback
        filePathCallback = null
        if (cb == null) return@registerForActivityResult
        if (result.resultCode != Activity.RESULT_OK) {
            cb.onReceiveValue(null)
            return@registerForActivityResult
        }
        val data = result.data
        val uris = WebChromeClient.FileChooserParams.parseResult(result.resultCode, data)
            ?: data?.data?.let { arrayOf(it) }
        if (!uris.isNullOrEmpty()) {
            persistAndApplyPickedImage(uris[0])
        }
        cb.onReceiveValue(uris)
    }

    @SuppressLint("SetJavaScriptEnabled")
    override fun onCreate(savedInstanceState: Bundle?) {
        super.onCreate(savedInstanceState)
        openGearOnLoad = intent?.getBooleanExtra(EXTRA_OPEN_GEAR, false) == true

        WindowCompat.setDecorFitsSystemWindows(window, false)
        window.statusBarColor = Color.TRANSPARENT
        window.navigationBarColor = Color.TRANSPARENT
        window.addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON)

        val root = FrameLayout(this).apply {
            setBackgroundColor(Color.parseColor("#0B0D10"))
        }

        webView = WebView(this).apply {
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
            webChromeClient = object : WebChromeClient() {
                override fun onShowFileChooser(
                    webView: WebView?,
                    filePathCallback: ValueCallback<Array<Uri>>?,
                    fileChooserParams: FileChooserParams?
                ): Boolean {
                    this@MainActivity.filePathCallback?.onReceiveValue(null)
                    this@MainActivity.filePathCallback = filePathCallback
                    return try {
                        val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                            addCategory(Intent.CATEGORY_OPENABLE)
                            type = "image/*"
                        }
                        webFileChooserLauncher.launch(intent)
                        true
                    } catch (_: Exception) {
                        this@MainActivity.filePathCallback = null
                        openNativeImagePicker()
                        false
                    }
                }
            }
            webViewClient = object : WebViewClient() {
                override fun onPageFinished(view: WebView?, url: String?) {
                    super.onPageFinished(view, url)
                    restoreSavedSettingsIntoWebView()
                    view?.evaluateJavascript(
                        "if (typeof window.__GE_LOAD_SAVED_ANDROID_IMAGE === 'function') window.__GE_LOAD_SAVED_ANDROID_IMAGE();",
                        null
                    )
                    if (openGearOnLoad) {
                        openGearOnLoad = false
                        view?.postDelayed({
                            view.evaluateJavascript(
                                "if (typeof window.__GE_TOGGLE_GEAR_PANEL === 'function') window.__GE_TOGGLE_GEAR_PANEL(true);",
                                null
                            )
                        }, 180L)
                    }
                }
            }
            addJavascriptInterface(WallpaperJsBridge(this@MainActivity), "GlyphAndroid")
            loadUrl("file:///android_asset/wallpaper/index.html")
        }

        root.addView(
            webView,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.MATCH_PARENT
            )
        )

        val dp = resources.displayMetrics.density
        fun d(v: Float): Int = (v * dp).toInt()

        fun makePillRipple(
            fillColors: IntArray,
            strokeColor: Int,
            strokeWidthDp: Float,
            radiusDp: Float,
            rippleColor: Int
        ): RippleDrawable {
            val shape = if (fillColors.size > 1) {
                GradientDrawable(GradientDrawable.Orientation.LEFT_RIGHT, fillColors)
            } else {
                GradientDrawable().apply { setColor(fillColors[0]) }
            }
            shape.cornerRadius = radiusDp * dp
            if (strokeWidthDp > 0f) {
                shape.setStroke(d(strokeWidthDp), strokeColor)
            }
            return RippleDrawable(ColorStateList.valueOf(rippleColor), shape, shape)
        }

        fun makeIconAction(
            iconRes: Int,
            iconTint: Int,
            label: String?,
            textColor: Int,
            bg: RippleDrawable,
            onClick: () -> Unit
        ): LinearLayout {
            return LinearLayout(this).apply {
                orientation = LinearLayout.HORIZONTAL
                gravity = Gravity.CENTER
                background = bg
                isClickable = true
                isFocusable = true
                minimumHeight = d(46f)
                setPadding(
                    d(if (label != null) 14f else 13f),
                    d(10f),
                    d(if (label != null) 16f else 13f),
                    d(10f)
                )
                setOnClickListener { onClick() }

                val iv = ImageView(this@MainActivity).apply {
                    setImageDrawable(ContextCompat.getDrawable(this@MainActivity, iconRes))
                    imageTintList = ColorStateList.valueOf(iconTint)
                }
                addView(iv, LinearLayout.LayoutParams(d(19f), d(19f)))

                if (label != null) {
                    val tv = TextView(this@MainActivity).apply {
                        text = label
                        setTextColor(textColor)
                        setTextSize(TypedValue.COMPLEX_UNIT_SP, 13.5f)
                        typeface = Typeface.create("sans-serif-medium", Typeface.BOLD)
                        maxLines = 1
                    }
                    addView(
                        tv,
                        LinearLayout.LayoutParams(
                            LinearLayout.LayoutParams.WRAP_CONTENT,
                            LinearLayout.LayoutParams.WRAP_CONTENT
                        ).apply {
                            marginStart = d(7f)
                        }
                    )
                }
            }
        }

        val dockBg = GradientDrawable().apply {
            setColor(Color.parseColor("#E20B0E14"))
            cornerRadius = 28f * dp
            setStroke(d(1f), Color.parseColor("#33FFFFFF"))
        }

        actionBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER_VERTICAL
            background = dockBg
            elevation = 12f * dp
            setPadding(d(7f), d(7f), d(7f), d(7f))
        }

        val pickBtn = makeIconAction(
            iconRes = R.drawable.ic_photo,
            iconTint = Color.parseColor("#7DD3FC"),
            label = null,
            textColor = Color.parseColor("#E6EDF3"),
            bg = makePillRipple(
                intArrayOf(Color.parseColor("#162636")),
                Color.parseColor("#337DD3FC"),
                1f,
                22f,
                Color.parseColor("#337DD3FC")
            )
        ) { openNativeImagePicker() }

        val gearBtn = makeIconAction(
            iconRes = R.drawable.ic_settings,
            iconTint = Color.parseColor("#E6EDF3"),
            label = null,
            textColor = Color.parseColor("#E6EDF3"),
            bg = makePillRipple(
                intArrayOf(Color.parseColor("#1D2430")),
                Color.parseColor("#2AFFFFFF"),
                1f,
                22f,
                Color.parseColor("#33FFFFFF")
            )
        ) {
            webView.evaluateJavascript(
                "if (typeof window.__GE_TOGGLE_GEAR_PANEL === 'function') window.__GE_TOGGLE_GEAR_PANEL();",
                null
            )
        }

        val setBtn = makeIconAction(
            iconRes = R.drawable.ic_wallpaper,
            iconTint = Color.parseColor("#0B0D10"),
            label = getString(R.string.btn_set_wallpaper),
            textColor = Color.parseColor("#0B0D10"),
            bg = makePillRipple(
                intArrayOf(Color.parseColor("#F7B955"), Color.parseColor("#D98A2B")),
                Color.parseColor("#66FFE0A3"),
                1f,
                22f,
                Color.parseColor("#44FFFFFF")
            )
        ) { openLiveWallpaperPicker() }.apply {
            elevation = 4f * dp
        }

        val hideBtn = makeIconAction(
            iconRes = R.drawable.ic_eye_off,
            iconTint = Color.parseColor("#9AA6B5"),
            label = null,
            textColor = Color.parseColor("#E6EDF3"),
            bg = makePillRipple(
                intArrayOf(Color.parseColor("#19202B")),
                Color.parseColor("#22FFFFFF"),
                1f,
                22f,
                Color.parseColor("#33FFFFFF")
            )
        ) {
            uiVisible = false
            actionBar.animate().alpha(0f).translationY(20f * dp).setDuration(180L).withEndAction {
                actionBar.visibility = View.GONE
            }.start()
            showDockFab.visibility = View.VISIBLE
            showDockFab.alpha = 0f
            showDockFab.animate().alpha(0.86f).setDuration(180L).start()
            hideSystemBars()
        }

        actionBar.addView(
            pickBtn,
            LinearLayout.LayoutParams(d(46f), d(46f)).apply { marginEnd = d(6f) }
        )
        actionBar.addView(
            gearBtn,
            LinearLayout.LayoutParams(d(46f), d(46f)).apply { marginEnd = d(6f) }
        )
        actionBar.addView(
            setBtn,
            LinearLayout.LayoutParams(0, d(46f), 1f).apply { marginEnd = d(6f) }
        )
        actionBar.addView(
            hideBtn,
            LinearLayout.LayoutParams(d(46f), d(46f))
        )

        showDockFab = FrameLayout(this).apply {
            visibility = View.GONE
            background = makePillRipple(
                intArrayOf(Color.parseColor("#BB0B0E14")),
                Color.parseColor("#44FFFFFF"),
                1f,
                24f,
                Color.parseColor("#33F0A548")
            )
            elevation = 8f * dp
            isClickable = true
            isFocusable = true
            setOnClickListener {
                uiVisible = true
                showDockFab.visibility = View.GONE
                actionBar.visibility = View.VISIBLE
                actionBar.alpha = 0f
                actionBar.translationY = 16f * dp
                actionBar.animate().alpha(1f).translationY(0f).setDuration(180L).start()
            }
            val eye = ImageView(this@MainActivity).apply {
                setImageDrawable(ContextCompat.getDrawable(this@MainActivity, R.drawable.ic_eye))
                imageTintList = ColorStateList.valueOf(Color.parseColor("#F0A548"))
            }
            addView(eye, FrameLayout.LayoutParams(d(20f), d(20f), Gravity.CENTER))
        }

        root.addView(
            actionBar,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM
            ).apply {
                setMargins(d(16f), 0, d(16f), d(28f))
            }
        )
        root.addView(
            showDockFab,
            FrameLayout.LayoutParams(d(46f), d(46f), Gravity.BOTTOM or Gravity.CENTER_HORIZONTAL).apply {
                bottomMargin = d(28f)
            }
        )

        setContentView(root)
        hideSystemBars()
    }

    fun openNativeImagePicker() {
        runOnUiThread {
            try {
                val intent = Intent(Intent.ACTION_OPEN_DOCUMENT).apply {
                    addCategory(Intent.CATEGORY_OPENABLE)
                    type = "image/*"
                }
                nativeImagePickerLauncher.launch(intent)
            } catch (_: Exception) {
                try {
                    val fallback = Intent(Intent.ACTION_GET_CONTENT).apply {
                        addCategory(Intent.CATEGORY_OPENABLE)
                        type = "image/*"
                    }
                    nativeImagePickerLauncher.launch(Intent.createChooser(fallback, "Select Wallpaper Image"))
                } catch (_: Exception) {
                    Toast.makeText(
                        this,
                        "No gallery or file picker app found.",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }
    }

    private fun persistAndApplyPickedImage(uri: Uri) {
        ioExecutor.execute {
            try {
                val bitmap = decodeAndNormalizeBitmap(uri, 1920) ?: return@execute
                val outFile = File(filesDir, CUSTOM_BG_FILE)
                FileOutputStream(outFile).use { fos ->
                    bitmap.compress(Bitmap.CompressFormat.JPEG, 88, fos)
                }
                val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
                prefs.edit()
                    .putLong(KEY_BG_VERSION, System.currentTimeMillis())
                    .apply()
                bitmap.recycle()

                runOnUiThread {
                    webView.evaluateJavascript(
                        "if (typeof window.__GE_LOAD_SAVED_ANDROID_IMAGE === 'function') window.__GE_LOAD_SAVED_ANDROID_IMAGE();",
                        null
                    )
                    Toast.makeText(this, "Wallpaper photo updated!", Toast.LENGTH_SHORT).show()
                }
            } catch (_: Exception) {
                runOnUiThread {
                    Toast.makeText(
                        this,
                        "Could not load that image. Try another JPG or PNG.",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }
    }

    private fun decodeAndNormalizeBitmap(uri: Uri, maxDim: Int): Bitmap? {
        val bounds = BitmapFactory.Options().apply { inJustDecodeBounds = true }
        contentResolver.openInputStream(uri)?.use { BitmapFactory.decodeStream(it, null, bounds) }
        if (bounds.outWidth <= 0 || bounds.outHeight <= 0) return null

        var sampleSize = 1
        while (max(bounds.outWidth, bounds.outHeight) / sampleSize > maxDim * 2) {
            sampleSize *= 2
        }

        val decodeOpts = BitmapFactory.Options().apply { inSampleSize = sampleSize }
        val decoded = contentResolver.openInputStream(uri)?.use {
            BitmapFactory.decodeStream(it, null, decodeOpts)
        } ?: return null

        val rotationDeg = try {
            contentResolver.openInputStream(uri)?.use { input ->
                val exif = ExifInterface(input)
                when (exif.getAttributeInt(ExifInterface.TAG_ORIENTATION, ExifInterface.ORIENTATION_NORMAL)) {
                    ExifInterface.ORIENTATION_ROTATE_90 -> 90f
                    ExifInterface.ORIENTATION_ROTATE_180 -> 180f
                    ExifInterface.ORIENTATION_ROTATE_270 -> 270f
                    else -> 0f
                }
            } ?: 0f
        } catch (_: Exception) {
            0f
        }

        val maxSide = max(decoded.width, decoded.height)
        val scale = if (maxSide > maxDim) maxDim.toFloat() / maxSide.toFloat() else 1f
        if (rotationDeg == 0f && scale >= 0.99f) return decoded

        val matrix = Matrix().apply {
            if (scale < 0.99f) postScale(scale, scale)
            if (rotationDeg != 0f) postRotate(rotationDeg)
        }
        val transformed = Bitmap.createBitmap(decoded, 0, 0, decoded.width, decoded.height, matrix, true)
        if (transformed != decoded) decoded.recycle()
        return transformed
    }

    private fun hideSystemBars() {
        val controller = WindowInsetsControllerCompat(window, window.decorView)
        controller.systemBarsBehavior =
            WindowInsetsControllerCompat.BEHAVIOR_SHOW_TRANSIENT_BARS_BY_SWIPE
        controller.hide(WindowInsetsCompat.Type.systemBars())
    }

    private fun openLiveWallpaperPicker() {
        // Flush any recent gear-panel settings straight into SharedPreferences before opening picker
        webView.evaluateJavascript(
            "if (typeof window.__GE_SAVE_SETTINGS_HOOK === 'function') window.__GE_SAVE_SETTINGS_HOOK();",
            null
        )
        webView.postDelayed({
            try {
                val intent = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).apply {
                    putExtra(
                        WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                        ComponentName(this@MainActivity, LiveWallpaperService::class.java)
                    )
                }
                Toast.makeText(
                    this,
                    "Tip: After setting, triple-tap anywhere or double-tap top-right for Gear Settings.",
                    Toast.LENGTH_LONG
                ).show()
                startActivity(intent)
            } catch (_: Exception) {
                try {
                    startActivity(Intent(WallpaperManager.ACTION_LIVE_WALLPAPER_CHOOSER))
                } catch (_: Exception) {
                    Toast.makeText(
                        this,
                        "Live Wallpaper picker is unavailable on this device.",
                        Toast.LENGTH_LONG
                    ).show()
                }
            }
        }, 80L)
    }

    override fun onNewIntent(intent: Intent) {
        super.onNewIntent(intent)
        setIntent(intent)
        if (intent.getBooleanExtra(EXTRA_OPEN_GEAR, false)) {
            webView.postDelayed({
                webView.evaluateJavascript(
                    "if (typeof window.__GE_TOGGLE_GEAR_PANEL === 'function') window.__GE_TOGGLE_GEAR_PANEL(true);",
                    null
                )
            }, 150L)
        }
    }

    private fun restoreSavedSettingsIntoWebView() {
        val prefs = getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
        val raw = prefs.getString(KEY_SETTINGS_JSON, null) ?: return
        val escaped = raw
            .replace("\\", "\\\\")
            .replace("'", "\\'")
            .replace("\n", "")
        webView.evaluateJavascript(
            "if (typeof window.__GE_APPLY_SETTINGS_JSON === 'function') { window.__GE_APPLY_SETTINGS_JSON('$escaped', true); }",
            null
        )
    }

    override fun onResume() {
        super.onResume()
        webView.onResume()
    }

    override fun onPause() {
        webView.onPause()
        super.onPause()
    }

    override fun onDestroy() {
        filePathCallback?.onReceiveValue(null)
        filePathCallback = null
        ioExecutor.shutdown()
        webView.destroy()
        super.onDestroy()
    }

    class WallpaperJsBridge(private val activity: MainActivity) {
        @JavascriptInterface
        fun onSettingsChanged(json: String) {
            val prefs = activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit()
                .putString(KEY_SETTINGS_JSON, json)
                .putLong(KEY_SETTINGS_VERSION, System.currentTimeMillis())
                .apply()
        }

        @JavascriptInterface
        fun pickImage() {
            activity.openNativeImagePicker()
        }

        @JavascriptInterface
        fun clearCustomImage() {
            val f = File(activity.filesDir, CUSTOM_BG_FILE)
            if (f.exists()) f.delete()
            val prefs = activity.getSharedPreferences(PREFS_NAME, Context.MODE_PRIVATE)
            prefs.edit().putLong(KEY_BG_VERSION, System.currentTimeMillis()).apply()
        }

        @JavascriptInterface
        fun getCustomImageDataUrl(): String {
            return readCustomImageAsDataUrl(activity)
        }
    }

    companion object {
        const val PREFS_NAME = "glyphengine_prefs"
        const val KEY_SETTINGS_JSON = "settings_json"
        const val KEY_SETTINGS_VERSION = "settings_version"
        const val KEY_BG_VERSION = "bg_version"
        const val CUSTOM_BG_FILE = "custom_wallpaper.jpg"
        const val EXTRA_OPEN_GEAR = "open_gear"

        fun readCustomImageAsDataUrl(context: Context): String {
            val file = File(context.filesDir, CUSTOM_BG_FILE)
            if (!file.exists() || file.length() <= 0L) return ""
            return try {
                val bytes = file.readBytes()
                "data:image/jpeg;base64," + Base64.encodeToString(bytes, Base64.NO_WRAP)
            } catch (_: Exception) {
                ""
            }
        }
    }
}
