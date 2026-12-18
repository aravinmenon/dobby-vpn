# Build DobbyVPN Android APK 1.1.0 and copy it into the web download folder.
$ErrorActionPreference = "Stop"

$repoRoot = Split-Path -Parent $PSScriptRoot
$mobileDir = Join-Path $repoRoot "apps\mobile"
$apkSrc = Join-Path $mobileDir "build\app\outputs\flutter-apk\app-release.apk"
$apkDestDir = Join-Path $repoRoot "apps\web\public\downloads"
$apkDest = Join-Path $apkDestDir "dobby-vpn-1.1.0.apk"

$env:Path = "C:\Users\Aravindhan.a\flutter\bin;$env:Path"
$env:ANDROID_HOME = Join-Path $env:LOCALAPPDATA "Android\Sdk"
$env:ANDROID_SDK_ROOT = $env:ANDROID_HOME
$env:JAVA_HOME = "C:\Program Files\Java\jdk-21"

Push-Location $mobileDir
try {
  flutter pub get
  flutter build apk --release --dart-define=API_BASE=https://dobby-vpn.onrender.com
} finally {
  Pop-Location
}

New-Item -ItemType Directory -Force -Path $apkDestDir | Out-Null
Copy-Item $apkSrc $apkDest -Force
Write-Host "APK ready: $apkDest"
Get-Item $apkDest | Select-Object FullName, Length, LastWriteTime
