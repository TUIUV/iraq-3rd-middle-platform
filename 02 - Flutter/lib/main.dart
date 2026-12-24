import 'package:flutter/material.dart';
import 'core/api_client.dart';
import 'core/theme.dart';
import 'screens/home_screen.dart';
import 'screens/exams_screen.dart';
import 'screens/books_screen.dart';
import 'screens/malazim_screen.dart';
import 'screens/chat_screen.dart';
import 'screens/profile_screen.dart';

void main() async {
  WidgetsFlutterBinding.ensureInitialized();
  await ApiClient.instance.init();
  try {
    await ApiClient.instance.bootstrap();
  } catch (_) {}
  runApp(const Iraq3EduApp());
}

class Iraq3EduApp extends StatefulWidget {
  const Iraq3EduApp({super.key});

  @override
  State<Iraq3EduApp> createState() => _Iraq3EduAppState();
}

class _Iraq3EduAppState extends State<Iraq3EduApp> {
  ThemeMode _themeMode = ThemeMode.system;

  @override
  Widget build(BuildContext context) {
    return MaterialApp(
      debugShowCheckedModeBanner: false,
      title: 'منصة الثالث المتوسط الخارجي',
      theme: AppTheme.light(),
      darkTheme: AppTheme.dark(),
      themeMode: _themeMode,
      builder: (context, child) => Directionality(
        textDirection: TextDirection.rtl,
        child: child!,
      ),
      home: MainShell(
        onToggleTheme: () => setState(() {
          _themeMode = _themeMode == ThemeMode.dark ? ThemeMode.light : ThemeMode.dark;
        }),
      ),
    );
  }
}

class MainShell extends StatefulWidget {
  final VoidCallback onToggleTheme;
  const MainShell({super.key, required this.onToggleTheme});

  @override
  State<MainShell> createState() => _MainShellState();
}

class _MainShellState extends State<MainShell> {
  int _tab = 0;

  void _openNotifications() async {
    try {
      final res = await ApiClient.instance.request('notifications');
      final list = (res['notifications'] as List<dynamic>?) ?? [];
      if (!mounted) return;
      showModalBottomSheet(
        context: context,
        builder: (_) => Directionality(
          textDirection: TextDirection.rtl,
          child: ListView(
            padding: const EdgeInsets.all(16),
            children: [
              const Text('الإشعارات والتنبيهات', style: TextStyle(fontSize: 16, fontWeight: FontWeight.w900)),
              const SizedBox(height: 10),
              if (list.isEmpty)
                const Text('لا توجد إشعارات حالياً.')
              else
                ...list.map((n) => ListTile(
                      leading: const Icon(Icons.notifications_active_outlined),
                      title: Text(n['title']?.toString() ?? '', style: const TextStyle(fontWeight: FontWeight.bold, fontSize: 13)),
                      subtitle: Text(n['body']?.toString() ?? '', style: const TextStyle(fontSize: 12)),
                    )),
            ],
          ),
        ),
      );
    } catch (_) {}
  }

  @override
  Widget build(BuildContext context) {
    final pages = [
      HomeScreen(onNavigateTab: (i) => setState(() => _tab = i), onRefreshAll: () => setState(() {})),
      const ExamsScreen(),
      const BooksScreen(),
      const MalazimScreen(),
      const ChatScreen(),
      ProfileScreen(onAuthChanged: () => setState(() {})),
    ];

    return Scaffold(
      appBar: AppBar(
        title: const Text('منصة الثالث المتوسط الخارجي', style: TextStyle(fontWeight: FontWeight.w800, fontSize: 16)),
        actions: [
          IconButton(onPressed: _openNotifications, icon: const Icon(Icons.notifications_outlined)),
          IconButton(onPressed: widget.onToggleTheme, icon: const Icon(Icons.brightness_6_outlined)),
          IconButton(
            onPressed: () => setState(() => _tab = 5),
            icon: CircleAvatar(
              radius: 14,
              child: Text(
                (ApiClient.instance.currentUser?['full_name']?.toString() ?? 'ح').substring(0, 1),
                style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold),
              ),
            ),
          ),
        ],
      ),
      body: pages[_tab],
      bottomNavigationBar: NavigationBar(
        selectedIndex: _tab > 4 ? 0 : _tab,
        onDestinationSelected: (i) => setState(() => _tab = i),
        destinations: const [
          NavigationDestination(icon: Icon(Icons.home_outlined), selectedIcon: Icon(Icons.home_rounded), label: 'الرئيسية'),
          NavigationDestination(icon: Icon(Icons.assignment_outlined), selectedIcon: Icon(Icons.assignment_rounded), label: 'امتحني'),
          NavigationDestination(icon: Icon(Icons.menu_book_outlined), selectedIcon: Icon(Icons.menu_book_rounded), label: 'الكتب'),
          NavigationDestination(icon: Icon(Icons.folder_copy_outlined), selectedIcon: Icon(Icons.folder_copy_rounded), label: 'الملازم'),
          NavigationDestination(icon: Icon(Icons.forum_outlined), selectedIcon: Icon(Icons.forum_rounded), label: 'الدردشة'),
        ],
      ),
    );
  }
}
