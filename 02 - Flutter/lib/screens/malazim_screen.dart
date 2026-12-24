import 'package:flutter/material.dart';
import 'package:url_launcher/url_launcher.dart';
import '../core/api_client.dart';

class MalazimScreen extends StatefulWidget {
  const MalazimScreen({super.key});

  @override
  State<MalazimScreen> createState() => _MalazimScreenState();
}

class _MalazimScreenState extends State<MalazimScreen> {
  int _tab = 0; // 0 = الملازم, 1 = الملخصات
  String _subj = '';
  String _query = '';
  List<dynamic> _items = [];
  bool _loading = true;

  @override
  void initState() {
    super.initState();
    _load();
  }

  Future<void> _load() async {
    setState(() => _loading = true);
    try {
      final action = _tab == 0 ? 'malazim_list' : 'summaries_list';
      final res = await ApiClient.instance.request(
        action,
        query: '&subject_id=${Uri.encodeComponent(_subj)}&q=${Uri.encodeComponent(_query)}',
      );
      setState(() {
        _items = (_tab == 0 ? res['malazim'] : res['summaries']) as List<dynamic>;
      });
    } catch (_) {}
    if (mounted) setState(() => _loading = false);
  }

  @override
  Widget build(BuildContext context) {
    final subjects = ApiClient.instance.subjects;
    return Column(
      children: [
        Padding(
          padding: const EdgeInsets.fromLTRB(16, 12, 16, 6),
          child: SegmentedButton<int>(
            segments: const [
              ButtonSegment(value: 0, label: Text('الملازم')),
              ButtonSegment(value: 1, label: Text('الملخصات')),
            ],
            selected: {_tab},
            onSelectionChanged: (s) {
              setState(() => _tab = s.first);
              _load();
            },
          ),
        ),
        Padding(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 6),
          child: Row(
            children: [
              Expanded(
                child: DropdownButtonFormField<String>(
                  initialValue: _subj,
                  decoration: InputDecoration(border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)), isDense: true),
                  items: [
                    const DropdownMenuItem(value: '', child: Text('كل المواد')),
                    ...subjects.map((s) => DropdownMenuItem(value: s['id'].toString(), child: Text(s['name'].toString()))),
                  ],
                  onChanged: (v) {
                    setState(() => _subj = v ?? '');
                    _load();
                  },
                ),
              ),
              const SizedBox(width: 8),
              Expanded(
                child: TextField(
                  decoration: InputDecoration(hintText: 'بحث...', border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)), isDense: true),
                  onChanged: (v) {
                    _query = v;
                    _load();
                  },
                ),
              ),
            ],
          ),
        ),
        Expanded(
          child: _loading
              ? const Center(child: CircularProgressIndicator())
              : _items.isEmpty
                  ? const Center(child: Text('لا توجد ملفات مضافة حالياً ضمن هذا التصنيف.'))
                  : ListView.builder(
                      padding: const EdgeInsets.all(16),
                      itemCount: _items.length,
                      itemBuilder: (context, i) {
                        final item = _items[i];
                        return Card(
                          margin: const EdgeInsets.only(bottom: 10),
                          child: ListTile(
                            title: Text(item['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                            subtitle: Text('${item['subject_name'] ?? ''} ${_tab == 0 ? (item['teacher_name'] ?? '') : 'فصل ${item['chapter']}'}',
                                style: const TextStyle(fontSize: 12)),
                            trailing: FilledButton(
                              onPressed: () async {
                                final url = item['file_url']?.toString() ?? '';
                                if (url.isNotEmpty) {
                                  await launchUrl(Uri.parse(url), mode: LaunchMode.externalApplication);
                                }
                              },
                              child: const Text('فتح PDF'),
                            ),
                          ),
                        );
                      },
                    ),
        ),
      ],
    );
  }
}
