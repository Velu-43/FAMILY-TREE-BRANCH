import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api_client.dart';

class MembersScreen extends ConsumerStatefulWidget {
  const MembersScreen({super.key, required this.familyId});
  final String familyId;

  @override
  ConsumerState<MembersScreen> createState() => _MembersScreenState();
}

class _MembersScreenState extends ConsumerState<MembersScreen> {
  final _searchCtrl = TextEditingController();
  List<dynamic> _members = [];
  String _statusFilter = '';
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  @override
  void dispose() {
    _searchCtrl.dispose();
    super.dispose();
  }

  Future<void> _load() async {
    setState(() {
      _loading = true;
      _error = null;
    });
    try {
      final params = <String, dynamic>{};
      if (_searchCtrl.text.trim().isNotEmpty) params['q'] = _searchCtrl.text.trim();
      if (_statusFilter.isNotEmpty) params['is_living'] = _statusFilter;
      final res = await ref
          .read(apiClientProvider)
          .get('/families/${widget.familyId}/members', queryParameters: params);
      setState(() {
        _members = (res.data['results'] as List?) ?? [];
        _loading = false;
      });
    } catch (_) {
      setState(() {
        _error = 'Could not load family members.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Family Members')),
      body: Column(
        children: [
          Padding(
            padding: const EdgeInsets.fromLTRB(16, 12, 16, 8),
            child: Row(
              children: [
                Expanded(
                  child: TextField(
                    controller: _searchCtrl,
                    decoration: const InputDecoration(
                      hintText: 'Search name (English / Tamil / Hindi)...',
                      prefixIcon: Icon(Icons.search),
                      isDense: true,
                    ),
                    onSubmitted: (_) => _load(),
                  ),
                ),
                const SizedBox(width: 8),
                DropdownButton<String>(
                  value: _statusFilter,
                  items: const [
                    DropdownMenuItem(value: '', child: Text('All')),
                    DropdownMenuItem(value: 'true', child: Text('Living')),
                    DropdownMenuItem(value: 'false', child: Text('Deceased')),
                  ],
                  onChanged: (v) {
                    setState(() => _statusFilter = v ?? '');
                    _load();
                  },
                ),
              ],
            ),
          ),
          Expanded(
            child: _loading
                ? const Center(child: CircularProgressIndicator())
                : _error != null
                    ? Center(child: Text(_error!))
                    : ListView.builder(
                        padding: const EdgeInsets.all(16),
                        itemCount: _members.length,
                        itemBuilder: (_, i) {
                          final m = _members[i] as Map<String, dynamic>;
                          final isMinor = m['is_minor'] == true;
                          final isLiving = m['is_living'] == true;
                          return Card(
                            margin: const EdgeInsets.only(bottom: 10),
                            child: ListTile(
                              title: Text(
                                m['display_name'] as String? ?? 'Member',
                                style: const TextStyle(fontWeight: FontWeight.bold),
                              ),
                              subtitle: Text(
                                '${m['birth_year'] ?? '?'} · ${isMinor ? 'Minor (Protected)' : isLiving ? 'Living' : 'Deceased'}',
                              ),
                              trailing: Chip(
                                label: Text(
                                  m['default_visibility'] as String? ?? 'FAMILY_ONLY',
                                  style: const TextStyle(fontSize: 10),
                                ),
                              ),
                            ),
                          );
                        },
                      ),
          ),
        ],
      ),
    );
  }
}
