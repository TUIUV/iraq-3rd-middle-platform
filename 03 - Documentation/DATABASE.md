# توثيق قاعدة البيانات (Database Schema)

ملف الإنشاء لـ MySQL/MariaDB: `01 - Website/database/schema.sql`

## الجداول والعلاقات
1. `users`: الحسابات (`id`, `username`, `email`, `password_hash`, `full_name`, `avatar_url`, `role`, `permissions_json`, `is_banned`, `notification_prefs_json`).
2. `sessions`: جلسات الدخول المشتركة بين الويب و Flutter (`token`, `user_id`, `device_type`, `expires_at`).
3. `password_resets`: رموز استعادة كلمة المرور.
4. `subjects`: المواد الثمانية والكتب المنهجية (تحافظ على روابط Google Drive الأصلية + أنماط الدرجات الوزارية `exam_pattern_json`).
5. `questions`: بنك الأسئلة المركزي (`subject_id`, `chapter`, `topic`, `section`, `q_type`, `difficulty`, `prompt`, `options_json`, `correct_answer`, `explanation`, `keywords_json`, `marks`, `source_type` [`official`/`ai_pattern`], `exam_type` [`tmh`/`wzr`/`both`], `year`, `round_label`, `is_approved`).
6. `exam_attempts`: سجل محاولات الطلاب (`islamic_score`, `arabic_score`, `total_score`, `max_score`, `weak_topics_json`).
7. `malazim` & `summaries`: الملازم والملخصات المصنفة حسب المادة والفصل.
8. `chat_messages`, `chat_reports`, `bot_commands`: الدردشة الجماعية والبلاغات وأوامر البوت القابلة للتعديل.
9. `notifications`, `notification_reads`, `announcements`, `tips`, `site_settings` (تشمل `exam_date` القابل للتعديل من لوحة المالك).
