# تطبيق منصة طلاب الثالث المتوسط الخارجي (Flutter Android)

تطبيق أندرويد أصيل (Native Flutter Widgets + Material 3 + RTL) متصل مباشرةً بنفس الخادم وقاعدة البيانات المستخدمة في نسخة الموقع (`api.php`).

## 1. المتطلبات
- Flutter SDK `>= 3.24` (تم البناء والاختبار على Flutter `3.50.0` / Dart `3.14.0`).
- Android SDK لبناء APK.

## 2. ربط التطبيق بالخادم
افتح الملف `lib/core/api_client.dart` وحدّث `baseUrl` ليشير إلى رابط موقعك الحقيقي:
```dart
String baseUrl = 'https://YOUR_DOMAIN.com/api.php';
```
*(يمكن أيضاً تعديل رابط الخادم مباشرة من داخل التطبيق عبر تبويب الحساب -> إعداد رابط الخادم).*

## 3. تشغيل التطبيق محلياً
```bash
flutter pub get
flutter run
```

## 4. بناء ملف APK للتوزيع
```bash
flutter build apk --release
```
سيتم توليد الملف في:
`build/app/outputs/flutter-apk/app-release.apk`
