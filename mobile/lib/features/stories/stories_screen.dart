import 'package:flutter/material.dart';
import 'package:flutter_riverpod/flutter_riverpod.dart';
import '../../core/api_client.dart';

class StoriesScreen extends ConsumerStatefulWidget {
  const StoriesScreen({super.key, required this.familyId});
  final String familyId;

  @override
  ConsumerState<StoriesScreen> createState() => _StoriesScreenState();
}

class _StoriesScreenState extends ConsumerState<StoriesScreen> {
  List<dynamic> _stories = [];
  bool _loading = true;
  String? _error;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    try {
      final res = await ref
          .read(apiClientProvider)
          .get('/families/${widget.familyId}/stories');
      final data = res.data;
      setState(() {
        _stories = data is List ? data : (data['results'] as List? ?? []);
        _loading = false;
      });
    } catch (_) {
      setState(() {
        _error = 'Could not load family stories.';
        _loading = false;
      });
    }
  }

  @override
  Widget build(BuildContext context) {
    return Scaffold(
      appBar: AppBar(title: const Text('Family Stories')),
      body: _loading
          ? const Center(child: CircularProgressIndicator())
          : _error != null
              ? Center(child: Text(_error!))
              : _stories.isEmpty
                  ? const Center(child: Text('No family stories yet.'))
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _stories.length,
                      itemBuilder: (_, i) {
                        final s = _stories[i] as Map<String, dynamic>;
                        return Card(
                          margin: const EdgeInsets.only(bottom: 12),
                          child: Padding(
                            padding: const EdgeInsets.all(16),
                            child: Column(
                              crossAxisAlignment: CrossAxisAlignment.start,
                              children: [
                                Text(
                                  s['title'] as String? ?? 'Story',
                                  style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 16),
                                ),
                                const SizedBox(height: 4),
                                Text(
                                  'By ${s['author_name'] ?? 'Unknown'}',
                                  style: const TextStyle(fontSize: 12, color: Colors.black54),
                                ),
                                const SizedBox(height: 10),
                                Text(s['body_markdown'] as String? ?? ''),
                              ],
                            ),
                          ),
                        );
                      },
                    ),
    );
  }
}
