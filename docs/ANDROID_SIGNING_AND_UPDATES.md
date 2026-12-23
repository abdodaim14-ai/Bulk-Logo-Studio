# Android release signing

Android releases are now built with a persistent PKCS12 signing key. The private keystore is intentionally **not** stored in this repository.

## One-time repository setup

1. Download the private signing kit shared with the project owner.
2. Install GitHub CLI and authenticate with `gh auth login`.
3. Run `Set-GitHub-Secrets.ps1` from the extracted kit.
4. The script creates these repository Actions secrets:
   - `ANDROID_KEYSTORE_BASE64`
   - `ANDROID_KEYSTORE_PASSWORD`
   - `ANDROID_KEY_ALIAS`
   - `ANDROID_KEY_PASSWORD`
5. Run the **Build Android APK and Windows EXE** workflow from Actions.

The workflow decodes the keystore only on the temporary GitHub runner, signs the release APK, verifies its signature, and removes the runner at job completion. Never commit the keystore or its password.

## Migration from previous APKs

Earlier APKs were debug-signed. Android does not allow an app signed with a different key to update an installed copy. The first permanent-key release therefore requires a one-time uninstall of the previous debug build, followed by installation of the signed release. Back up any data that matters first.

Every release after that uses the same `applicationId`, signing key, and an increasing `versionCode`, so Android can install it as an in-place update.

## Update behavior

- Android checks the latest GitHub Release when the app opens. If a newer signed APK exists, it offers a download link. Android still requires the user to confirm installation; silent APK installation is not available to an ordinary app.
- Windows checks GitHub Releases on startup and every four hours. It downloads updates in the background and applies them when the app exits.
- Windows releases must include `latest.yml`, the installer, and the blockmap assets. The workflow verifies these before publishing the release.
