import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api_client.dart';
import '../../core/theme.dart';

class TreeScreen extends ConsumerStatefulWidget {
  const TreeScreen({super.key, required this.familyId});
  final String familyId;

  @override
  ConsumerState<TreeScreen> createState() => _TreeScreenState();
}

class _TreeScreenState extends ConsumerState<TreeScreen> {
  List<dynamic> _nodes = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load({String? rootId}) async {
    setState(() => _loading = true);
    try {
      final query = rootId != null ? '?root=$rootId&up=3&down=3' : '?up=3&down=3';
      final res = await ref
          .read(apiClientProvider)
          .get('/families/${widget.familyId}/tree$query');
      setState(() {
        _nodes = (res.data['nodes'] as List?) ?? [];
        _loading = false;
      });
    } catch (_) {
      setState(() {
        _error = 'Could not load family tree viewport.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    // Group nodes by generation offset
    final Map<int, List<Map<String, dynamic>>> byGen = {};
    for (final raw in _nodes) {
      final node = raw as Map<String, dynamic>;
      final gen = (node['generation'] as int?) ?? 0;
      byGen.putIfAbsent(gen, () => []).add(node);
    }
    final gens = byGen.keys.toList()..sort();

    return Scaffold(
      appBar: AppBar(title: const Text('Interactive Family Tree')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : InteractiveViewer(
                  boundaryMargin: const EdgeInsets.all(200),
                  minScale: 0.4,
                  maxScale: 2.2,
                  constrained: false,
                  child: Padding(
                    padding: const EdgeInsets.all(32),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.center,
                      children: [
                        for (final g in gens) ...[
                          Text(
                            'Generation ${g > 0 ? '+$g' : g}',
                            style: const TextStyle(fontSize: 12, color: Colors.black54),
                          ),
                          const SizedBox(height: 8),
                          Wrap(
                            spacing: 12,
                            runSpacing: 12,
                            alignment: WrapAlignment.center,
                            children: [
                              for (final m in byGen[g]!)
                                InkWell(
                                  borderRadius: BorderRadius.circular(14),
                                  onTap: () => _load(rootId: m['id'] as String),
                                  child: Container(
                                    width: 170,
                                    padding: const EdgeInsets.all(12),
                                    decoration: BoxDecoration(
                                      color: Colors.white,
                                      borderRadius: BorderRadius.circular(14),
                                      border: Border.all(
                                        color: (m['is_living'] == true)
                                            ? AppTheme.brandPrimary
                                            : Colors.black26,
                                      ),
                                    ),
                                    child: Column(
                                      crossAxisAlignment: CrossAxisAlignment.start,
                                      children: [
                                        Text(
                                          m['display_name'] as String? ?? 'Member',
                                          maxLines: 1,
                                          overflow: TextOverflow.ellipsis,
                                          style: const TextStyle(fontWeight: FontWeight.bold),
                                        ),
                                        const SizedBox(height: 4),
                                        Text(
                                          '${m['birth_year'] ?? '?'} · ${(m['is_minor'] == true) ? 'Minor' : (m['is_living'] == true) ? 'Living' : 'Deceased'}',
                                          style: const TextStyle(fontSize: 11, color: Colors.black54),
                                        ),
                                        Text(
                                          m['default_visibility'] as String? ?? 'FAMILY_ONLY',
                                          style: const TextStyle(fontSize: 10, color: AppTheme.brandPrimary),
                                        ),
                                      ],
                                    ),
                                  ),
                                ),
                            ],
                          ),
                          const SizedBox(height: 28),
                        ],
                      ],
                    ),
                  ),
                ),
    );
  }
}
