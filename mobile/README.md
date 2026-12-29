# FAMILY TREE BRANCH — Flutter Android App

**Status:** Scaffold ready (`v0.5.0`) — **not yet compiled/analyzed locally** because Flutter is not installed on this Windows machine yet.

## Stack
- Flutter + Riverpod + `go_router` + `dio`
- `flutter_secure_storage` (Android Keystore-backed EncryptedSharedPreferences for rotating refresh tokens)
- `InteractiveViewer` generation-layered tree screen hitting the exact same bounded `/api/v1/families/{id}/tree` endpoint as web

## Install Flutter & Run on Windows
1. Install Flutter SDK: https://docs.flutter.dev/get-started/install/windows
2. Verify setup:
   ```powershell
   flutter doctor
   ```
3. Fetch packages & run (with Django running on port `8000`):
   ```powershell
   cd mobile
   flutter pub get
   flutter analyze
   flutter run
   ```
*(Android Emulator reaches your laptop's `localhost:8000` at `http://10.0.2.2:8000/api/v1`, already configured as the default in `lib/core/api_client.dart`.)*
