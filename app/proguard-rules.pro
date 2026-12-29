# Keep JS bridge methods for WebView communication
-keepclassmembers class com.glyphengine.livewallpaper.MainActivity$WallpaperJsBridge {
    @android.webkit.JavascriptInterface <methods>;
}
-keepclassmembers class com.glyphengine.livewallpaper.LiveWallpaperService$WallpaperReadBridge {
    @android.webkit.JavascriptInterface <methods>;
}
