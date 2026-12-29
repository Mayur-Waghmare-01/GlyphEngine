# GlyphEngine Image Live — Android Live Wallpaper APK Project

This project packages your live interactive **GlyphEngine** wallpaper (`image`) as a real native **Android Live Wallpaper app** with:

- **Full home-screen & lock-screen live wallpaper support** via `WallpaperService`
- **Touch interaction forwarding** — tap anywhere on your home screen for shockwaves, katana slashes, lightning, ripples, and particle bursts
- **Gyroscope & home-screen swipe 3D parallax** — tilts smoothly as you move your phone or swipe pages
- **In-app preview & settings gear** — customize every effect inside the app and tap **Set Live Wallpaper**
- **Auto battery pause** — automatically pauses WebView rendering and sensors when your screen turns off or another app covers your home screen

---

## Option 1: Build APK in the Cloud (No Android Studio Needed!)

1. Extract this ZIP into a folder.
2. Create a new repository on [GitHub](https://github.com/new) and upload all files from the extracted folder (including the hidden `.github/workflows/build-apk.yml` file).
3. Open the **Actions** tab in your GitHub repository -> click **Build Android APK** -> **Run workflow**.
4. Wait ~2 minutes, then download the artifact **`.zip`** from GitHub Actions.
5. **Important:** Extract/unzip the artifact `.zip` first so you have **`app-debug.apk`** in your phone's **Downloads** folder. Open it with your phone's built-in **Files / Package Installer** (do *not* open it with SAI / Split APKs Installer).
6. Open **GlyphEngine Image Live**, tap **Pick Photo** (or the gear icon -> **Choose…**) to pick any picture from your gallery, and tap **Set Wallpaper**.
7. **Access Gear Settings after setting wallpaper:** Open the app icon (tap the bottom gear icon or top-right gear), tap **Settings** in Android's Wallpaper Picker, **double-tap the top-right corner**, or **triple-tap anywhere** on your home screen — changes sync straight back to the live wallpaper!

---

## Option 2: Build APK Locally with Android Studio

1. Open **Android Studio** -> **Open** -> select the extracted folder.
2. Let Gradle sync finish (JDK 17 + Android SDK 34).
3. Click **Build -> Build Bundle(s) / APK(s) -> Build APK(s)**.
4. Copy `app/build/outputs/apk/debug/app-debug.apk` to your phone, install it, and tap **Set Live Wallpaper**!

---

## Updating Your Wallpaper Later

Export a new HTML or APK project from GlyphEngine and replace:
- `app/src/main/assets/wallpaper/index.html`
- `app/src/main/assets/wallpaper/js/settings-panel.js`

Then rebuild the APK!
