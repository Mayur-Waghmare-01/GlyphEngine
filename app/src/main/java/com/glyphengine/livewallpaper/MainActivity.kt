package com.glyphengine.livewallpaper

import android.annotation.SuppressLint
import android.app.Activity
import android.app.WallpaperManager
import android.content.ComponentName
import android.content.Context
import android.content.Intent
import android.graphics.Bitmap
import android.graphics.BitmapFactory
import android.graphics.Color
import android.graphics.Matrix
import android.media.ExifInterface
import android.net.Uri
import android.os.Bundle
import android.util.Base64
import android.view.Gravity
import android.view.View
import android.view.WindowManager
import android.webkit.JavascriptInterface
import android.webkit.ValueCallback
import android.webkit.WebChromeClient
import android.webkit.WebSettings
import android.webkit.WebView
import android.webkit.WebViewClient
import android.widget.Button
import android.widget.FrameLayout
import android.widget.LinearLayout
import android.widget.Toast
import androidx.activity.result.contract.ActivityResultContracts
import androidx.appcompat.app.AppCompatActivity
import androidx.core.view.WindowCompat
import androidx.core.view.WindowInsetsCompat
import androidx.core.view.WindowInsetsControllerCompat
import java.io.ByteArrayOutputStream
import java.io.File
import java.io.FileOutputStream
import java.util.concurrent.Executors
import kotlin.math.max

class MainActivity : AppCompatActivity() {

    private lateinit var webView: WebView
    private lateinit var actionBar: LinearLayout
    private var uiVisible = true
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
        actionBar = LinearLayout(this).apply {
            orientation = LinearLayout.HORIZONTAL
            gravity = Gravity.CENTER
            setPadding((10 * dp).toInt(), (10 * dp).toInt(), (10 * dp).toInt(), (10 * dp).toInt())
            setBackgroundColor(Color.parseColor("#CC0B0D10"))
        }

        val pickBtn = Button(this).apply {
            text = getString(R.string.btn_pick_photo)
            isAllCaps = false
            setTextColor(Color.parseColor("#7DD3FC"))
            setBackgroundColor(Color.parseColor("#182534"))
            setPadding((12 * dp).toInt(), (10 * dp).toInt(), (12 * dp).toInt(), (10 * dp).toInt())
            setOnClickListener { openNativeImagePicker() }
        }

        val setBtn = Button(this).apply {
            text = getString(R.string.btn_set_wallpaper)
            isAllCaps = false
            setTextColor(Color.parseColor("#0B0D10"))
            setBackgroundColor(Color.parseColor("#F0A548"))
            setPadding((14 * dp).toInt(), (10 * dp).toInt(), (14 * dp).toInt(), (10 * dp).toInt())
            setOnClickListener { openLiveWallpaperPicker() }
        }

        val toggleBtn = Button(this).apply {
            text = getString(R.string.btn_toggle_ui)
            isAllCaps = false
            setTextColor(Color.parseColor("#E6EDF3"))
            setBackgroundColor(Color.parseColor("#232A35"))
            setPadding((12 * dp).toInt(), (10 * dp).toInt(), (12 * dp).toInt(), (10 * dp).toInt())
            setOnClickListener {
                uiVisible = !uiVisible
                actionBar.alpha = if (uiVisible) 1f else 0.25f
                text = getString(if (uiVisible) R.string.btn_toggle_ui else R.string.btn_show_ui)
                if (!uiVisible) hideSystemBars()
            }
        }

        actionBar.addView(
            pickBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            ).apply {
                marginEnd = (6 * dp).toInt()
            }
        )
        actionBar.addView(
            setBtn,
            LinearLayout.LayoutParams(0, LinearLayout.LayoutParams.WRAP_CONTENT, 1f).apply {
                marginEnd = (6 * dp).toInt()
            }
        )
        actionBar.addView(
            toggleBtn,
            LinearLayout.LayoutParams(
                LinearLayout.LayoutParams.WRAP_CONTENT,
                LinearLayout.LayoutParams.WRAP_CONTENT
            )
        )

        root.addView(
            actionBar,
            FrameLayout.LayoutParams(
                FrameLayout.LayoutParams.MATCH_PARENT,
                FrameLayout.LayoutParams.WRAP_CONTENT,
                Gravity.BOTTOM
            ).apply {
                setMargins((12 * dp).toInt(), 0, (12 * dp).toInt(), (26 * dp).toInt())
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
        try {
            val intent = Intent(WallpaperManager.ACTION_CHANGE_LIVE_WALLPAPER).apply {
                putExtra(
                    WallpaperManager.EXTRA_LIVE_WALLPAPER_COMPONENT,
                    ComponentName(this@MainActivity, LiveWallpaperService::class.java)
                )
            }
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
