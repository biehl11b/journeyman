# TradeStart phone apps

GitHub Actions ("Build phone apps") builds the iPhone and Android apps from `src/app.html` on every push that changes `native/`.

- `src/app.html` is made from the app source with `python3 src/build.py --native` (in the repo root `src/`), then copied here.
- Android: a test APK is published as the `android-test` release; the signed Google Play bundle (`.aab`) is attached to the run once the signing secrets are set.
- iPhone: built with Xcode 26 and uploaded to TestFlight once the App Store Connect secrets are set.
- Build logs are saved to the `ci-android`, `ci-ios` and `ci-android-emu` branches.

Secrets (repo Settings → Secrets and variables → Actions): `ANDROID_KEYSTORE_B64`, `ANDROID_KEYSTORE_PASSWORD`, `ANDROID_KEY_ALIAS`, `APPLE_TEAM_ID`, `ASC_KEY_ID`, `ASC_ISSUER_ID`, `ASC_KEY_P8`.
