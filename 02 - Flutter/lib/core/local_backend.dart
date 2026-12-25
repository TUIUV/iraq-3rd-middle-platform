import 'dart:convert';
import 'dart:math';
import 'package:flutter/services.dart' show rootBundle;
import 'package:shared_preferences/shared_preferences.dart';

/// محرك خادم محلي متكامل يعمل داخل التطبيق بدون الحاجة لموقع أو استضافة خارجية
class LocalBackend {
  static final LocalBackend instance = LocalBackend._();
  LocalBackend._();

  bool _initialized = false;
  Map<String, dynamic> _seed = {};
  List<Map<String, dynamic>> _users = [];
  List<Map<String, dynamic>> _attempts = [];
  List<Map<String, dynamic>> _chat = [];
  List<Map<String, dynamic>> _malazim = [];
  List<Map<String, dynamic>> _summaries = [];
  List<Map<String, dynamic>> _announcements = [];
  Map<String, dynamic> _settings = {};

  Future<void> ensureInit() async {
    if (_initialized) return;
    final raw = await rootBundle.loadString('assets/seed_bundle.json');
    _seed = jsonDecode(raw) as Map<String, dynamic>;
    final p = await SharedPreferences.getInstance();

    final usersJson = p.getString('local_users');
    if (usersJson != null) {
      _users = List<Map<String, dynamic>>.from(jsonDecode(usersJson));
    } else {
      _users = [
        {
          'id': 1,
          'username': 'owner',
          'email': 'owner@iraq3edu.local',
          'password': 'Owner@2027!',
          'full_name': 'إدارة المنصة (المالك)',
          'role': 'owner',
        },
        {
          'id': 2,
          'username': 'student',
          'email': 'student@iraq3edu.local',
          'password': '123456',
          'full_name': 'طالب الثالث المتوسط',
          'role': 'student',
        }
      ];
      await p.setString('local_users', jsonEncode(_users));
    }

    _attempts = List<Map<String, dynamic>>.from(jsonDecode(p.getString('local_attempts') ?? '[]'));
    _malazim = List<Map<String, dynamic>>.from(jsonDecode(p.getString('local_malazim') ?? '[]'));
    _summaries = List<Map<String, dynamic>>.from(jsonDecode(p.getString('local_summaries') ?? '[]'));

    final savedSettings = p.getString('local_settings');
    _settings = savedSettings != null
        ? Map<String, dynamic>.from(jsonDecode(savedSettings))
        : Map<String, dynamic>.from(_seed['settings'] as Map);

    final savedAnn = p.getString('local_announcements');
    _announcements = savedAnn != null
        ? List<Map<String, dynamic>>.from(jsonDecode(savedAnn))
        : List<Map<String, dynamic>>.from(_seed['announcements'] as List);

    final savedChat = p.getString('local_chat');
    if (savedChat != null) {
      _chat = List<Map<String, dynamic>>.from(jsonDecode(savedChat));
    } else {
      _chat = [
        {
          'id': 1,
          'user_id': null,
          'is_bot': 1,
          'is_pinned': 1,
          'user_name': 'بوت المنصة الذكي',
          'content': 'أهلاً بك في الدردشة الذكية لطلبة الثالث المتوسط الخارجي 🇮🇶\nالتطبيق يعمل الآن بشكل مستقل تماماً! اكتب /اوامر لتجربة أوامر البوت.',
          'created_at': DateTime.now().toIso8601String(),
        }
      ];
      await p.setString('local_chat', jsonEncode(_chat));
    }

    _initialized = true;
  }

  Future<void> _saveList(String key, List<Map<String, dynamic>> list) async {
    final p = await SharedPreferences.getInstance();
    await p.setString(key, jsonEncode(list));
  }

  String _normAr(String s) {
    return s
        .trim()
        .replaceAll(RegExp(r'[\u064B-\u065F\u0670]'), '')
        .replaceAll(RegExp(r'[أإآ]'), 'ا')
        .replaceAll('ة', 'ه')
        .replaceAll('ى', 'ي')
        .toLowerCase();
  }

  Future<Map<String, dynamic>> handle(
    String action, {
    String token = '',
    String query = '',
    Map<String, dynamic>? body,
  }) async {
    await ensureInit();
    Map<String, dynamic>? me;
    if (token.startsWith('local_u_')) {
      final uid = int.tryParse(token.replaceFirst('local_u_', ''));
      me = _users.where((u) => u['id'] == uid).firstOrNull;
    }

    if (action == 'bootstrap') {
      return {
        'ok': true,
        'user': me != null ? _safeUser(me) : null,
        'settings': _settings,
        'subjects': _seed['subjects'],
        'announcements': _announcements,
        'tips': _seed['tips'],
        'latest_malazim': _malazim,
        'question_stats': {'total': (_seed['questions'] as List).length},
        'unread_notifications': 0,
      };
    }

    if (action == 'auth_login') {
      final login = (body?['login'] ?? '').toString().trim();
      final pass = (body?['password'] ?? '').toString();
      final u = _users.where((x) => (x['username'] == login || x['email'] == login) && x['password'] == pass).firstOrNull;
      if (u == null) throw Exception('بيانات الدخول غير صحيحة');
      return {'ok': true, 'token': 'local_u_${u['id']}', 'user': _safeUser(u)};
    }

    if (action == 'auth_register') {
      final uname = (body?['username'] ?? '').toString().trim();
      final email = (body?['email'] ?? '').toString().trim();
      final fname = (body?['full_name'] ?? '').toString().trim();
      final pass = (body?['password'] ?? '').toString();
      if (uname.length < 3 || fname.length < 2 || pass.length < 6) {
        throw Exception('يرجى التحقق من صحة البيانات (كلمة المرور 6 أحرف+)');
      }
      if (_users.any((x) => x['username'] == uname || x['email'] == email)) {
        throw Exception('اسم المستخدم أو البريد مسجل مسبقاً');
      }
      final newId = (_users.map((e) => e['id'] as int).fold(0, max)) + 1;
      final u = {
        'id': newId,
        'username': uname,
        'email': email,
        'password': pass,
        'full_name': fname,
        'role': 'student',
      };
      _users.add(u);
      await _saveList('local_users', _users);
      return {'ok': true, 'token': 'local_u_$newId', 'user': _safeUser(u)};
    }

    if (action == 'auth_forgot') {
      return {'ok': true, 'message': 'رمز الاستعادة جاهز', 'demo_hint_code': 'TMX2027'};
    }

    if (action == 'profile_password') {
      if (me == null) throw Exception('يرجى تسجيل الدخول');
      if (me['password'] != body?['old_password']) throw Exception('كلمة المرور الحالية غير صحيحة');
      me['password'] = body?['new_password'].toString();
      await _saveList('local_users', _users);
      return {'ok': true, 'message': 'تم تغيير كلمة المرور بنجاح'};
    }

    if (action == 'exam_generate') {
      final sid = (body?['subject_id'] ?? 'islamic_arabic').toString();
      final etype = (body?['exam_type'] ?? 'wzr').toString();
      final src = (body?['source_type'] ?? 'all').toString();
      final count = (body?['count'] as int?) ?? 10;
      final allQ = List<Map<String, dynamic>>.from(_seed['questions'] as List);

      List<Map<String, dynamic>> pick(String s, int n) {
        final pool = allQ.where((q) {
          if (q['subject_id'] != s) return false;
          if (q['exam_type'] != 'both' && q['exam_type'] != etype) return false;
          if (src != 'all' && q['source_type'] != src) return false;
          return true;
        }).toList()
          ..shuffle();
        return pool.take(n).toList();
      }

      final isMerged = sid == 'islamic_arabic';
      final picked = isMerged
          ? [...pick('islamic', max(2, (count * 0.35).round())), ...pick('arabic', max(2, count - (count * 0.35).round()))]
          : pick(sid, count);
      if (picked.isEmpty) throw Exception('لا توجد أسئلة مطابقة للفلاتر المختارة');

      return {
        'ok': true,
        'exam': {
          'subject_id': sid,
          'is_merged': isMerged,
          'exam_type': etype,
          'duration_min': body?['duration_min'] ?? 45,
          'questions': picked,
        }
      };
    }

    if (action == 'exam_submit') {
      final sid = (body?['subject_id'] ?? '').toString();
      final isMerged = body?['is_merged'] == true || sid == 'islamic_arabic';
      final answers = Map<String, dynamic>.from((body?['answers'] as Map?) ?? {});
      final qIds = List<int>.from((body?['question_ids'] as List?) ?? []);
      final allQ = List<Map<String, dynamic>>.from(_seed['questions'] as List);

      double total = 0, maxScore = 0, isl = 0, islMax = 0, ar = 0, arMax = 0;
      final breakdown = <Map<String, dynamic>>[];
      final weakTopics = <String>{};

      for (final qid in qIds) {
        final q = allQ.where((x) => x['id'] == qid).firstOrNull;
        if (q == null) continue;
        final m = ((q['marks'] as num?) ?? 5).toDouble();
        final uAns = (answers[qid.toString()] ?? '').toString().trim();
        final cAns = (q['correct_answer'] ?? '').toString();
        final qType = q['q_type'] ?? 'mcq';

        bool ok = false;
        double earned = 0;
        if (uAns.isNotEmpty) {
          if (qType == 'mcq' || qType == 'tf') {
            ok = _normAr(uAns) == _normAr(cAns);
            earned = ok ? m : 0;
          } else {
            final kws = List<String>.from((q['keywords'] as List?) ?? []);
            final nu = _normAr(uAns);
            if (kws.isNotEmpty) {
              int hits = kws.where((k) => nu.contains(_normAr(k))).length;
              final ratio = hits / kws.length;
              earned = (m * min(1.0, ratio)).roundToDouble();
              ok = ratio >= 0.6;
            } else {
              ok = _normAr(cAns).contains(nu) || nu.contains(_normAr(cAns));
              earned = ok ? m : 0;
            }
          }
        }
        total += earned;
        maxScore += m;
        if (q['subject_id'] == 'islamic') {
          isl += earned;
          islMax += m;
        } else if (q['subject_id'] == 'arabic') {
          ar += earned;
          arMax += m;
        }
        if (!ok && (q['topic']?.toString().isNotEmpty ?? false)) {
          weakTopics.add(q['topic'].toString());
        }
        breakdown.add({
          'question_id': qid,
          'prompt': q['prompt'],
          'user_answer': uAns,
          'correct_answer': cAns,
          'explanation': q['explanation'] ?? '',
          'earned': earned,
          'max': m,
          'is_correct': ok,
        });
      }

      final pct = maxScore > 0 ? double.parse(((total / maxScore) * 100).toStringAsFixed(1)) : 0.0;
      if (me != null) {
        final subjects = List<Map<String, dynamic>>.from(_seed['subjects'] as List);
        final sName = isMerged
            ? 'الإسلامية والعربية (مدمج)'
            : (subjects.where((s) => s['id'] == sid).firstOrNull?['name']?.toString() ?? sid);
        _attempts.insert(0, {
          'user_id': me['id'],
          'display_subject': sName,
          'total_score': total,
          'max_score': maxScore,
          'percentage': pct,
          'weak_topics': weakTopics.toList(),
          'created_at': DateTime.now().toString().substring(0, 16),
        });
        await _saveList('local_attempts', _attempts);
      }

      return {
        'ok': true,
        'result': {
          'is_merged': isMerged,
          'islamic_score': isMerged ? isl : null,
          'islamic_max': isMerged ? islMax : null,
          'arabic_score': isMerged ? ar : null,
          'arabic_max': isMerged ? arMax : null,
          'total_score': total,
          'max_score': maxScore,
          'percentage': pct,
          'weak_topics': weakTopics.toList(),
          'breakdown': breakdown,
        }
      };
    }

    if (action == 'stats') {
      final mine = me != null ? _attempts.where((a) => a['user_id'] == me!['id']).toList() : <Map<String, dynamic>>[];
      double best = 0, sum = 0;
      final wt = <String>{};
      for (final a in mine) {
        final p = (a['percentage'] as num).toDouble();
        if (p > best) best = p;
        sum += p;
        wt.addAll(List<String>.from((a['weak_topics'] as List?) ?? []));
      }
      final achs = <Map<String, String>>[];
      if (mine.isNotEmpty) achs.add({'title': 'الانطلاقة الأولى', 'desc': 'أكملت أول امتحان'});
      if (mine.length >= 5) achs.add({'title': 'مثابر متميز', 'desc': 'أكملت 5 امتحانات'});
      if (best >= 85) achs.add({'title': 'تفوق وزاري', 'desc': 'حصلت على 85% فأكثر'});
      return {
        'ok': true,
        'summary': {
          'total_exams': mine.length,
          'best_score': best,
          'average_score': mine.isNotEmpty ? double.parse((sum / mine.length).toStringAsFixed(1)) : 0,
          'weak_topics': wt.take(6).toList(),
          'achievements': achs,
        },
        'attempts': mine,
      };
    }

    if (action == 'malazim_list') {
      return {'ok': true, 'malazim': _malazim};
    }
    if (action == 'summaries_list') {
      return {'ok': true, 'summaries': _summaries};
    }

    if (action == 'chat_messages') {
      final afterId = int.tryParse(RegExp(r'after_id=(\d+)').firstMatch(query)?.group(1) ?? '0') ?? 0;
      final msgs = _chat.where((m) => (m['id'] as int) > afterId).toList();
      final pinned = _chat.where((m) => m['is_pinned'] == 1).toList();
      return {'ok': true, 'messages': msgs, 'pinned': pinned};
    }

    if (action == 'chat_send') {
      if (me == null) throw Exception('يرجى تسجيل الدخول');
      final content = (body?['content'] ?? '').toString().trim();
      final nextId = (_chat.map((e) => e['id'] as int).fold(0, max)) + 1;
      String? replyContent;
      if (body?['reply_to_id'] != null) {
        replyContent = _chat.where((m) => m['id'] == body!['reply_to_id']).firstOrNull?['content']?.toString();
      }
      _chat.add({
        'id': nextId,
        'user_id': me['id'],
        'is_bot': 0,
        'is_pinned': 0,
        'user_name': me['full_name'],
        'reply_content': replyContent,
        'content': content,
        'created_at': DateTime.now().toIso8601String(),
      });

      if (content.startsWith('/')) {
        final cmds = List<Map<String, dynamic>>.from(_seed['bot_commands'] as List);
        final hit = cmds.where((c) => c['command_trigger'] == content.split(' ').first).firstOrNull;
        final botTxt = hit?['response_text']?.toString() ?? 'أمر غير معروف. اكتب /اوامر لعرض الأوامر المتاحة.';
        _chat.add({
          'id': nextId + 1,
          'user_id': null,
          'is_bot': 1,
          'is_pinned': 0,
          'user_name': 'بوت المنصة الذكي',
          'reply_content': content,
          'content': botTxt,
          'created_at': DateTime.now().toIso8601String(),
        });
      }
      await _saveList('local_chat', _chat);
      return {'ok': true};
    }

    if (action == 'chat_pin') {
      final id = body?['id'];
      for (final m in _chat) {
        if (m['id'] == id) m['is_pinned'] = (body?['pin'] == true || body?['pin'] == 1) ? 1 : 0;
      }
      await _saveList('local_chat', _chat);
      return {'ok': true};
    }

    if (action == 'chat_delete') {
      final id = body?['id'];
      _chat.removeWhere((m) => m['id'] == id);
      await _saveList('local_chat', _chat);
      return {'ok': true};
    }

    if (action == 'chat_report') {
      return {'ok': true, 'message': 'تم تسجيل البلاغ'};
    }

    if (action == 'notifications') {
      return {'ok': true, 'notifications': _seed['notifications'] ?? []};
    }

    if (action == 'admin_settings_save') {
      if (me?['role'] != 'owner') throw Exception('مخصص للمالك فقط');
      if (body?['exam_date'] != null) _settings['exam_date'] = body!['exam_date'];
      final p = await SharedPreferences.getInstance();
      await p.setString('local_settings', jsonEncode(_settings));
      return {'ok': true};
    }

    if (action == 'admin_announcement_save') {
      if (me?['role'] != 'owner') throw Exception('مخصص للمالك فقط');
      _announcements.insert(0, {
        'id': _announcements.length + 10,
        'title': body?['title'] ?? '',
        'body': body?['body'] ?? '',
        'priority': 'important',
      });
      await _saveList('local_announcements', _announcements);
      return {'ok': true};
    }

    return {'ok': true};
  }

  Map<String, dynamic> _safeUser(Map<String, dynamic> u) {
    return {
      'id': u['id'],
      'username': u['username'],
      'email': u['email'],
      'full_name': u['full_name'],
      'role': u['role'],
    };
  }
}
