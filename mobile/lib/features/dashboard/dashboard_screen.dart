import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import 'package:go_router/go_router.dart';
import '../../core/api_client.dart';
import '../../core/theme.dart';

class DashboardScreen extends ConsumerStatefulWidget {
  const DashboardScreen({super.key});

  @override
  ConsumerState<DashboardScreen> createState() => _DashboardScreenState();
}

class _DashboardScreenState extends ConsumerState<DashboardScreen> {
  List<dynamic> _families = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await ref.read(apiClientProvider).get('/families');
      final data = res.data;
      setState(() {
        _families = data is List ? data : (data['results'] as List? ?? []);
        _loading = false;
      });
    } catch (_) {
      setState(() {
        _error = 'Failed to load families.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(
        title: const Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            Text(
              'ROOTS & RELICS',
              style: TextStyle(
                fontWeight: FontWeight.w700,
                fontSize: 16,
                letterSpacing: 1.4,
              ),
            ),
            Text(
              'Our Family Heritage Lives On',
              style: TextStyle(fontSize: 11, color: AppTheme.heritageGold),
            ),
          ],
        ),
        actions: [
          IconButton(
            tooltip: 'Notifications',
            icon: const Icon(Icons.notifications_outlined),
            onPressed: () => context.push('/notifications'),
          ),
          IconButton(
            tooltip: 'Settings',
            icon: const Icon(Icons.settings_outlined),
            onPressed: () => context.push('/settings'),
          ),
        ],
      ),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : RefreshIndicator(
                  onRefresh: _load,
                  child: ListView.builder(
                    padding: const EdgeInsets.all(16),
                    itemCount: _families.length,
                    itemBuilder: (_, i) {
                      final fam = _families[i] as Map<String, dynamic>;
                      final fid = fam['id'] as String;
                      return Card(
                        margin: const EdgeInsets.only(bottom: 14),
                        child: Padding(
                          padding: const EdgeInsets.all(16),
                          child: Column(
                            crossAxisAlignment: CrossAxisAlignment.start,
                            children: [
                              Text(
                                fam['name'] as String? ?? 'Family',
                                style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                              ),
                              const SizedBox(height: 4),
                              Text(
                                '${fam['member_count'] ?? 0} member(s) · ${fam['origin_region'] ?? ''}',
                                style: const TextStyle(fontSize: 12, color: Colors.black54),
                              ),
                              const SizedBox(height: 12),
                              Wrap(
                                spacing: 8,
                                runSpacing: 8,
                                children: [
                                  FilledButton.icon(
                                    onPressed: () => context.push('/families/$fid/tree'),
                                    icon: const Icon(Icons.account_tree_outlined, size: 16),
                                    label: const Text('Tree'),
                                  ),
                                  OutlinedButton.icon(
                                    onPressed: () => context.push('/families/$fid/members'),
                                    icon: const Icon(Icons.people_outline, size: 16),
                                    label: const Text('Members'),
                                  ),
                                  OutlinedButton.icon(
                                    onPressed: () => context.push('/families/$fid/stories'),
                                    icon: const Icon(Icons.menu_book_outlined, size: 16),
                                    label: const Text('Stories'),
                                  ),
                                ],
                              ),
                            ],
                          ),
                        ),
                      );
                    },
                  ),
                ),
    );
  }
}
