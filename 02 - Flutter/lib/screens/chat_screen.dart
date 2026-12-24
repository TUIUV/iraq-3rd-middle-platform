import 'dart:async';
import 'package:flutter/material.dart';
import '../core/api_client.dart';

class ChatScreen extends StatefulWidget {
  const ChatScreen({super.key});

  @override
  State<ChatScreen> createState() => _ChatScreenState();
}

class _ChatScreenState extends State<ChatScreen> {
  final TextEditingController _ctrl = TextEditingController();
  final ScrollController _scroll = ScrollController();
  final List<dynamic> _messages = [];
  List<dynamic> _pinned = [];
  int _lastId = 0;
  Timer? _poll;
  Map<String, dynamic>? _replyTo;

  @override
  void initState() {
    super.initState();
    _fetchMessages();
    _poll = Timer.periodic(const Duration(seconds: 3), (_) => _fetchMessages());
  }

  @override
  void dispose() {
    _poll?.cancel();
    _ctrl.dispose();
    _scroll.dispose();
    super.dispose();
  }

  Future<void> _fetchMessages() async {
    try {
      final res = await ApiClient.instance.request('chat_messages', query: '&after_id=$_lastId');
      final msgs = (res['messages'] as List<dynamic>?) ?? [];
      if (!mounted) return;
      if (msgs.isNotEmpty) {
        setState(() {
          _messages.addAll(msgs);
          _lastId = msgs.last['id'] as int;
          _pinned = (res['pinned'] as List<dynamic>?) ?? [];
        });
        Future.delayed(const Duration(milliseconds: 100), () {
          if (_scroll.hasClients) _scroll.jumpTo(_scroll.position.maxScrollExtent);
        });
      } else {
        setState(() => _pinned = (res['pinned'] as List<dynamic>?) ?? []);
      }
    } catch (_) {}
  }

  Future<void> _send([String? quick]) async {
    final txt = (quick ?? _ctrl.text).trim();
    if (txt.isEmpty) return;
    if (ApiClient.instance.currentUser == null) {
      ScaffoldMessenger.of(context).showSnackBar(
        const SnackBar(content: Text('يرجى تسجيل الدخول للمشاركة في الدردشة')),
      );
      return;
    }
    try {
      await ApiClient.instance.request('chat_send', body: {
        'content': txt,
        if (_replyTo != null) 'reply_to_id': _replyTo!['id'],
      });
      if (quick == null) _ctrl.clear();
      setState(() => _replyTo = null);
      await _fetchMessages();
    } catch (e) {
      if (mounted) ScaffoldMessenger.of(context).showSnackBar(SnackBar(content: Text(e.toString())));
    }
  }

  void _showMsgActions(Map<String, dynamic> m) {
    final me = ApiClient.instance.currentUser;
    if (me == null) return;
    final isMod = me['role'] == 'owner' || me['role'] == 'moderator';
    final isMine = m['user_id'] == me['id'];
    final isBot = m['is_bot'] == 1;

    showModalBottomSheet(
      context: context,
      builder: (ctx) => Directionality(
        textDirection: TextDirection.rtl,
        child: SafeArea(
          child: Column(
            mainAxisSize: MainAxisSize.min,
            children: [
              ListTile(
                leading: const Icon(Icons.reply),
                title: const Text('رد على الرسالة'),
                onTap: () {
                  Navigator.pop(ctx);
                  setState(() => _replyTo = m);
                },
              ),
              if (!isBot && !isMine)
                ListTile(
                  leading: const Icon(Icons.flag_outlined, color: Colors.orange),
                  title: const Text('إبلاغ عن مخالفة'),
                  onTap: () async {
                    Navigator.pop(ctx);
                    await ApiClient.instance.request('chat_report', body: {'message_id': m['id'], 'reason': 'محتوى مخالف من التطبيق'});
                    if (mounted) ScaffoldMessenger.of(context).showSnackBar(const SnackBar(content: Text('تم إرسال البلاغ للمشرفين')));
                  },
                ),
              if (isMod)
                ListTile(
                  leading: const Icon(Icons.push_pin_outlined),
                  title: Text(m['is_pinned'] == 1 ? 'إلغاء التثبيت' : 'تثبيت الرسالة'),
                  onTap: () async {
                    Navigator.pop(ctx);
                    await ApiClient.instance.request('chat_pin', body: {'id': m['id'], 'pin': m['is_pinned'] != 1});
                    _lastId = 0;
                    _messages.clear();
                    _fetchMessages();
                  },
                ),
              if (isMine || isMod)
                ListTile(
                  leading: const Icon(Icons.delete_outline, color: Colors.red),
                  title: const Text('حذف الرسالة'),
                  onTap: () async {
                    Navigator.pop(ctx);
                    await ApiClient.instance.request('chat_delete', body: {'id': m['id']});
                    setState(() => _messages.removeWhere((x) => x['id'] == m['id']));
                  },
                ),
            ],
          ),
        ),
      ),
    );
  }

  @override
  Widget build(BuildContext context) {
    final myId = ApiClient.instance.currentUser?['id'];
    return Column(
      children: [
        if (_pinned.isNotEmpty)
          Container(
            width: double.infinity,
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 8),
            color: const Color(0x1A0F766E),
            child: Text('📌 مثبت: ${_pinned.first['content']}', maxLines: 2, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 12, fontWeight: FontWeight.bold)),
          ),
        SingleChildScrollView(
          scrollDirection: Axis.horizontal,
          padding: const EdgeInsets.symmetric(horizontal: 12, vertical: 6),
          child: Row(
            children: ['/اوامر', '/موعد', '/امتحان', '/كتب', '/نصيحة']
                .map((cmd) => Padding(
                      padding: const EdgeInsets.only(left: 6),
                      child: ActionChip(label: Text(cmd, style: const TextStyle(fontSize: 11)), onPressed: () => _send(cmd)),
                    ))
                .toList(),
          ),
        ),
        Expanded(
          child: ListView.builder(
            controller: _scroll,
            padding: const EdgeInsets.all(12),
            itemCount: _messages.length,
            itemBuilder: (context, i) {
              final m = _messages[i] as Map<String, dynamic>;
              final isBot = m['is_bot'] == 1;
              final isMine = myId != null && m['user_id'] == myId;
              return Align(
                alignment: isMine ? Alignment.centerLeft : Alignment.centerRight,
                child: GestureDetector(
                  onLongPress: () => _showMsgActions(m),
                  child: Container(
                    margin: const EdgeInsets.only(bottom: 8),
                    padding: const EdgeInsets.all(12),
                    constraints: BoxConstraints(maxWidth: MediaQuery.of(context).size.width * 0.78),
                    decoration: BoxDecoration(
                      color: isBot
                          ? const Color(0x1F0F766E)
                          : isMine
                              ? const Color(0xFF2563EB)
                              : Theme.of(context).colorScheme.surfaceContainerHighest,
                      borderRadius: BorderRadius.circular(16),
                    ),
                    child: Column(
                      crossAxisAlignment: CrossAxisAlignment.start,
                      children: [
                        Text(
                          isBot ? '🤖 بوت المنصة الذكي' : (m['user_name']?.toString() ?? 'طالب'),
                          style: TextStyle(fontWeight: FontWeight.bold, fontSize: 11, color: isMine ? Colors.white70 : const Color(0xFF0F766E)),
                        ),
                        if (m['reply_content'] != null)
                          Container(
                            margin: const EdgeInsets.only(top: 4),
                            padding: const EdgeInsets.all(6),
                            decoration: BoxDecoration(color: Colors.black.withValues(alpha: 0.08), borderRadius: BorderRadius.circular(8)),
                            child: Text('رداً على: ${m['reply_content']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 10.5)),
                          ),
                        const SizedBox(height: 4),
                        Text(m['content']?.toString() ?? '', style: TextStyle(fontSize: 13, color: isMine ? Colors.white : null)),
                      ],
                    ),
                  ),
                ),
              );
            },
          ),
        ),
        if (_replyTo != null)
          Container(
            padding: const EdgeInsets.symmetric(horizontal: 14, vertical: 6),
            color: Colors.black.withValues(alpha: 0.06),
            child: Row(
              mainAxisAlignment: MainAxisAlignment.spaceBetween,
              children: [
                Expanded(child: Text('الرد على: ${_replyTo!['content']}', maxLines: 1, overflow: TextOverflow.ellipsis, style: const TextStyle(fontSize: 11))),
                IconButton(icon: const Icon(Icons.close, size: 16), onPressed: () => setState(() => _replyTo = null)),
              ],
            ),
          ),
        Padding(
          padding: const EdgeInsets.all(10),
          child: Row(
            children: [
              Expanded(
                child: TextField(
                  controller: _ctrl,
                  decoration: InputDecoration(
                    hintText: 'اكتب رسالتك أو /اوامر...',
                    border: OutlineInputBorder(borderRadius: BorderRadius.circular(14)),
                    isDense: true,
                  ),
                ),
              ),
              const SizedBox(width: 8),
              IconButton.filled(onPressed: () => _send(), icon: const Icon(Icons.send_rounded)),
            ],
          ),
        ),
      ],
    );
  }
}
