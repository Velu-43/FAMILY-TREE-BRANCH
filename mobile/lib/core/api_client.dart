import 'package:dio/dio.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:flutter_secure_storage/flutter_secure_storage.dart';

/// For Android Emulator, localhost on the host Windows laptop is 10.0.2.2.
const String defaultApiBaseUrl = String.fromEnvironment(
  'API_BASE_URL',
  defaultValue: 'http://10.0.2.2:8000/api/v1',
);

final secureStorageProvider = Provider<FlutterSecureStorage>(
  (_) => const FlutterSecureStorage(
    aOptions: AndroidOptions(encryptedSharedPreferences: true),
  ),
);

class TokenStore {
  TokenStore(this._storage);
  final FlutterSecureStorage _storage;
  String? _accessToken;

  String? get accessToken => _accessToken;

  Future<void> saveTokens({required String access, required String refresh}) async {
    _accessToken = access;
    await _storage.write(key: 'ftb_refresh', value: refresh);
  }

  Future<String?> readRefreshToken() => _storage.read(key: 'ftb_refresh');

  Future<void> clear() async {
    _accessToken = null;
    await _storage.delete(key: 'ftb_refresh');
  }
}

final tokenStoreProvider = Provider<TokenStore>(
  (ref) => TokenStore(ref.watch(secureStorageProvider)),
);

final apiClientProvider = Provider<Dio>((ref) {
  final store = ref.watch(tokenStoreProvider);
  final dio = Dio(
    BaseOptions(
      baseUrl: defaultApiBaseUrl,
      connectTimeout: const Duration(seconds: 15),
      receiveTimeout: const Duration(seconds: 15),
      headers: {'Content-Type': 'application/json'},
    ),
  );

  dio.interceptors.add(
    InterceptorsWrapper(
      onRequest: (options, handler) {
        final token = store.accessToken;
        if (token != null) {
          options.headers['Authorization'] = 'Bearer $token';
        }
        handler.next(options);
      },
      onError: (err, handler) async {
        if (err.response?.statusCode == 401 &&
            !err.requestOptions.path.contains('/auth/refresh')) {
          final refresh = await store.readRefreshToken();
          if (refresh != null) {
            try {
              final r = await Dio(BaseOptions(baseUrl: defaultApiBaseUrl)).post(
                '/auth/refresh',
                data: {'refresh': refresh},
              );
              final newAccess = r.data['access'] as String;
              final newRefresh = r.data['refresh'] as String;
              await store.saveTokens(access: newAccess, refresh: newRefresh);
              err.requestOptions.headers['Authorization'] = 'Bearer $newAccess';
              final retry = await dio.fetch(err.requestOptions);
              return handler.resolve(retry);
            } catch (_) {
              await store.clear();
            }
          }
        }
        handler.next(err);
      },
    ),
  );
  return dio;
});
