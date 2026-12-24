import 'dart:async';
import 'package:flutter/material.dart';
import '../core/api_client.dart';

class HomeScreen extends StatefulWidget {
  final void Function(int tabIndex) onNavigateTab;
  final VoidCallback onRefreshAll;

  const HomeScreen({
    super.key,
    required this.onNavigateTab,
    required this.onRefreshAll,
  });

  @override
  State<HomeScreen> createState() => _HomeScreenState();
}

class _HomeScreenState extends State<HomeScreen> {
  Timer? _cdTimer;
  int _days = 0, _hours = 0, _minutes = 0;

  @override
  void initState() {
    super.initState();
    _recalcCountdown();
    _cdTimer = Timer.periodic(const Duration(seconds: 30), (_) => _recalcCountdown());
  }

  @override
  void dispose() {
    _cdTimer?.cancel();
    super.dispose();
  }

  void _recalcCountdown() {
    final raw = ApiClient.instance.settings['exam_date']?.toString() ?? '2027-02-10T08:00:00+03:00';
    final target = DateTime.tryParse(raw) ?? DateTime(2027, 2, 10, 8, 0);
    final diff = target.difference(DateTime.now());
    if (!mounted) return;
    setState(() {
      if (diff.isNegative) {
        _days = 0;
        _hours = 0;
        _minutes = 0;
      } else {
        _days = diff.inDays;
        _hours = diff.inHours % 24;
        _minutes = diff.inMinutes % 60;
      }
    });
  }

  @override
  Widget build(BuildContext context) {
    final api = ApiClient.instance;
    final user = api.currentUser;
    final tips = api.tips;
    final tip = tips.isNotEmpty ? tips[DateTime.now().minute % tips.length] : null;

    return RefreshIndicator(
      onRefresh: () async {
        await api.bootstrap();
        _recalcCountdown();
        widget.onRefreshAll();
      },
      child: ListView(
        padding: const EdgeInsets.all(16),
        children: [
          // بطاقة الترحيب والعداد التنازلي
          Container(
            padding: const EdgeInsets.all(20),
            decoration: BoxDecoration(
              gradient: const LinearGradient(
                colors: [Color(0xFF0F172A), Color(0xFF0F766E)],
                begin: Alignment.topRight,
                end: Alignment.bottomLeft,
              ),
              borderRadius: BorderRadius.circular(22),
            ),
            child: Column(
              crossAxisAlignment: CrossAxisAlignment.start,
              children: [
                Text(
                  user != null ? 'أهلاً بك، ${user['full_name']}' : 'أهلاً بك يا بطل الثالث المتوسط الخارجي',
                  style: const TextStyle(color: Colors.white, fontSize: 19, fontWeight: FontWeight.w800),
                ),
                const SizedBox(height: 6),
                Text(
                  api.settings['welcome_message']?.toString() ?? 'نظّم وقتك وتدرّب على النمط الوزاري الحقيقي.',
                  style: TextStyle(color: Colors.white.withValues(alpha: 0.85), fontSize: 12),
                ),
                const SizedBox(height: 16),
                Text(
                  api.settings['exam_date_label']?.toString() ?? 'الامتحانات الخارجية — 10 فبراير 2027',
                  style: const TextStyle(color: Color(0xFF5EEAD4), fontSize: 12, fontWeight: FontWeight.bold),
                ),
                const SizedBox(height: 10),
                Row(
                  children: [
                    _cdBox(_days.toString(), 'يوم'),
                    const SizedBox(width: 10),
                    _cdBox(_hours.toString().padLeft(2, '0'), 'ساعة'),
                    const SizedBox(width: 10),
                    _cdBox(_minutes.toString().padLeft(2, '0'), 'دقيقة'),
                  ],
                ),
              ],
            ),
          ),
          const SizedBox(height: 18),

          // الأقسام الرئيسية الأربعة
          GridView.count(
            crossAxisCount: 2,
            shrinkWrap: true,
            physics: const NeverScrollableScrollPhysics(),
            mainAxisSpacing: 12,
            crossAxisSpacing: 12,
            childAspectRatio: 1.28,
            children: [
              _sectionCard(context, 'امتحني', 'نماذج تمهيدية ووزارية + المدمج', Icons.assignment_turned_in_rounded, const Color(0xFF0F766E), () => widget.onNavigateTab(1)),
              _sectionCard(context, 'الكتب الدراسية', 'الكتب السبعة للمنهج العراقي', Icons.menu_book_rounded, const Color(0xFF1D4ED8), () => widget.onNavigateTab(2)),
              _sectionCard(context, 'الملازم والملخصات', 'ملازم الأساتذة وملخصات PDF', Icons.folder_copy_rounded, const Color(0xFFD97706), () => widget.onNavigateTab(3)),
              _sectionCard(context, 'الدردشة الطلابية', 'تواصل مباشر وبوت المنصة', Icons.forum_rounded, const Color(0xFF7C3AED), () => widget.onNavigateTab(4)),
            ],
          ),
          const SizedBox(height: 18),

          // نصيحة دراسية متجددة
          if (tip != null)
            Card(
              child: Padding(
                padding: const EdgeInsets.all(16),
                child: Column(
                  crossAxisAlignment: CrossAxisAlignment.start,
                  children: [
                    Row(
                      children: [
                        const Icon(Icons.lightbulb_outline, color: Color(0xFFD97706), size: 20),
                        const SizedBox(width: 6),
                        Text('نصيحة دراسية: ${tip['title']}', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 14)),
                      ],
                    ),
                    const SizedBox(height: 6),
                    Text(tip['body']?.toString() ?? '', style: const TextStyle(fontSize: 12.5, height: 1.6)),
                  ],
                ),
              ),
            ),

          const SizedBox(height: 12),
          // إعلانات الإدارة
          if (api.announcements.isNotEmpty) ...[
            const Padding(
              padding: EdgeInsets.symmetric(vertical: 6),
              child: Text('إعلانات الإدارة وتنبيهات الامتحانات', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 15)),
            ),
            ...api.announcements.take(3).map((a) => Card(
                  margin: const EdgeInsets.only(bottom: 10),
                  child: ListTile(
                    leading: const CircleAvatar(backgroundColor: Color(0x1A0F766E), child: Icon(Icons.campaign_rounded, color: Color(0xFF0F766E))),
                    title: Text(a['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                    subtitle: Text(a['body']?.toString() ?? '', style: const TextStyle(fontSize: 12)),
                  ),
                )),
          ],
        ],
      ),
    );
  }

  Widget _cdBox(String val, String lbl) {
    return Expanded(
      child: Container(
        padding: const EdgeInsets.symmetric(vertical: 10),
        decoration: BoxDecoration(
          color: Colors.white.withValues(alpha: 0.1),
          borderRadius: BorderRadius.circular(14),
          border: Border.all(color: Colors.white.withValues(alpha: 0.16)),
        ),
        child: Column(
          children: [
            Text(val, style: const TextStyle(color: Colors.white, fontSize: 22, fontWeight: FontWeight.w900)),
            Text(lbl, style: TextStyle(color: Colors.white.withValues(alpha: 0.8), fontSize: 11)),
          ],
        ),
      ),
    );
  }

  Widget _sectionCard(BuildContext context, String title, String sub, IconData icon, Color color, VoidCallback onTap) {
    return InkWell(
      onTap: onTap,
      borderRadius: BorderRadius.circular(18),
      child: Card(
        child: Padding(
          padding: const EdgeInsets.all(14),
          child: Column(
            crossAxisAlignment: CrossAxisAlignment.start,
            mainAxisAlignment: MainAxisAlignment.spaceBetween,
            children: [
              CircleAvatar(
                radius: 20,
                backgroundColor: color.withValues(alpha: 0.14),
                child: Icon(icon, color: color, size: 22),
              ),
              Column(
                crossAxisAlignment: CrossAxisAlignment.start,
                children: [
                  Text(title, style: const TextStyle(fontWeight: FontWeight.w800, fontSize: 14)),
                  Text(sub, maxLines: 2, overflow: TextOverflow.ellipsis, style: TextStyle(fontSize: 11, color: Theme.of(context).hintColor)),
                ],
              ),
            ],
          ),
        ),
      ),
    );
  }
}
