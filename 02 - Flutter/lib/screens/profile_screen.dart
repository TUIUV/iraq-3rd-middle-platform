import 'package:flutter/material.dart';
import '../core/api_client.dart';

class ProfileScreen extends StatefulWidget {
  final VoidCallback onAuthChanged;
  const ProfileScreen({super.key, required this.onAuthChanged});

  @override
  State<ProfileScreen> createState() => _ProfileScreenState();
}

class _ProfileScreenState extends State<ProfileScreen> {
  bool _isRegister = false;
  bool _loading = false;
  final _userCtrl = TextEditingController();
  final _passCtrl = TextEditingController();
  final _nameCtrl = TextEditingController();
  final _emailCtrl = TextEditingController();
  final _urlCtrl = TextEditingController(text: ApiClient.instance.baseUrl);
  Map<String, dynamic>? _stats;

  @override
  void initState() {
    super.initState();
    if (ApiClient.instance.currentUser != null) _loadStats();
  }

  Future<void> _loadStats() async {
    try {
      final res = await ApiClient.instance.request('stats');
      if (mounted) setState(() => _stats = res);
    } catch (_) {}
  }

  Future<void> _submitAuth() async {
    setState(() => _loading = true);
    try {
      final res = await ApiClient.instance.request(
        _isRegister ? 'auth_register' : 'auth_login',
        body: _isRegister
            ? {
                'full_name': _nameCtrl.text.trim(),
                'username': _userCtrl.text.trim(),
                'email': _emailCtrl.text.trim(),
                'password': _passCtrl.text,
                'device_type': 'flutter_android',
              }
            : {
                'login': _userCtrl.text.trim(),
                'password': _passCtrl.text,
                'device_type': 'flutter_android',
              },
      );
      await ApiClient.instance.saveToken(res['token'].toString());
      await ApiClient.instance.bootstrap();
      await _loadStats();
      widget.onAuthChanged();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    } finally {
      if (mounted) setState(() => _loading = false);
    }
  }

  void _showForgotDialog() {
    final emailC = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('استعادة كلمة المرور'),
          content: TextField(controller: emailC, decoration: const InputDecoration(labelText: 'البريد الإلكتروني المسجل')),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            FilledButton(
              onPressed: () async {
                try {
                  final res = await ApiClient.instance.request('auth_forgot', body: {'email': emailC.text.trim()});
                  if (!ctx.mounted) return;
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text('${res['message']} الرمز: ${res['demo_hint_code']}')));
                } catch (e) {
                  if (ctx.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
                }
              },
              child: const Text('إرسال الرمز'),
            ),
          ],
        ),
      ),
    );
  }

  void _showChangePasswordDialog() {
    final oldC = TextEditingController();
    final newC = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('تغيير كلمة المرور'),
          content: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              TextField(controller: oldC, obscureText: true, decoration: const InputDecoration(labelText: 'كلمة المرور الحالية')),
              TextField(controller: newC, obscureText: true, decoration: const InputDecoration(labelText: 'كلمة المرور الجديدة')),
            ],
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إلغاء')),
            FilledButton(
              onPressed: () async {
                try {
                  final res = await ApiClient.instance.request('profile_password', body: {'old_password': oldC.text, 'new_password': newC.text});
                  if (!ctx.mounted) return;
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(res['message'].toString())));
                } catch (e) {
                  if (ctx.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
                }
              },
              child: const Text('تحديث'),
            ),
          ],
        ),
      ),
    );
  }

  void _showOwnerQuickDialog() {
    final dateC = TextEditingController(text: ApiClient.instance.settings['exam_date']?.toString() ?? '2027-02-10T08:00:00+03:00');
    final annTitle = TextEditingController();
    final annBody = TextEditingController();
    showDialog(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: AlertDialog(
          title: const Text('إدارة المالك السريعة'),
          content: SingleChildScrollView(
            child: Column(
              mainAxisSize: MainAxisSize.min,
              children: [
                TextField(controller: dateC, decoration: const InputDecoration(labelText: 'موعد الامتحان (ISO 8601)')),
                const Divider(height: 20),
                TextField(controller: annTitle, decoration: const InputDecoration(labelText: 'عنوان إعلان جديد (اختياري)')),
                TextField(controller: annBody, decoration: const InputDecoration(labelText: 'نص الإعلان')),
              ],
            ),
          ),
          actions: [
            TextButton(onPressed: () => Navigator.pop(ctx), child: const Text('إغلاق')),
            FilledButton(
              onPressed: () async {
                try {
                  await ApiClient.instance.request('admin_settings_save', body: {'exam_date': dateC.text.trim()});
                  if (annTitle.text.trim().isNotEmpty && annBody.text.trim().isNotEmpty) {
                    await ApiClient.instance.request('admin_announcement_save', body: {'title': annTitle.text.trim(), 'body': annBody.text.trim()});
                  }
                  await ApiClient.instance.bootstrap();
                  widget.onAuthChanged();
                  if (!ctx.mounted) return;
                  Navigator.pop(ctx);
                  ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم حفظ التعديلات')));
                } catch (e) {
                  if (ctx.mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
                }
              },
              child: const Text('حفظ'),
            ),
          ],
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final user = ApiClient.instance.currentUser;
    if (user == null) {
      return ListView(
        padding: const EdgeInsets.all(16),
        children: [
          Card(
            child: Padding(
              padding: const EdgeInsets.all(18),
              child: Column(
                crossAxisAlignment: CrossAxisAlignment.stretch,
                children: [
                  Text(_isRegister ? 'إنشاء حساب طالب جديد' : 'تسجيل الدخول', style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900)),
                  const SizedBox(height: 12),
                  if (_isRegister) ...[
                    TextField(controller: _nameCtrl, decoration: const InputDecoration(labelText: 'الاسم الكامل')),
                    const SizedBox(height: 8),
                    TextField(controller: _emailCtrl, decoration: const InputDecoration(labelText: 'البريد الإلكتروني')),
                    const SizedBox(height: 8),
                  ],
                  TextField(controller: _userCtrl, decoration: InputDecoration(labelText: _isRegister ? 'اسم المستخدم' : 'اسم المستخدم أو البريد')),
                  const SizedBox(height: 8),
                  TextField(controller: _passCtrl, obscureText: true, decoration: const InputDecoration(labelText: 'كلمة المرور')),
                  const SizedBox(height: 16),
                  FilledButton(onPressed: _loading ? null : _submitAuth, child: Text(_isRegister ? 'إنشاء الحساب' : 'دخول')),
                  Row(
                    mainAxisAlignment: MainAxisAlignment.spaceBetween,
                    children: [
                      TextButton(
                        onPressed: () => setState(() => _isRegister = !_isRegister),
                        child: Text(_isRegister ? 'لديك حساب؟ دخول' : 'إنشاء حساب جديد'),
                      ),
                      TextButton(onPressed: _showForgotDialog, child: const Text('نسيت كلمة المرور؟')),
                    ],
                  ),
                ],
              ),
            ),
          ),
          const SizedBox(height: 12),
          _serverConfigCard(),
        ],
      );
    }

    final sum = _stats?['summary'] as Map<String, dynamic>?;
    final attempts = (_stats?['attempts'] as List<dynamic>?) ?? [];
    final weakTopics = (sum?['weak_topics'] as List<dynamic>?) ?? [];
    final achievements = (sum?['achievements'] as List<dynamic>?) ?? [];

    return ListView(
      padding: const EdgeInsets.all(16),
      children: [
        Card(
          child: ListTile(
            leading: CircleAvatar(child: Text((user['full_name']?.toString() ?? 'ط').substring(0, 1))),
            title: Text(user['full_name']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.bold)),
            subtitle: Text('@${user['username']} • ${user['email']}'),
            trailing: IconButton(
              icon: const Icon(Icons.logout, color: Colors.red),
              onPressed: () async {
                await ApiClient.instance.clearToken();
                widget.onAuthChanged();
                setState(() => _stats = null);
              },
            ),
          ),
        ),
        const SizedBox(height: 8),
        Row(
          children: [
            Expanded(child: OutlinedButton.icon(onPressed: _showChangePasswordDialog, icon: const Icon(Icons.lock_reset, size: 18), label: const Text('كلمة المرور'))),
            if (user['role'] == 'owner') ...[
              const SizedBox(width: 8),
              Expanded(child: FilledButton.icon(onPressed: _showOwnerQuickDialog, icon: const Icon(Icons.admin_panel_settings, size: 18), label: const Text('إدارة المالك'))),
            ],
          ],
        ),
        const SizedBox(height: 12),
        if (sum != null) ...[
          Row(
            children: [
              _statTile('الامتحانات', '${sum['total_exams']}'),
              const SizedBox(width: 8),
              _statTile('أفضل نتيجة', '${sum['best_score']}%'),
              const SizedBox(width: 8),
              _statTile('المتوسط', '${sum['average_score']}%'),
            ],
          ),
          if (achievements.isNotEmpty) ...[
            const SizedBox(height: 10),
            Wrap(
              spacing: 6,
              children: achievements.map((a) => Chip(avatar: const Text('🏅'), label: Text(a['title'].toString(), style: const TextStyle(fontSize: 11)))).toList(),
            ),
          ],
          if (weakTopics.isNotEmpty) ...[
            const SizedBox(height: 8),
            Text('موضوعات تحتاج للمراجعة: ${weakTopics.join(' • ')}', style: const TextStyle(fontSize: 12, color: Colors.amber, fontWeight: FontWeight.bold)),
          ],
          const SizedBox(height: 14),
        ],
        const Text('سجل الامتحانات السابقة', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
        const SizedBox(height: 8),
        if (attempts.isEmpty)
          const Card(child: Padding(padding: EdgeInsets.all(16), child: Text('لم تقم بأي امتحان بعد.')))
        else
          ...attempts.take(10).map((a) => Card(
                margin: const EdgeInsets.only(bottom: 8),
                child: ListTile(
                  title: Text('${a['display_subject']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                  subtitle: Text('${a['created_at']}', style: const TextStyle(fontSize: 11)),
                  trailing: Text('${a['total_score']}/${a['max_score']}', style: const TextStyle(fontWeight: FontWeight.w900, color: Color(0xFF0F766E))),
                ),
              )),
        const SizedBox(height: 12),
        _serverConfigCard(),
      ],
    );
  }

  Widget _statTile(String label, String val) {
    return Expanded(
      child: Card(
        child: Padding(
          padding: const EdgeInsets.symmetric(vertical: 14),
          child: Column(
            children: [
              Text(val, style: const TextStyle(fontSize: 18, fontWeight: FontWeight.w900, color: Color(0xFF0F766E))),
              Text(label, style: const TextStyle(fontSize: 11, color: Colors.grey)),
            ],
          ),
        ),
      ),
    );
  }

  Widget _serverConfigCard() {
    return Card(
      child: Padding(
        padding: const EdgeInsets.all(14),
        child: Column(
          crossAxisAlignment: CrossAxisAlignment.start,
          children: [
            const Text('إعداد رابط الخادم المشترك (API)', style: TextStyle(fontWeight: FontWeight.bold, fontSize: 12)),
            const SizedBox(height: 6),
            TextField(controller: _urlCtrl, style: const TextStyle(fontSize: 12), decoration: const InputDecoration(isDense: true)),
            const SizedBox(height: 8),
            OutlinedButton(
              onPressed: () async {
                await ApiClient.instance.setBaseUrl(_urlCtrl.text);
                await ApiClient.instance.bootstrap();
                widget.onAuthChanged();
                if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم تحديث رابط الخادم')));
              },
              child: const Text('حفظ وإعادة الاتصال'),
            ),
          ],
        ),
      ),
    );
  }
}
