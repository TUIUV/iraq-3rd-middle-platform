<?php
/**
 * إعدادات الاتصال بقاعدة البيانات والنظام
 * يدعم MySQL/MariaDB (مثل استضافة InfinityFree) و SQLite تلقائياً للتشغيل المحلي والاختبار.
 */

// 1. وضع قاعدة البيانات: 'mysql' أو 'sqlite'
// عند الرفع على InfinityFree غيّر DB_DRIVER إلى 'mysql' وأدخل بيانات لوحة التحكم أدناه.
define('DB_DRIVER', getenv('DB_DRIVER') ?: 'sqlite');

// إعدادات MySQL (InfinityFree / استضافة خارجية)
define('DB_HOST', getenv('DB_HOST') ?: 'sqlXXX.infinityfree.com');
define('DB_NAME', getenv('DB_NAME') ?: 'if0_XXXXXXXX_iraq3edu');
define('DB_USER', getenv('DB_USER') ?: 'if0_XXXXXXXX');
define('DB_PASS', getenv('DB_PASS') ?: '');
define('DB_PORT', getenv('DB_PORT') ?: '3306');

// مسار SQLite عند التشغيل المحلي أو عدم توفر MySQL
define('SQLITE_PATH', __DIR__ . '/../database/platform.sqlite');

// إعدادات الأمان والرفع
define('UPLOAD_DIR', __DIR__ . '/../uploads');
define('MAX_UPLOAD_BYTES', 25 * 1024 * 1024); // 25 MB
define('SESSION_TTL_DAYS', 30);
define('CHAT_COOLDOWN_SEC', 3);

// حساب المالك الافتراضي عند التهيئة الأولى فقط (يجب تغيير كلمة المرور فوراً من لوحة التحكم)
define('DEFAULT_OWNER_USERNAME', 'owner');
define('DEFAULT_OWNER_EMAIL', 'owner@iraq3edu.local');
define('DEFAULT_OWNER_PASS', 'Owner@2027!');
