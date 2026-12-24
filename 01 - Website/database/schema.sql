-- ============================================================================
-- منصة طلاب الثالث المتوسط الخارجي في العراق — قاعدة البيانات الموحدة (MySQL / MariaDB)
-- متوافقة مع استضافة InfinityFree و phpMyAdmin
-- ============================================================================

SET NAMES utf8mb4;
SET FOREIGN_KEY_CHECKS = 0;

-- 1. جدول المستخدمين
CREATE TABLE IF NOT EXISTS `users` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `username` VARCHAR(60) NOT NULL,
  `email` VARCHAR(160) NOT NULL,
  `password_hash` VARCHAR(255) NOT NULL,
  `full_name` VARCHAR(120) NOT NULL,
  `avatar_url` VARCHAR(500) DEFAULT NULL,
  `role` ENUM('owner','moderator','student') NOT NULL DEFAULT 'student',
  `permissions_json` TEXT DEFAULT NULL,
  `is_banned` TINYINT(1) NOT NULL DEFAULT 0,
  `ban_reason` VARCHAR(255) DEFAULT NULL,
  `bio` VARCHAR(300) DEFAULT NULL,
  `notification_prefs_json` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  `last_seen` DATETIME DEFAULT NULL,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_username` (`username`),
  UNIQUE KEY `uniq_email` (`email`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 2. جدول الجلسات (مشترك بين الموقع وتطبيق Flutter)
CREATE TABLE IF NOT EXISTS `sessions` (
  `token` VARCHAR(128) NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `device_type` VARCHAR(40) DEFAULT 'web',
  `expires_at` DATETIME NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`token`),
  KEY `idx_sessions_user` (`user_id`),
  CONSTRAINT `fk_sessions_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 3. استعادة كلمة المرور
CREATE TABLE IF NOT EXISTS `password_resets` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `reset_code` VARCHAR(16) NOT NULL,
  `expires_at` DATETIME NOT NULL,
  `used` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_resets_user` (`user_id`),
  CONSTRAINT `fk_resets_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 4. جدول المواد والكتب الدراسية (المنهج العراقي)
CREATE TABLE IF NOT EXISTS `subjects` (
  `id` VARCHAR(32) NOT NULL,
  `name` VARCHAR(140) NOT NULL,
  `subtitle` VARCHAR(160) DEFAULT NULL,
  `edition_year` VARCHAR(32) DEFAULT '2025-2026',
  `cover_color` VARCHAR(32) DEFAULT '#0F766E',
  `book_url` VARCHAR(600) DEFAULT NULL,
  `download_url` VARCHAR(600) DEFAULT NULL,
  `book_url_2` VARCHAR(600) DEFAULT NULL,
  `download_url_2` VARCHAR(600) DEFAULT NULL,
  `chapters_json` TEXT NOT NULL,
  `exam_pattern_json` TEXT DEFAULT NULL,
  `sort_order` INT NOT NULL DEFAULT 0,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 5. بنك الأسئلة المركزي
CREATE TABLE IF NOT EXISTS `questions` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `legacy_id` VARCHAR(80) DEFAULT NULL,
  `subject_id` VARCHAR(32) NOT NULL,
  `chapter` INT NOT NULL DEFAULT 1,
  `topic` VARCHAR(180) NOT NULL DEFAULT '',
  `section` VARCHAR(100) NOT NULL DEFAULT '',
  `q_type` ENUM('mcq','tf','blank','def','explain','compare','list','problem','essay') NOT NULL DEFAULT 'mcq',
  `difficulty` ENUM('easy','medium','hard') NOT NULL DEFAULT 'medium',
  `prompt` TEXT NOT NULL,
  `options_json` TEXT DEFAULT NULL,
  `correct_answer` TEXT NOT NULL,
  `explanation` TEXT DEFAULT NULL,
  `keywords_json` TEXT DEFAULT NULL,
  `marks` INT NOT NULL DEFAULT 5,
  `source_type` ENUM('official','ai_pattern') NOT NULL DEFAULT 'official',
  `exam_type` ENUM('tmh','wzr','both') NOT NULL DEFAULT 'both',
  `year` INT DEFAULT NULL,
  `round_label` VARCHAR(32) DEFAULT NULL,
  `is_approved` TINYINT(1) NOT NULL DEFAULT 1,
  `is_important` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_q_subject` (`subject_id`, `exam_type`, `is_approved`),
  KEY `idx_q_chapter` (`subject_id`, `chapter`),
  CONSTRAINT `fk_q_subject` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 6. سجل محاولات الامتحانات والدرجات
CREATE TABLE IF NOT EXISTS `exam_attempts` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED NOT NULL,
  `subject_id` VARCHAR(32) NOT NULL,
  `exam_type` ENUM('tmh','wzr') NOT NULL DEFAULT 'wzr',
  `is_merged` TINYINT(1) NOT NULL DEFAULT 0,
  `islamic_score` DECIMAL(6,2) DEFAULT NULL,
  `arabic_score` DECIMAL(6,2) DEFAULT NULL,
  `total_score` DECIMAL(6,2) NOT NULL DEFAULT 0,
  `max_score` DECIMAL(6,2) NOT NULL DEFAULT 100,
  `duration_sec` INT NOT NULL DEFAULT 0,
  `time_spent_sec` INT NOT NULL DEFAULT 0,
  `answers_json` LONGTEXT DEFAULT NULL,
  `breakdown_json` LONGTEXT DEFAULT NULL,
  `weak_topics_json` TEXT DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_att_user` (`user_id`, `created_at`),
  CONSTRAINT `fk_att_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 7. الملازم الدراسية
CREATE TABLE IF NOT EXISTS `malazim` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `subject_id` VARCHAR(32) NOT NULL,
  `title` VARCHAR(200) NOT NULL,
  `teacher_name` VARCHAR(140) NOT NULL DEFAULT '',
  `description` TEXT DEFAULT NULL,
  `cover_url` VARCHAR(600) DEFAULT NULL,
  `file_url` VARCHAR(600) NOT NULL,
  `downloads` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_malazim_subj` (`subject_id`, `created_at`),
  CONSTRAINT `fk_malazim_subj` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 8. الملخصات الدراسية
CREATE TABLE IF NOT EXISTS `summaries` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `subject_id` VARCHAR(32) NOT NULL,
  `chapter` INT NOT NULL DEFAULT 1,
  `title` VARCHAR(200) NOT NULL,
  `description` TEXT DEFAULT NULL,
  `file_url` VARCHAR(600) NOT NULL,
  `downloads` INT UNSIGNED NOT NULL DEFAULT 0,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_sum_subj` (`subject_id`, `chapter`),
  CONSTRAINT `fk_sum_subj` FOREIGN KEY (`subject_id`) REFERENCES `subjects` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 9. الدردشة الطلابية الجماعية
CREATE TABLE IF NOT EXISTS `chat_messages` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL,
  `is_bot` TINYINT(1) NOT NULL DEFAULT 0,
  `reply_to_id` INT UNSIGNED DEFAULT NULL,
  `content` TEXT NOT NULL,
  `is_pinned` TINYINT(1) NOT NULL DEFAULT 0,
  `is_deleted` TINYINT(1) NOT NULL DEFAULT 0,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_chat_created` (`created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 10. بلاغات الدردشة
CREATE TABLE IF NOT EXISTS `chat_reports` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `message_id` INT UNSIGNED NOT NULL,
  `reporter_id` INT UNSIGNED NOT NULL,
  `reason` VARCHAR(300) NOT NULL,
  `status` ENUM('pending','resolved','dismissed') NOT NULL DEFAULT 'pending',
  `reviewed_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_rep_status` (`status`),
  CONSTRAINT `fk_rep_msg` FOREIGN KEY (`message_id`) REFERENCES `chat_messages` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 11. أوامر البوت التلقائي القابلة للتعديل من لوحة المالك
CREATE TABLE IF NOT EXISTS `bot_commands` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `command_trigger` VARCHAR(64) NOT NULL,
  `title` VARCHAR(120) NOT NULL,
  `response_text` TEXT NOT NULL,
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  UNIQUE KEY `uniq_cmd` (`command_trigger`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 12. الإشعارات المركزية
CREATE TABLE IF NOT EXISTS `notifications` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `user_id` INT UNSIGNED DEFAULT NULL COMMENT 'NULL يعني إشعار عام للجميع',
  `type` ENUM('malzama','book','exam','announcement','reminder','system') NOT NULL DEFAULT 'system',
  `title` VARCHAR(180) NOT NULL,
  `body` TEXT NOT NULL,
  `link_section` VARCHAR(64) DEFAULT 'home',
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`),
  KEY `idx_notif_user` (`user_id`, `created_at`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 13. تتبع قراءة الإشعارات لكل مستخدم
CREATE TABLE IF NOT EXISTS `notification_reads` (
  `notification_id` INT UNSIGNED NOT NULL,
  `user_id` INT UNSIGNED NOT NULL,
  `read_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`notification_id`, `user_id`),
  CONSTRAINT `fk_nread_notif` FOREIGN KEY (`notification_id`) REFERENCES `notifications` (`id`) ON DELETE CASCADE,
  CONSTRAINT `fk_nread_user` FOREIGN KEY (`user_id`) REFERENCES `users` (`id`) ON DELETE CASCADE
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 14. إعلانات الإدارة
CREATE TABLE IF NOT EXISTS `announcements` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `title` VARCHAR(180) NOT NULL,
  `body` TEXT NOT NULL,
  `priority` ENUM('normal','important','urgent') NOT NULL DEFAULT 'normal',
  `is_active` TINYINT(1) NOT NULL DEFAULT 1,
  `created_by` INT UNSIGNED DEFAULT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 15. النصائح الدراسية
CREATE TABLE IF NOT EXISTS `tips` (
  `id` INT UNSIGNED NOT NULL AUTO_INCREMENT,
  `category` VARCHAR(80) NOT NULL,
  `title` VARCHAR(180) NOT NULL,
  `body` TEXT NOT NULL,
  `created_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
  PRIMARY KEY (`id`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

-- 16. إعدادات المنصة العامة
CREATE TABLE IF NOT EXISTS `site_settings` (
  `setting_key` VARCHAR(80) NOT NULL,
  `setting_value` LONGTEXT NOT NULL,
  `updated_at` DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  PRIMARY KEY (`setting_key`)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

SET FOREIGN_KEY_CHECKS = 1;
