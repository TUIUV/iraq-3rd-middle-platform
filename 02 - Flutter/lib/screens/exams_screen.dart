import 'dart:async';
import 'package:flutter/material.dart';
import '../core/api_client.dart';

class ExamsScreen extends StatefulWidget {
  const ExamsScreen({super.key});

  @override
  State<ExamsScreen> createState() => _ExamsScreenState();
}

class _ExamsScreenState extends State<ExamsScreen> {
  String _subjectId = 'islamic_arabic';
  String _examType = 'wzr';
  String _sourceType = 'all';
  int _count = 10;
  int _durationMin = 45;
  bool _loading = false;

  Map<String, dynamic>? _activeExam;
  Map<String, dynamic>? _result;
  final Map<int, String> _answers = {};
  int _currentIdx = 0;
  int _remainingSec = 0;
  Timer? _timer;

  @override
  void dispose() {
    _timer?.cancel();
    super.dispose();
  }

  Future<void> _startExam() async {
    if (ApiClient.instance.currentUser == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('يرجى تسجيل الدخول من تبويب الحساب لحفظ درجاتك')),
      );
      return;
    }
    setState(() => _loading = true);
    try {
      final res = await ApiClient.instance.request('exam_generate', body: {
        'subject_id': _subjectId,
        'exam_type': _examType,
        'source_type': _sourceType,
        'count': _count,
        'duration_min': _durationMin,
      });
      final ex = res['exam'] as Map<String, dynamic>;
      _answers.clear();
      _currentIdx = 0;
      _result = null;
      _activeExam = ex;
      _remainingSec = ((ex['duration_min'] as int?) ?? 45) * 60;
      _timer?.cancel();
      _timer = Timer.periodic(const Duration(seconds: 1), (_) {
        if (!mounted) return;
        if (_remainingSec > 0) {
          setState(() => _remainingSec--);
        } else {
          _timer?.cancel();
          _submitExam();
        }
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  Future<void> _submitExam() async {
    _timer?.cancel();
    final ex = _activeExam!;
    final qs = ex['questions'] as List<dynamic>;
    final totalDur = ((ex['duration_min'] as int?) ?? 45) * 60;
    final answersStrKey = <String, String>{};
    _answers.forEach((k, v) => answersStrKey[k.toString()] = v);

    setState(() => _loading = true);
    try {
      final res = await ApiClient.instance.request('exam_submit', body: {
        'subject_id': ex['subject_id'],
        'exam_type': ex['exam_type'],
        'is_merged': ex['is_merged'],
        'duration_sec': totalDur,
        'time_spent_sec': (totalDur - _remainingSec).clamp(1, totalDur),
        'question_ids': qs.map((q) => q['id']).toList(),
        'answers': answersStrKey,
      });
      setState(() {
        _activeExam = null;
        _result = res['result'] as Map<String, dynamic>;
      });
    } catch (e) {
      if (mounted) {
        ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
      }
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  @override
  Widget build(BuildContext context) {
    if (_activeExam != null) return _buildExamRunner();
    if (_result != null) return _buildResultView();
    return _buildConfigView();
  }

  Widget _buildConfigView() {
    final subjects = ApiClient.instance.subjects;
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        const Text('قسم امتحني — النظام الوزاري العراقي', style: TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
        const SizedBox(height: 4),
        const Text('يدعم الامتحان المدمج (الإسلامية + العربية) أو كل مادة منفردة بنمطي التمهيدي والوزاري.', style: TextStyle(fontSize: 12, color: Colors.grey)),
        const SizedBox(height: 14),
        Card(
          child: Padding(
            padding: const EdgeInsets.all(14),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                const Text('1. اختر المادة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  initialValue: _subjectId,
                  decoration: InputDecoration(border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)), isDense: true),
                  items: [
                    const DropdownMenuItem(value: 'islamic_arabic', child: Text('الإسلامية + العربية (امتحان مدمج 100 درجة)')),
                    ...subjects.map((s) => DropdownMenuItem(value: s['id'].toString(), child: Text(s['name'].toString()))),
                  ],
                  onChanged: (v) => setState(() => _subjectId = v ?? 'islamic_arabic'),
                ),
                const SizedBox(height: 14),
                const Text('2. نوع الامتحان', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                const SizedBox(height: 8),
                SegmentedButton<String>(
                  segments: const [
                    ButtonSegment(value: 'tmh', label: Text('تمهيدي')),
                    ButtonSegment(value: 'wzr', label: Text('وزاري تدريبي')),
                  ],
                  selected: {_examType},
                  onSelectionChanged: (s) => setState(() => _examType = s.first),
                ),
                const SizedBox(height: 14),
                const Text('3. مصدر الأسئلة', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                const SizedBox(height: 8),
                DropdownButtonFormField<String>(
                  initialValue: _sourceType,
                  decoration: InputDecoration(border: OutlineInputBorder(borderRadius: BorderRadius.circular(12)), isDense: true),
                  items: const [
                    DropdownMenuItem(value: 'all', child: Text('الكل (رسمي موثق + تدريبي بالنمط الوزاري)')),
                    DropdownMenuItem(value: 'official', child: Text('الأسئلة الرسمية الموثقة فقط')),
                    DropdownMenuItem(value: 'ai_pattern', child: Text('الأسئلة التدريبية بالنمط الوزاري')),
                  ],
                  onChanged: (v) => setState(() => _sourceType = v ?? 'all'),
                ),
                const SizedBox(height: 14),
                Text('4. عدد الأسئلة: $_count', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                Slider(
                  value: _count.toDouble(),
                  min: 3,
                  max: 25,
                  divisions: 22,
                  label: _count.toString(),
                  onChanged: (v) => setState(() => _count = v.round()),
                ),
                const SizedBox(height: 8),
                SizedBox(
                  width: double.infinity,
                  child: FilledButton.icon(
                    onPressed: _loading ? null : _startExam,
                    icon: _loading ? const SizedBox(width: 16, height: 16, child: CircularProgressIndicator(strokeWidth: 2)) : const Icon(Icons.play_arrow_rounded),
                    label: const Text('بدء الامتحان الآن'),
                  ),
                ),
              ],
            ),
          ),
        ),
      ],
    );
  }

  Widget _buildExamRunner() {
    final qs = _activeExam!['questions'] as List<dynamic>;
    final q = qs[_currentIdx] as Map<String, dynamic>;
    final qId = q['id'] as int;
    final qType = q['q_type']?.toString() ?? 'mcq';
    final opts = (q['options'] as List<dynamic>?) ?? [];
    final m = (_remainingSec ~/ 60).toString().padLeft(2, '0');
    final s = (_remainingSec % 60).toString().padLeft(2, '0');

    return Column(
      children: [
        Container(
          padding: const EdgeInsets.symmetric(horizontal: 16, vertical: 10),
          color: Theme.of(context).colorScheme.surfaceContainerHighest,
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              Text('سؤال ${_currentIdx + 1} من ${qs.length}', style: const TextStyle(fontWeight: FontWeight.bold)),
              Chip(label: Text('$m:$s', style: const TextStyle(fontWeight: FontWeight.bold))),
              FilledButton(onPressed: _loading ? null : _submitExam, child: const Text('تسليم')),
            ],
          ),
        ),
        Expanded(
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              Row(
                children: [
                  Chip(
                    label: Text(q['source_type'] == 'official' ? 'رسمي موثق ${q['year'] ?? ''}' : 'تدريبي بالنمط الوزاري', style: const TextStyle(fontSize: 11)),
                  ),
                  const SizedBox(width: 8),
                  Chip(label: Text('${q['marks']} درجات', style: const TextStyle(fontSize: 11))),
                ],
              ),
              const SizedBox(height: 12),
              Text(q['prompt']?.toString() ?? '', style: const TextStyle(fontSize: 16, fontWeight: FontWeight.w700, height: 1.6)),
              const SizedBox(height: 16),
              if ((qType == 'mcq' || qType == 'tf') && opts.isNotEmpty)
                ...opts.map((o) {
                  final optStr = o.toString();
                  final selected = _answers[qId] == optStr;
                  return Card(
                    margin: const EdgeInsets.only(bottom: 10),
                    color: selected ? Theme.of(context).colorScheme.primaryContainer : null,
                    child: ListTile(
                      title: Text(optStr, style: const TextStyle(fontSize: 14, fontWeight: FontWeight.w600)),
                      trailing: selected ? const Icon(Icons.check_circle, color: Color(0xFF0F766E)) : null,
                      onTap: () => setState(() => _answers[qId] = optStr),
                    ),
                  );
                })
              else
                TextFormField(
                  key: ValueKey(qId),
                  initialValue: _answers[qId] ?? '',
                  maxLines: 5,
                  decoration: InputDecoration(
                    hintText: 'اكتب إجابتك النموذجية هنا...',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                  ),
                  onChanged: (v) => _answers[qId] = v,
                ),
            ],
          ),
        ),
        Padding(
          padding: const EdgeInsets.all(12),
          child: Row(
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              OutlinedButton(
                onPressed: _currentIdx > 0 ? () => setState(() => _currentIdx--) : null,
                child: const Text('السابق'),
              ),
              OutlinedButton(
                onPressed: _currentIdx < qs.length - 1 ? () => setState(() => _currentIdx++) : null,
                child: const Text('التالي'),
              ),
            ],
          ),
        ),
      ],
    );
  }

  Widget _buildResultView() {
    final r = _result!;
    final breakdown = (r['breakdown'] as List<dynamic>?) ?? [];
    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: Padding(
            padding: const EdgeInsets.all(20),
            child: Column(
              children: [
                Text('النتيجة النهائية: ${r['total_score']} / ${r['max_score']} (${r['percentage']}%)',
                    style: const TextStyle(fontSize: 19, fontWeight: FontWeight.w900)),
                if (r['is_merged'] == true) ...[
                  const SizedBox(height: 10),
                  Text('درجة الإسلامية: ${r['islamic_score']} / ${r['islamic_max']}  |  درجة العربية: ${r['arabic_score']} / ${r['arabic_max']}',
                      style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                ],
                const SizedBox(height: 14),
                Row(
                  mainAxisAlignment: MainAxisAlignment.center,
                  children: [
                    FilledButton(onPressed: () { setState(() => _result = null); _startExam(); }, child: const Text('إعادة الامتحان')),
                    const SizedBox(width: 10),
                    OutlinedButton(onPressed: () => setState(() => _result = null), child: const Text('إعدادات جديدة')),
                  ],
                ),
              ],
            ),
          ),
        ),
        const SizedBox(height: 14),
        const Text('مراجعة الإجابات والتفسير:', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
        const SizedBox(height: 8),
        ...breakdown.map((b) => Card(
              margin: const EdgeInsets.only(bottom: 10),
              child: Padding(
                padding: const EdgeInsets.all(14),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      mainAxisAlignment: MainAxisAlignment.spaceBetween,
                      children: [
                        Expanded(child: Text(b['prompt']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13))),
                        Text('${b['earned']}/${b['max']}', style: TextStyle(fontWeight: FontWeight.bold, color: b['is_correct'] == true ? Colors.green : Colors.red)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text('إجابتك: ${b['user_answer'] ?? 'لم تُجب'}', style: const TextStyle(fontSize: 12)),
                    Text('النموذجية: ${b['correct_answer']}', style: const TextStyle(fontSize: 12, color: Colors.green, fontWeight: FontWeight.bold)),
                    if ((b['explanation']?.toString() ?? '').isNotEmpty)
                      Text('💡 ${b['explanation']}', style: const TextStyle(fontSize: 11.5, color: Colors.grey)),
                  ],
                ),
              ),
            )),
      ],
    );
  }
}
