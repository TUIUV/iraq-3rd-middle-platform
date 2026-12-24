# بنية المشروع (Architecture)

## النظرة العامة
تعتمد المنصة على بنية **Client–Server موحدة** تفصل تماماً بين الواجهات الأمامية والخادم وقاعدة البيانات، بحيث يتشارك موقع الويب وتطبيق Flutter نفس الخادم (`api.php`) ونفس قاعدة البيانات (`MySQL / MariaDB` أو `SQLite`).

```
[ Website (HTML/CSS/JS) ] ──┐
                              ├──▶ [ Shared REST API (api.php) ] ──▶ [ MySQL / SQLite DB ]
[ Flutter Android App     ] ──┘         │
                                        └──▶ [ AI Proxy (api_proxy.php) ]
```

## المكونات الرئيسية
1. **01 - Website**:
   - `index.html` + `assets/css/app.css` + `assets/js/app.js`: واجهة عربية RTL حديثة متجاوبة.
   - `api.php`: واجهة REST موحدة للمصادقة، الامتحانات، بنك الأسئلة، الكتب، الملازم، الملخصات، الدردشة، الإشعارات، ولوحة المالك.
   - `api_proxy.php`: وكيل المعلم الذكي (مُحافظ عليه من المشروع القديم).
   - `database/schema.sql`: هيكل قاعدة البيانات الكامل لـ MySQL/MariaDB.
   - `uploads/`: مجلد تخزين ملفات PDF المرفوعة والصور الشخصية.

2. **02 - Flutter**:
   - تطبيق Android أصيل مبني بـ Flutter Widgets و Material 3 مع دعم كامل للغة العربية RTL.
   - يتصل مباشرة بـ `api.php` باستخدام `Bearer Token` محفوظ في `SharedPreferences`.

## الأمان والصلاحيات
- تشفير كلمات المرور بخوارزمية `BCRYPT`.
- استعلامات PDO مُعدّة مسبقاً (`Prepared Statements`) لمنع SQL Injection.
- التحقق من الدور (`owner` / `moderator` / `student`) والصلاحيات في الخادم عند كل طلب، ولا يمكن تعديل الدور من واجهة الملف الشخصي.
- حماية الدردشة بفاصل زمني لمنع السبام (`CHAT_COOLDOWN_SEC`) ونظام بلاغات وحظر.
