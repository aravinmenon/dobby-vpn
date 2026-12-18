# DobbyVPN Mobile (Flutter)

Android-first Flutter client for Dobby VPN.

## Version

`1.1.0+110` — published APK name: `dobby-vpn-1.1.0.apk`

## Prerequisites

- Flutter SDK (>= 3.24)
- Android SDK + JDK 17+
- `flutter doctor` should show Android toolchain ready

## Create platform folders (first time)

```bash
cd apps/mobile
flutter create --org com.dobbypay --project-name dobby_vpn_mobile --platforms=android .
```

## Build release APK 1.1.0

```bash
cd apps/mobile
flutter pub get
flutter build apk --release
```

Copy the artifact into the web download folder:

```bash
# PowerShell
Copy-Item build\app\outputs\flutter-apk\app-release.apk ..\web\public\downloads\dobby-vpn-1.1.0.apk -Force
```

Web download URL after deploy:

`https://dobby-vpn.onrender.com/downloads/dobby-vpn-1.1.0.apk`

## API base URL

- Debug / emulator: `http://10.0.2.2:4000`
- Release APK: `https://dobby-vpn.onrender.com`

Override at build time:

```bash
flutter build apk --release --dart-define=API_BASE=https://dobby-vpn.onrender.com
```
