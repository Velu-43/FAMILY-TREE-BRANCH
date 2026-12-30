# FAMILY TREE BRANCH — Flutter Android App

**Status:** Complete feature scaffold (`v1.4.0`) — **not yet compiled/analyzed locally** because Flutter SDK is not installed on this Windows machine yet.  
*(Good news: Android SDK **was** detected at `%LOCALAPPDATA%\Android\Sdk`.)*

## Included Screens (Wired to `/api/v1/`)
- **Auth:** `login_screen.dart`, `register_screen.dart` (6 Indian/global languages + DPDP consent)
- **Dashboard:** `dashboard_screen.dart` (families list with Tree / Members / Stories quick navigation)
- **Interactive Tree:** `tree_screen.dart` (`InteractiveViewer` generation-layered tree)
- **Members:** `members_screen.dart` (multi-script search + Living/Deceased filter)
- **Stories:** `stories_screen.dart` (family history viewer)
- **Notifications:** `notifications_screen.dart` (inbox + mark all read)
- **Settings:** `settings_screen.dart` (language preference sync + privacy notice + sign out)
- **Widget Test:** `test/smoke_test.dart`

## Install Flutter & Build APK on Windows
1. Official install using Git (Flutter is not published on `winget`):
   ```powershell
   git clone https://github.com/flutter/flutter.git -b stable C:\src\flutter
   [Environment]::SetEnvironmentVariable('Path', [Environment]::GetEnvironmentVariable('Path','User') + ';C:\src\flutter\bin', 'User')
   ```
   *(Or download the ZIP from https://docs.flutter.dev/get-started/install/windows)*
2. Open a new PowerShell window and run the one-click builder:
   ```powershell
   .\scripts\setup-flutter.ps1
   ```
*(Android Emulator reaches your laptop's `localhost:8000` at `http://10.0.2.2:8000/api/v1`, already configured as the default in `lib/core/api_client.dart`.)*
