# Chessora for Android

A small app (a Trusted Web Activity) that opens https://chessora.net full screen in the phone's browser. It has no copy of the
site inside: a push to main changes what the app shows, without a new APK. Visitors download it from `website/chessora.apk`.

- `/.well-known/assetlinks.json` on chessora.net names the app's signing key. Without it the app shows an address bar.
- **The signing key is not in this repository.** Keep `chessora.jks` and `key.properties` safe and private: an update signed
  with another key does not install over the app people already have.

Build it again only to change the icon, the name or the address. Raise `versionCode` in `app/build.gradle` first. Needs
JDK 21, Gradle 8.14 and the Android SDK (platform 35):

```bash
CHESSORA_KEY=/path/to/key.properties gradle -p android :app:assembleRelease
```

```bash
cp android/app/build/outputs/apk/release/app-release.apk website/chessora.apk
```
