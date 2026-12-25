import 'dart:convert';
import 'package:http/http.dart' as http;
import 'package:shared_preferences/shared_preferences.dart';
import 'local_backend.dart';

class ApiClient {
  static final ApiClient instance = ApiClient._();
  ApiClient._();

  // الوضع الافتراضي 'local' يعمل كتطبيق متكامل بدون الحاجة لأي موقع أو استضافة!
  // ويمكن مستقبلاً ربطه بأي خادم خارجي عبر كتابة رابط api.php في إعدادات الحساب.
  String baseUrl = 'local';
  String token = '';
  Map<String, dynamic>? currentUser;
  Map<String, dynamic> settings = {};
  List<dynamic> subjects = [];
  List<dynamic> announcements = [];
  List<dynamic> tips = [];
  List<dynamic> latestMalazim = [];
  Map<String, dynamic> questionStats = {};
  int unreadNotifications = 0;

  Future<void> init() async {
    final prefs = await SharedPreferences.getInstance();
    token = prefs.getString('iraq3_token') ?? '';
    final savedUrl = prefs.getString('iraq3_api_url');
    if (savedUrl != null && savedUrl.isNotEmpty) {
      baseUrl = savedUrl;
    }
  }

  Future<void> setBaseUrl(String url) async {
    baseUrl = url.trim().isEmpty ? 'local' : url.trim();
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('iraq3_api_url', baseUrl);
  }

  Future<void> saveToken(String t) async {
    token = t;
    final prefs = await SharedPreferences.getInstance();
    await prefs.setString('iraq3_token', t);
  }

  Future<void> clearToken() async {
    token = '';
    currentUser = null;
    final prefs = await SharedPreferences.getInstance();
    await prefs.remove('iraq3_token');
  }

  Future<Map<String, dynamic>> request(
    String action, {
    String query = '',
    Map<String, dynamic>? body,
  }) async {
    if (baseUrl == 'local' || baseUrl.isEmpty) {
      return LocalBackend.instance.handle(action, token: token, query: query, body: body);
    }

    final uri = Uri.parse('$baseUrl?action=$action$query');
    final headers = <String, String>{
      'Accept': 'application/json',
      if (token.isNotEmpty) 'Authorization': 'Bearer $token',
      if (body != null) 'Content-Type': 'application/json',
    };

    final http.Response res;
    if (body != null) {
      res = await http.post(uri, headers: headers, body: jsonEncode(body)).timeout(const Duration(seconds: 20));
    } else {
      res = await http.get(uri, headers: headers).timeout(const Duration(seconds: 20));
    }

    final decoded = jsonDecode(res.body) as Map<String, dynamic>;
    if (res.statusCode >= 400 || decoded['ok'] == false) {
      throw Exception(decoded['error'] ?? 'خطأ في الخادم (${res.statusCode})');
    }
    return decoded;
  }

  Future<void> bootstrap() async {
    final data = await request('bootstrap');
    currentUser = data['user'] as Map<String, dynamic>?;
    settings = (data['settings'] as Map<String, dynamic>?) ?? {};
    subjects = (data['subjects'] as List<dynamic>?) ?? [];
    announcements = (data['announcements'] as List<dynamic>?) ?? [];
    tips = (data['tips'] as List<dynamic>?) ?? [];
    latestMalazim = (data['latest_malazim'] as List<dynamic>?) ?? [];
    questionStats = (data['question_stats'] as Map<String, dynamic>?) ?? {};
    unreadNotifications = (data['unread_notifications'] as int?) ?? 0;
  }
}
