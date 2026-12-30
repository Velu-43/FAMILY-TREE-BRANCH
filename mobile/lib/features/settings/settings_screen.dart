import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/api_client.dart';

class SettingsScreen extends ConsumerStatefulWidget {
  const SettingsScreen({super.key});

  @override
  ConsumerState<SettingsScreen> createState() => _SettingsScreenState();
}

class _SettingsScreenState extends ConsumerState<SettingsScreen> {
  String _email = '';
  String _locale = 'en';

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await ref.read(apiClientProvider).get('/me');
      setState(() {
        _email = res.data['email'] as String? ?? '';
        _locale = res.data['preferred_locale'] as String? ?? 'en';
      });
    } catch (_) {
      // Handled by interceptor if session expired
    }
  }

  Future<void> _saveLocale(String next) async {
    setState(() => _locale = next);
    await ref.read(apiClientProvider).patch('/me', data: {'preferred_locale': next});
    if (mounted) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('Language preference saved.')),
      );
    }
  }

  Future<void> _logout() async {
    try {
      final refresh = await ref.read(tokenStoreProvider).readRefreshToken();
      await ref.read(apiClientProvider).post('/auth/logout', data: {'refresh': refresh});
    } catch (_) {
      // Clear local session regardless
    }
    await ref.read(tokenStoreProvider).clear();
    if (mounted) context.go('/login');
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Account & Privacy')),
      body: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: ListTile(
              leading: const Icon(Icons.person_outline),
              title: const Text('Signed In As'),
              subtitle: Text(_email.isEmpty ? 'Loading...' : _email),
            ),
          ),
          const SizedBox(height: 12),
          Card(
            child: Padding(
              padding: const EdgeInsets.all(16),
              child: DropdownButtonFormField<String>(
                initialValue: _locale,
                decoration: const InputDecoration(labelText: 'Preferred Language'),
                items: const [
                  DropdownMenuItem(value: 'en', child: Text('English')),
                  DropdownMenuItem(value: 'ta', child: Text('தமிழ் (Tamil)')),
                  DropdownMenuItem(value: 'hi', child: Text('हिन्दी (Hindi)')),
                  DropdownMenuItem(value: 'te', child: Text('తెలుగు (Telugu)')),
                  DropdownMenuItem(value: 'ml', child: Text('മലയാളം (Malayalam)')),
                  DropdownMenuItem(value: 'kn', child: Text('ಕನ್ನಡ (Kannada)')),
                ],
                onChanged: (v) {
                  if (v != null) _saveLocale(v);
                },
              ),
            ),
          ),
          const SizedBox(height: 12),
          const Card(
            child: Padding(
              padding: EdgeInsets.all(16),
              child: Text(
                'Privacy Guarantee: Living relatives and minors stay private by default. '
                'Do not upload Aadhaar, PAN, Passport, or bank documents.',
                style: TextStyle(fontSize: 12, color: Colors.black54),
              ),
            ),
          ),
          const SizedBox(height: 20),
          OutlinedButton.icon(
            onPressed: _logout,
            icon: const Icon(Icons.logout_rounded),
            label: const Text('Sign Out'),
          ),
        ],
      ),
    );
  }
}
