# توثيق الواجهة البرمجية المشتركة (Shared API)

عنوان الأساس: `https://YOUR_DOMAIN/api.php?action=<ACTION>`

## المصادقة
يُرسل التوكن في الترويسة: `Authorization: Bearer <TOKEN>` (أو عبر الكوكيز في المتصفح).

| الإجراء `action` | الطريقة | الوصف |
|---|---|---|
| `bootstrap` | GET | بيانات الرئيسية: الإعدادات، العداد التنازلي، المواد، الإعلانات، النصائح، أحدث الملازم |
| `auth_register` | POST | إنشاء حساب طالب جديد |
| `auth_login` | POST | تسجيل الدخول (يرجع `token` و `user`) |
| `auth_logout` | POST | تسجيل الخروج وإلغاء الجلسة |
| `auth_forgot` / `auth_reset` | POST | طلب رمز استعادة كلمة المرور وإعادة تعيينها |
| `profile_update` | POST | تحديث الاسم والنبذة والصورة الشخصية (Multipart أو JSON) |
| `stats` | GET | إحصائيات الطالب، سجل الامتحانات، الموضوعات الضعيفة، والأوسمة |
| `exam_generate` | POST | توليد امتحان (`islamic_arabic` للمدمج أو `subject_id` مستقل، `tmh` أو `wzr`) |
| `exam_submit` | POST | تسليم الإجابات والتصحيح التلقائي وحفظ النتيجة |
| `books` | GET | قائمة الكتب المنهجية السبعة مع روابط المعاينة والتحميل |
| `malazim_list` / `summaries_list` | GET | تصفح والبحث في الملازم والملخصات |
| `chat_messages` / `chat_send` | GET / POST | جلب الرسائل الجديدة وإرسال رسالة أو أمر بوت (`/اوامر`) |
| `chat_pin` / `chat_delete` / `chat_report` | POST | تثبيت أو حذف أو الإبلاغ عن رسالة |
| `notifications` / `notifications_read` | GET / POST | جلب الإشعارات وتحديدها كمقروءة |
| `admin_*` | GET / POST | نقاط تحكم المالك والمشرفين (تعديل موعد الامتحان، بنك الأسئلة، الملازم، البوت، النسخ الاحتياطي) |
