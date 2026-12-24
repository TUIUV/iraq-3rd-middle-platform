<?php
/**
 * ============================================================================
 *  الواجهة البرمجية الموحدة (Shared REST API)
 *  تخدم كلاً من:
 *   1) موقع الويب (Website)
 *   2) تطبيق الأندرويد الأصيل (Flutter App)
 * ============================================================================
 */

header('Access-Control-Allow-Origin: *');
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Authorization, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

require_once __DIR__ . '/api/db.php';
require_once __DIR__ . '/api/helpers.php';

try {
    $pdo = get_db();
} catch (Throwable $e) {
    send_json(['ok' => false, 'error' => 'خطأ في الاتصال بقاعدة البيانات: ' . $e->getMessage()], 500);
}

$action = trim((string)($_GET['action'] ?? 'ping'));

// ----------------------------------------------------------------------------
// 0. فحص الحالة
// ----------------------------------------------------------------------------
if ($action === 'ping') {
    send_json(['ok' => true, 'service' => 'iraq3edu-unified-api', 'driver' => DB_DRIVER, 'time' => date('c')]);
}

// ----------------------------------------------------------------------------
// 1. نقطة الانطلاق (Bootstrap) — الصفحة الرئيسية والبيانات العامة
// ----------------------------------------------------------------------------
if ($action === 'bootstrap') {
    $user = current_user($pdo);

    $settingsRows = $pdo->query("SELECT setting_key, setting_value FROM site_settings")->fetchAll();
    $settings = [];
    foreach ($settingsRows as $r) {
        $settings[$r['setting_key']] = $r['setting_value'];
    }

    $subjects = $pdo->query("SELECT * FROM subjects ORDER BY sort_order ASC")->fetchAll();
    foreach ($subjects as &$s) {
        $s['chapters'] = json_decode($s['chapters_json'] ?: '[]', true) ?: [];
        $s['exam_pattern'] = json_decode($s['exam_pattern_json'] ?: '{}', true) ?: [];
        unset($s['chapters_json'], $s['exam_pattern_json']);
    }

    $announcements = $pdo->query("SELECT id, title, body, priority, created_at FROM announcements WHERE is_active = 1 ORDER BY id DESC LIMIT 10")->fetchAll();
    $tips = $pdo->query("SELECT id, category, title, body, created_at FROM tips ORDER BY id DESC LIMIT 12")->fetchAll();
    $latestMalazim = $pdo->query(
        "SELECT m.*, s.name AS subject_name FROM malazim m LEFT JOIN subjects s ON s.id = m.subject_id ORDER BY m.id DESC LIMIT 6"
    )->fetchAll();
    $latestSummaries = $pdo->query(
        "SELECT sm.*, s.name AS subject_name FROM summaries sm LEFT JOIN subjects s ON s.id = sm.subject_id ORDER BY sm.id DESC LIMIT 6"
    )->fetchAll();

    $qStats = $pdo->query(
        "SELECT COUNT(*) AS total,
                SUM(CASE WHEN source_type='official' THEN 1 ELSE 0 END) AS official_count,
                SUM(CASE WHEN source_type='ai_pattern' THEN 1 ELSE 0 END) AS ai_count
         FROM questions WHERE is_approved = 1"
    )->fetch();

    $unreadCount = 0;
    if ($user) {
        $st = $pdo->prepare(
            "SELECT COUNT(*) FROM notifications n
             WHERE (n.user_id IS NULL OR n.user_id = ?)
               AND NOT EXISTS (SELECT 1 FROM notification_reads nr WHERE nr.notification_id = n.id AND nr.user_id = ?)"
        );
        $st->execute([$user['id'], $user['id']]);
        $unreadCount = (int)$st->fetchColumn();
    }

    $recentActivities = $pdo->query(
        "SELECT a.id, a.subject_id, a.exam_type, a.total_score, a.max_score, a.created_at, u.full_name, s.name AS subject_name
         FROM exam_attempts a
         JOIN users u ON u.id = a.user_id
         LEFT JOIN subjects s ON s.id = a.subject_id
         ORDER BY a.id DESC LIMIT 6"
    )->fetchAll();

    send_json([
        'ok' => true,
        'user' => $user,
        'settings' => $settings,
        'subjects' => $subjects,
        'announcements' => $announcements,
        'tips' => $tips,
        'latest_malazim' => $latestMalazim,
        'latest_summaries' => $latestSummaries,
        'question_stats' => $qStats,
        'unread_notifications' => $unreadCount,
        'recent_activities' => $recentActivities,
    ]);
}

// ----------------------------------------------------------------------------
// 2. نظام الحسابات والمصادقة
// ----------------------------------------------------------------------------
if ($action === 'auth_register') {
    $in = read_json_input();
    $username = trim((string)($in['username'] ?? ''));
    $email = trim((string)($in['email'] ?? ''));
    $fullName = trim((string)($in['full_name'] ?? ''));
    $password = (string)($in['password'] ?? '');
    $device = trim((string)($in['device_type'] ?? 'web'));

    if (mb_strlen($username, 'UTF-8') < 3 || !preg_match('/^[a-zA-Z0-9_.\-\x{0600}-\x{06FF}]+$/u', $username)) {
        send_json(['ok' => false, 'error' => 'اسم المستخدم يجب أن يكون 3 أحرف على الأقل بدون مسافات'], 400);
    }
    if (!filter_var($email, FILTER_VALIDATE_EMAIL)) {
        send_json(['ok' => false, 'error' => 'البريد الإلكتروني غير صالح'], 400);
    }
    if (mb_strlen($fullName, 'UTF-8') < 2) {
        send_json(['ok' => false, 'error' => 'يرجى كتابة الاسم الكامل'], 400);
    }
    if (strlen($password) < 6) {
        send_json(['ok' => false, 'error' => 'كلمة المرور يجب أن تكون 6 أحرف على الأقل'], 400);
    }

    $chk = $pdo->prepare("SELECT id FROM users WHERE username = ? OR email = ?");
    $chk->execute([$username, $email]);
    if ($chk->fetch()) {
        send_json(['ok' => false, 'error' => 'اسم المستخدم أو البريد الإلكتروني مسجل مسبقاً'], 409);
    }

    $prefs = json_encode(['malzama' => true, 'book' => true, 'exam' => true, 'announcement' => true, 'reminder' => true], JSON_UNESCAPED_UNICODE);
    $stmt = $pdo->prepare(
        "INSERT INTO users (username, email, password_hash, full_name, role, permissions_json, notification_prefs_json)
         VALUES (?, ?, ?, ?, 'student', '{}', ?)"
    );
    $stmt->execute([$username, $email, password_hash($password, PASSWORD_BCRYPT), $fullName, $prefs]);
    $userId = (int)$pdo->lastInsertId();

    $token = bin2hex(random_bytes(32));
    $exp = date('Y-m-d H:i:s', time() + SESSION_TTL_DAYS * 86400);
    $pdo->prepare("INSERT INTO sessions (token, user_id, device_type, expires_at) VALUES (?, ?, ?, ?)")
        ->execute([$token, $userId, $device, $exp]);

    // رسالة ترحيبية من البوت في الدردشة
    $pdo->prepare("INSERT INTO chat_messages (user_id, is_bot, content) VALUES (NULL, 1, ?)")
        ->execute(["أهلاً وسهلاً بالطالب الجديد ($fullName) في عائلة الثالث المتوسط الخارجي! نتمنى لك التوفيق والنجاح 🎓"]);

    setcookie('iraq3_token', $token, time() + SESSION_TTL_DAYS * 86400, '/', '', false, true);

    $userStmt = $pdo->prepare("SELECT id, username, email, full_name, avatar_url, role, bio, created_at FROM users WHERE id = ?");
    $userStmt->execute([$userId]);
    $u = $userStmt->fetch();
    $u['permissions'] = [];
    $u['notification_prefs'] = json_decode($prefs, true);

    send_json(['ok' => true, 'token' => $token, 'user' => $u], 201);
}

if ($action === 'auth_login') {
    $in = read_json_input();
    $login = trim((string)($in['login'] ?? ($in['username'] ?? '')));
    $password = (string)($in['password'] ?? '');
    $device = trim((string)($in['device_type'] ?? 'web'));

    if ($login === '' || $password === '') {
        send_json(['ok' => false, 'error' => 'يرجى إدخال اسم المستخدم وكلمة المرور'], 400);
    }

    $stmt = $pdo->prepare("SELECT * FROM users WHERE username = ? OR email = ? LIMIT 1");
    $stmt->execute([$login, $login]);
    $u = $stmt->fetch();
    if (!$u || !password_verify($password, $u['password_hash'])) {
        send_json(['ok' => false, 'error' => 'بيانات الدخول غير صحيحة'], 401);
    }
    if ((int)$u['is_banned'] === 1) {
        send_json(['ok' => false, 'error' => 'تم حظر هذا الحساب: ' . ($u['ban_reason'] ?: 'مخالفة القوانين')], 403);
    }

    $token = bin2hex(random_bytes(32));
    $exp = date('Y-m-d H:i:s', time() + SESSION_TTL_DAYS * 86400);
    $pdo->prepare("INSERT INTO sessions (token, user_id, device_type, expires_at) VALUES (?, ?, ?, ?)")
        ->execute([$token, $u['id'], $device, $exp]);

    setcookie('iraq3_token', $token, time() + SESSION_TTL_DAYS * 86400, '/', '', false, true);

    $u['permissions'] = json_decode($u['permissions_json'] ?: '{}', true) ?: [];
    $u['notification_prefs'] = json_decode($u['notification_prefs_json'] ?: '{}', true) ?: [];
    unset($u['password_hash'], $u['permissions_json'], $u['notification_prefs_json']);

    send_json(['ok' => true, 'token' => $token, 'user' => $u]);
}

if ($action === 'auth_logout') {
    $token = get_auth_token();
    if ($token !== '') {
        $pdo->prepare("DELETE FROM sessions WHERE token = ?")->execute([$token]);
    }
    setcookie('iraq3_token', '', time() - 3600, '/');
    send_json(['ok' => true]);
}

if ($action === 'auth_forgot') {
    $in = read_json_input();
    $email = trim((string)($in['email'] ?? ''));
    $stmt = $pdo->prepare("SELECT id, full_name FROM users WHERE email = ? LIMIT 1");
    $stmt->execute([$email]);
    $u = $stmt->fetch();
    if (!$u) {
        send_json(['ok' => false, 'error' => 'لا يوجد حساب مرتبط بهذا البريد الإلكتروني'], 404);
    }
    $code = strtoupper(bin2hex(random_bytes(3)));
    $exp = date('Y-m-d H:i:s', time() + 1800);
    $pdo->prepare("INSERT INTO password_resets (user_id, reset_code, expires_at) VALUES (?, ?, ?)")
        ->execute([$u['id'], $code, $exp]);
    send_json([
        'ok' => true,
        'message' => 'تم إنشاء رمز استعادة كلمة المرور بنجاح (صالح لمدة 30 دقيقة).',
        'demo_hint_code' => $code
    ]);
}

if ($action === 'auth_reset') {
    $in = read_json_input();
    $email = trim((string)($in['email'] ?? ''));
    $code = trim((string)($in['code'] ?? ''));
    $newPass = (string)($in['new_password'] ?? '');
    if (strlen($newPass) < 6) {
        send_json(['ok' => false, 'error' => 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل'], 400);
    }
    $stmt = $pdo->prepare(
        "SELECT pr.id, pr.user_id, pr.expires_at
         FROM password_resets pr
         JOIN users u ON u.id = pr.user_id
         WHERE u.email = ? AND pr.reset_code = ? AND pr.used = 0
         ORDER BY pr.id DESC LIMIT 1"
    );
    $stmt->execute([$email, $code]);
    $pr = $stmt->fetch();
    if (!$pr || strtotime($pr['expires_at']) < time()) {
        send_json(['ok' => false, 'error' => 'رمز الاستعادة غير صحيح أو منتهي الصلاحية'], 400);
    }
    $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?")->execute([password_hash($newPass, PASSWORD_BCRYPT), $pr['user_id']]);
    $pdo->prepare("UPDATE password_resets SET used = 1 WHERE id = ?")->execute([$pr['id']]);
    send_json(['ok' => true, 'message' => 'تم تحديث كلمة المرور بنجاح، يمكنك تسجيل الدخول الآن']);
}

// ----------------------------------------------------------------------------
// 3. الملف الشخصي والإحصائيات والإنجازات
// ----------------------------------------------------------------------------
if ($action === 'profile_update') {
    $user = require_auth($pdo);
    $in = read_json_input();

    $avatarPath = handle_file_upload('avatar', 'avatars', ['jpg', 'jpeg', 'png', 'webp']);
    $fullName = trim((string)($in['full_name'] ?? $user['full_name']));
    $bio = trim((string)($in['bio'] ?? ($user['bio'] ?? '')));
    $prefs = $in['notification_prefs'] ?? $user['notification_prefs'];
    if (is_string($prefs)) {
        $prefs = json_decode($prefs, true) ?: $user['notification_prefs'];
    }

    if (mb_strlen($fullName, 'UTF-8') < 2) {
        send_json(['ok' => false, 'error' => 'الاسم الكامل قصير جداً'], 400);
    }

    $newAvatar = $avatarPath ?: ($in['avatar_url'] ?? $user['avatar_url']);
    // ملاحظة أمنية: لا يتم تعديل role أو permissions أبداً من هنا
    $pdo->prepare("UPDATE users SET full_name = ?, bio = ?, avatar_url = ?, notification_prefs_json = ? WHERE id = ?")
        ->execute([$fullName, $bio, $newAvatar, json_encode($prefs, JSON_UNESCAPED_UNICODE), $user['id']]);

    $updated = current_user($pdo);
    send_json(['ok' => true, 'user' => $updated]);
}

if ($action === 'profile_password') {
    $user = require_auth($pdo);
    $in = read_json_input();
    $oldPass = (string)($in['old_password'] ?? '');
    $newPass = (string)($in['new_password'] ?? '');
    if (strlen($newPass) < 6) {
        send_json(['ok' => false, 'error' => 'كلمة المرور الجديدة يجب أن تكون 6 أحرف على الأقل'], 400);
    }
    $st = $pdo->prepare("SELECT password_hash FROM users WHERE id = ?");
    $st->execute([$user['id']]);
    $hash = (string)$st->fetchColumn();
    if (!password_verify($oldPass, $hash)) {
        send_json(['ok' => false, 'error' => 'كلمة المرور الحالية غير صحيحة'], 400);
    }
    $pdo->prepare("UPDATE users SET password_hash = ? WHERE id = ?")->execute([password_hash($newPass, PASSWORD_BCRYPT), $user['id']]);
    send_json(['ok' => true, 'message' => 'تم تغيير كلمة المرور بنجاح']);
}

if ($action === 'stats') {
    $user = require_auth($pdo);
    $stmt = $pdo->prepare(
        "SELECT a.*, s.name AS subject_name
         FROM exam_attempts a
         LEFT JOIN subjects s ON s.id = a.subject_id
         WHERE a.user_id = ?
         ORDER BY a.id DESC LIMIT 50"
    );
    $stmt->execute([$user['id']]);
    $attempts = $stmt->fetchAll();

    $totalExams = count($attempts);
    $bestScore = 0.0;
    $sumPct = 0.0;
    $subjectsPracticed = [];
    $weakTopicCounts = [];

    foreach ($attempts as &$a) {
        $pct = $a['max_score'] > 0 ? round(($a['total_score'] / $a['max_score']) * 100, 1) : 0.0;
        $a['percentage'] = $pct;
        if ($pct > $bestScore) $bestScore = $pct;
        $sumPct += $pct;
        $sName = $a['is_merged'] ? 'الإسلامية والعربية (مدمج)' : ($a['subject_name'] ?: $a['subject_id']);
        $a['display_subject'] = $sName;
        $subjectsPracticed[$sName] = ($subjectsPracticed[$sName] ?? 0) + 1;

        $wt = json_decode($a['weak_topics_json'] ?: '[]', true) ?: [];
        foreach ($wt as $topic) {
            $weakTopicCounts[$topic] = ($weakTopicCounts[$topic] ?? 0) + 1;
        }
        unset($a['answers_json'], $a['breakdown_json'], $a['weak_topics_json']);
    }

    arsort($weakTopicCounts);
    $avgScore = $totalExams > 0 ? round($sumPct / $totalExams, 1) : 0.0;

    $achievements = [];
    if ($totalExams >= 1) $achievements[] = ['id' => 'first_exam', 'title' => 'الانطلاقة الأولى', 'desc' => 'أكملت أول امتحان تدريبي'];
    if ($totalExams >= 5) $achievements[] = ['id' => 'five_exams', 'title' => 'مثابر متميز', 'desc' => 'أكملت 5 امتحانات تدريبية'];
    if ($bestScore >= 85) $achievements[] = ['id' => 'high_score', 'title' => 'تفوق وزاري', 'desc' => 'حققت درجة 85% فأكثر'];
    if (count($subjectsPracticed) >= 4) $achievements[] = ['id' => 'multi_subj', 'title' => 'شامل المواد', 'desc' => 'تدرّبت على 4 مواد أو أكثر'];

    send_json([
        'ok' => true,
        'summary' => [
            'total_exams' => $totalExams,
            'best_score' => $bestScore,
            'average_score' => $avgScore,
            'subjects_practiced' => $subjectsPracticed,
            'weak_topics' => array_slice(array_keys($weakTopicCounts), 0, 6),
            'achievements' => $achievements,
        ],
        'attempts' => $attempts
    ]);
}

// ----------------------------------------------------------------------------
// 4. قسم امتحني وبنك الأسئلة
// ----------------------------------------------------------------------------
if ($action === 'questions') {
    $subjectId = trim((string)($_GET['subject_id'] ?? ''));
    $examType = trim((string)($_GET['exam_type'] ?? ''));
    $sourceType = trim((string)($_GET['source_type'] ?? ''));
    $chapter = (int)($_GET['chapter'] ?? 0);

    $where = ["is_approved = 1"];
    $params = [];
    if ($subjectId !== '') {
        $where[] = "subject_id = ?";
        $params[] = $subjectId;
    }
    if ($examType === 'tmh' || $examType === 'wzr') {
        $where[] = "(exam_type = ? OR exam_type = 'both')";
        $params[] = $examType;
    }
    if ($sourceType === 'official' || $sourceType === 'ai_pattern') {
        $where[] = "source_type = ?";
        $params[] = $sourceType;
    }
    if ($chapter > 0) {
        $where[] = "chapter = ?";
        $params[] = $chapter;
    }

    $sql = "SELECT * FROM questions WHERE " . implode(' AND ', $where) . " ORDER BY chapter ASC, id ASC LIMIT 250";
    $st = $pdo->prepare($sql);
    $st->execute($params);
    $rows = $st->fetchAll();
    foreach ($rows as &$r) {
        $r['options'] = json_decode($r['options_json'] ?: '[]', true) ?: [];
        $r['keywords'] = json_decode($r['keywords_json'] ?: '[]', true) ?: [];
        unset($r['options_json'], $r['keywords_json']);
    }
    send_json(['ok' => true, 'questions' => $rows]);
}

if ($action === 'exam_generate') {
    $in = read_json_input();
    $subjectId = trim((string)($in['subject_id'] ?? 'islamic_arabic'));
    $examType = ($in['exam_type'] ?? 'wzr') === 'tmh' ? 'tmh' : 'wzr';
    $count = max(2, min(40, (int)($in['count'] ?? 10)));
    $chapters = is_array($in['chapters'] ?? null) ? array_map('intval', $in['chapters']) : [];
    $sourceFilter = trim((string)($in['source_type'] ?? 'all')); // all | official | ai_pattern

    $user = current_user($pdo);
    $recentQIds = [];
    if ($user) {
        $st = $pdo->prepare("SELECT breakdown_json FROM exam_attempts WHERE user_id = ? ORDER BY id DESC LIMIT 5");
        $st->execute([$user['id']]);
        foreach ($st->fetchAll() as $row) {
            $bd = json_decode($row['breakdown_json'] ?: '[]', true) ?: [];
            foreach ($bd as $item) {
                if (!empty($item['question_id'])) $recentQIds[] = (int)$item['question_id'];
            }
        }
    }

    $fetchForSubject = function (string $sid, int $limit) use ($pdo, $examType, $chapters, $sourceFilter, $recentQIds) {
        $where = ["is_approved = 1", "subject_id = ?", "(exam_type = ? OR exam_type = 'both')"];
        $params = [$sid, $examType];
        if (!empty($chapters)) {
            $ph = implode(',', array_fill(0, count($chapters), '?'));
            $where[] = "chapter IN ($ph)";
            foreach ($chapters as $c) $params[] = $c;
        }
        if ($sourceFilter === 'official' || $sourceFilter === 'ai_pattern') {
            $where[] = "source_type = ?";
            $params[] = $sourceFilter;
        }
        $st = $pdo->prepare("SELECT * FROM questions WHERE " . implode(' AND ', $where) . " ORDER BY chapter ASC, id ASC");
        $st->execute($params);
        $pool = $st->fetchAll();

        // فصل الأسئلة غير المكررة مؤخراً
        $fresh = array_values(array_filter($pool, fn($q) => !in_array((int)$q['id'], $recentQIds, true)));
        $used = array_values(array_filter($pool, fn($q) => in_array((int)$q['id'], $recentQIds, true)));
        shuffle($fresh);
        shuffle($used);
        $ordered = array_merge($fresh, $used);
        $picked = array_slice($ordered, 0, $limit);

        // إعادة ترتيب الأسئلة حسب الفصل والموضوع كما في الورقة الامتحانية
        usort($picked, fn($a, $b) => ($a['chapter'] <=> $b['chapter']) ?: ($a['id'] <=> $b['id']));

        foreach ($picked as &$q) {
            $q['options'] = json_decode($q['options_json'] ?: '[]', true) ?: [];
            unset($q['options_json'], $q['keywords_json'], $q['correct_answer'], $q['explanation']);
        }
        return $picked;
    };

    $isMerged = ($subjectId === 'islamic_arabic');
    if ($isMerged) {
        $islamicCount = max(2, (int)round($count * 0.35));
        $arabicCount = max(2, $count - $islamicCount);
        $qIsl = $fetchForSubject('islamic', $islamicCount);
        $qAr = $fetchForSubject('arabic', $arabicCount);
        $questions = array_merge($qIsl, $qAr);
    } else {
        $questions = $fetchForSubject($subjectId, $count);
    }

    if (count($questions) === 0) {
        send_json(['ok' => false, 'error' => 'لا توجد أسئلة مطابقة للفلاتر المختارة حالياً'], 404);
    }

    send_json([
        'ok' => true,
        'exam' => [
            'subject_id' => $subjectId,
            'is_merged' => $isMerged,
            'exam_type' => $examType,
            'duration_min' => max(10, (int)($in['duration_min'] ?? ($isMerged ? 60 : 45))),
            'questions' => $questions
        ]
    ]);
}

if ($action === 'exam_submit') {
    $user = require_auth($pdo);
    $in = read_json_input();
    $subjectId = trim((string)($in['subject_id'] ?? ''));
    $examType = ($in['exam_type'] ?? 'wzr') === 'tmh' ? 'tmh' : 'wzr';
    $isMerged = !empty($in['is_merged']) || $subjectId === 'islamic_arabic';
    $answers = is_array($in['answers'] ?? null) ? $in['answers'] : [];
    $durationSec = (int)($in['duration_sec'] ?? 0);
    $timeSpentSec = (int)($in['time_spent_sec'] ?? 0);

    $qIds = array_map('intval', array_keys($answers));
    if (!empty($in['question_ids']) && is_array($in['question_ids'])) {
        $qIds = array_unique(array_merge($qIds, array_map('intval', $in['question_ids'])));
    }
    if (empty($qIds)) {
        send_json(['ok' => false, 'error' => 'لا توجد أسئلة لتصحيحها'], 400);
    }

    $ph = implode(',', array_fill(0, count($qIds), '?'));
    $st = $pdo->prepare("SELECT * FROM questions WHERE id IN ($ph)");
    $st->execute($qIds);
    $qRows = [];
    foreach ($st->fetchAll() as $row) {
        $qRows[(int)$row['id']] = $row;
    }

    $totalScore = 0.0;
    $maxScore = 0.0;
    $islamicScore = 0.0;
    $islamicMax = 0.0;
    $arabicScore = 0.0;
    $arabicMax = 0.0;
    $breakdown = [];
    $weakTopics = [];

    foreach ($qIds as $qid) {
        if (!isset($qRows[$qid])) continue;
        $q = $qRows[$qid];
        $uAns = $answers[(string)$qid] ?? ($answers[$qid] ?? '');
        $res = grade_question_answer($q, $uAns);

        $totalScore += $res['earned'];
        $maxScore += $res['max'];

        if ($q['subject_id'] === 'islamic') {
            $islamicScore += $res['earned'];
            $islamicMax += $res['max'];
        } elseif ($q['subject_id'] === 'arabic') {
            $arabicScore += $res['earned'];
            $arabicMax += $res['max'];
        }

        if (!$res['is_correct'] && !empty($q['topic'])) {
            $weakTopics[] = $q['topic'];
        }

        $breakdown[] = [
            'question_id' => $qid,
            'subject_id' => $q['subject_id'],
            'prompt' => $q['prompt'],
            'q_type' => $q['q_type'],
            'source_type' => $q['source_type'],
            'user_answer' => $uAns,
            'correct_answer' => $q['correct_answer'],
            'explanation' => $q['explanation'],
            'earned' => $res['earned'],
            'max' => $res['max'],
            'is_correct' => $res['is_correct'],
            'status' => $res['status'],
        ];
    }

    $weakTopics = array_values(array_unique($weakTopics));

    $ins = $pdo->prepare(
        "INSERT INTO exam_attempts (user_id, subject_id, exam_type, is_merged, islamic_score, arabic_score, total_score, max_score, duration_sec, time_spent_sec, answers_json, breakdown_json, weak_topics_json)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)"
    );
    $ins->execute([
        $user['id'],
        $subjectId,
        $examType,
        $isMerged ? 1 : 0,
        $isMerged ? $islamicScore : null,
        $isMerged ? $arabicScore : null,
        $totalScore,
        $maxScore,
        $durationSec,
        $timeSpentSec,
        json_encode($answers, JSON_UNESCAPED_UNICODE),
        json_encode($breakdown, JSON_UNESCAPED_UNICODE),
        json_encode($weakTopics, JSON_UNESCAPED_UNICODE),
    ]);

    send_json([
        'ok' => true,
        'attempt_id' => (int)$pdo->lastInsertId(),
        'result' => [
            'is_merged' => $isMerged,
            'islamic_score' => $isMerged ? $islamicScore : null,
            'islamic_max' => $isMerged ? $islamicMax : null,
            'arabic_score' => $isMerged ? $arabicScore : null,
            'arabic_max' => $isMerged ? $arabicMax : null,
            'total_score' => $totalScore,
            'max_score' => $maxScore,
            'percentage' => $maxScore > 0 ? round(($totalScore / $maxScore) * 100, 1) : 0,
            'weak_topics' => $weakTopics,
            'breakdown' => $breakdown
        ]
    ]);
}

// ----------------------------------------------------------------------------
// 5. الكتب، الملازم، والملخصات
// ----------------------------------------------------------------------------
if ($action === 'books') {
    $q = trim((string)($_GET['q'] ?? ''));
    $subjects = $pdo->query("SELECT * FROM subjects ORDER BY sort_order ASC")->fetchAll();
    $out = [];
    foreach ($subjects as $s) {
        if ($q !== '' && mb_stripos($s['name'] . ' ' . $s['subtitle'], $q, 0, 'UTF-8') === false) {
            continue;
        }
        $s['chapters'] = json_decode($s['chapters_json'] ?: '[]', true) ?: [];
        unset($s['chapters_json'], $s['exam_pattern_json']);
        $out[] = $s;
    }
    send_json(['ok' => true, 'books' => $out]);
}

if ($action === 'malazim_list') {
    $subjectId = trim((string)($_GET['subject_id'] ?? ''));
    $q = trim((string)($_GET['q'] ?? ''));
    $where = ["1=1"];
    $params = [];
    if ($subjectId !== '') {
        $where[] = "m.subject_id = ?";
        $params[] = $subjectId;
    }
    if ($q !== '') {
        $where[] = "(m.title LIKE ? OR m.teacher_name LIKE ? OR m.description LIKE ?)";
        $params[] = "%$q%";
        $params[] = "%$q%";
        $params[] = "%$q%";
    }
    $st = $pdo->prepare(
        "SELECT m.*, s.name AS subject_name FROM malazim m
         LEFT JOIN subjects s ON s.id = m.subject_id
         WHERE " . implode(' AND ', $where) . " ORDER BY m.id DESC"
    );
    $st->execute($params);
    send_json(['ok' => true, 'malazim' => $st->fetchAll()]);
}

if ($action === 'malazim_download') {
    $in = read_json_input();
    $id = (int)($in['id'] ?? ($_GET['id'] ?? 0));
    if ($id > 0) {
        $pdo->prepare("UPDATE malazim SET downloads = downloads + 1 WHERE id = ?")->execute([$id]);
    }
    send_json(['ok' => true]);
}

if ($action === 'summaries_list') {
    $subjectId = trim((string)($_GET['subject_id'] ?? ''));
    $chapter = (int)($_GET['chapter'] ?? 0);
    $q = trim((string)($_GET['q'] ?? ''));
    $where = ["1=1"];
    $params = [];
    if ($subjectId !== '') {
        $where[] = "sm.subject_id = ?";
        $params[] = $subjectId;
    }
    if ($chapter > 0) {
        $where[] = "sm.chapter = ?";
        $params[] = $chapter;
    }
    if ($q !== '') {
        $where[] = "(sm.title LIKE ? OR sm.description LIKE ?)";
        $params[] = "%$q%";
        $params[] = "%$q%";
    }
    $st = $pdo->prepare(
        "SELECT sm.*, s.name AS subject_name FROM summaries sm
         LEFT JOIN subjects s ON s.id = sm.subject_id
         WHERE " . implode(' AND ', $where) . " ORDER BY sm.id DESC"
    );
    $st->execute($params);
    send_json(['ok' => true, 'summaries' => $st->fetchAll()]);
}

if ($action === 'summary_download') {
    $in = read_json_input();
    $id = (int)($in['id'] ?? ($_GET['id'] ?? 0));
    if ($id > 0) {
        $pdo->prepare("UPDATE summaries SET downloads = downloads + 1 WHERE id = ?")->execute([$id]);
    }
    send_json(['ok' => true]);
}

// ----------------------------------------------------------------------------
// 6. الدردشة الطلابية الجماعية + البوت التلقائي
// ----------------------------------------------------------------------------
if ($action === 'chat_messages') {
    $afterId = (int)($_GET['after_id'] ?? 0);
    $st = $pdo->prepare(
        "SELECT m.id, m.user_id, m.is_bot, m.reply_to_id, m.content, m.is_pinned, m.created_at,
                u.full_name AS user_name, u.username, u.avatar_url, u.role,
                rm.content AS reply_content, ru.full_name AS reply_user_name, rm.is_bot AS reply_is_bot
         FROM chat_messages m
         LEFT JOIN users u ON u.id = m.user_id
         LEFT JOIN chat_messages rm ON rm.id = m.reply_to_id
         LEFT JOIN users ru ON ru.id = rm.user_id
         WHERE m.is_deleted = 0 AND m.id > ?
         ORDER BY m.id ASC LIMIT 120"
    );
    $st->execute([$afterId]);
    $msgs = $st->fetchAll();

    $pinned = $pdo->query(
        "SELECT m.id, m.content, m.is_bot, u.full_name AS user_name
         FROM chat_messages m LEFT JOIN users u ON u.id = m.user_id
         WHERE m.is_deleted = 0 AND m.is_pinned = 1
         ORDER BY m.id DESC LIMIT 5"
    )->fetchAll();

    send_json(['ok' => true, 'messages' => $msgs, 'pinned' => $pinned]);
}

if ($action === 'chat_send') {
    $user = require_auth($pdo);
    $in = read_json_input();
    $content = trim((string)($in['content'] ?? ''));
    $replyToId = !empty($in['reply_to_id']) ? (int)$in['reply_to_id'] : null;

    if ($content === '' || mb_strlen($content, 'UTF-8') > 1500) {
        send_json(['ok' => false, 'error' => 'الرسالة فارغة أو تتجاوز الطول المسموح (1500 حرف)'], 400);
    }

    // منع السبام (فحص آخر رسالة للمستخدم)
    if ($user['role'] === 'student') {
        $last = $pdo->prepare("SELECT created_at FROM chat_messages WHERE user_id = ? ORDER BY id DESC LIMIT 1");
        $last->execute([$user['id']]);
        $lastTime = $last->fetchColumn();
        if ($lastTime && (time() - strtotime($lastTime)) < CHAT_COOLDOWN_SEC) {
            send_json(['ok' => false, 'error' => 'يرجى الانتظار بضع ثوانٍ بين الرسائل لمنع التكرار'], 429);
        }
    }

    $pdo->prepare("INSERT INTO chat_messages (user_id, is_bot, reply_to_id, content) VALUES (?, 0, ?, ?)")
        ->execute([$user['id'], $replyToId, $content]);
    $msgId = (int)$pdo->lastInsertId();

    // تفعيل البوت التلقائي عند كتابة أمر يبدأ بـ / أو أسئلة شائعة
    $botReply = null;
    if (strpos($content, '/') === 0) {
        $cmd = explode(' ', $content)[0];
        $st = $pdo->prepare("SELECT response_text FROM bot_commands WHERE command_trigger = ? AND is_active = 1 LIMIT 1");
        $st->execute([$cmd]);
        $botReply = $st->fetchColumn();
        if (!$botReply) {
            $botReply = "أمر غير معروف. اكتب /اوامر لعرض قائمة أوامر البوت المتاحة.";
        }
    } elseif (preg_match('/(متى الامتحان|موعد الامتحان|كم باقي)/u', $content)) {
        $st = $pdo->prepare("SELECT response_text FROM bot_commands WHERE command_trigger = '/موعد' AND is_active = 1 LIMIT 1");
        $st->execute();
        $botReply = $st->fetchColumn();
    }

    if ($botReply) {
        $pdo->prepare("INSERT INTO chat_messages (user_id, is_bot, reply_to_id, content) VALUES (NULL, 1, ?, ?)")
            ->execute([$msgId, $botReply]);
    }

    send_json(['ok' => true, 'message_id' => $msgId]);
}

if ($action === 'chat_pin') {
    $user = require_mod_or_owner($pdo, 'manage_chat');
    $in = read_json_input();
    $id = (int)($in['id'] ?? 0);
    $pin = !empty($in['pin']) ? 1 : 0;
    $pdo->prepare("UPDATE chat_messages SET is_pinned = ? WHERE id = ?")->execute([$pin, $id]);
    send_json(['ok' => true]);
}

if ($action === 'chat_delete') {
    $user = require_auth($pdo);
    $in = read_json_input();
    $id = (int)($in['id'] ?? 0);
    $st = $pdo->prepare("SELECT user_id FROM chat_messages WHERE id = ?");
    $st->execute([$id]);
    $ownerUid = $st->fetchColumn();
    if ($ownerUid === false) {
        send_json(['ok' => false, 'error' => 'الرسالة غير موجودة'], 404);
    }
    if ((int)$ownerUid !== (int)$user['id'] && !has_perm($user, 'delete_messages')) {
        send_json(['ok' => false, 'error' => 'ليس لديك صلاحية حذف هذه الرسالة'], 403);
    }
    $pdo->prepare("UPDATE chat_messages SET is_deleted = 1, is_pinned = 0 WHERE id = ?")->execute([$id]);
    send_json(['ok' => true]);
}

if ($action === 'chat_report') {
    $user = require_auth($pdo);
    $in = read_json_input();
    $msgId = (int)($in['message_id'] ?? 0);
    $reason = trim((string)($in['reason'] ?? 'محتوى مخالف'));
    if ($msgId <= 0) {
        send_json(['ok' => false, 'error' => 'معرف الرسالة غير صالح'], 400);
    }
    $pdo->prepare("INSERT INTO chat_reports (message_id, reporter_id, reason) VALUES (?, ?, ?)")
        ->execute([$msgId, $user['id'], $reason]);
    send_json(['ok' => true, 'message' => 'تم إرسال البلاغ للمشرفين بنجاح']);
}

// ----------------------------------------------------------------------------
// 7. الإشعارات
// ----------------------------------------------------------------------------
if ($action === 'notifications') {
    $user = current_user($pdo);
    if ($user) {
        $st = $pdo->prepare(
            "SELECT n.*, CASE WHEN nr.user_id IS NOT NULL THEN 1 ELSE 0 END AS is_read
             FROM notifications n
             LEFT JOIN notification_reads nr ON nr.notification_id = n.id AND nr.user_id = ?
             WHERE n.user_id IS NULL OR n.user_id = ?
             ORDER BY n.id DESC LIMIT 40"
        );
        $st->execute([$user['id'], $user['id']]);
        $rows = $st->fetchAll();
    } else {
        $rows = $pdo->query("SELECT *, 0 AS is_read FROM notifications WHERE user_id IS NULL ORDER BY id DESC LIMIT 15")->fetchAll();
    }
    send_json(['ok' => true, 'notifications' => $rows]);
}

if ($action === 'notifications_read') {
    $user = require_auth($pdo);
    $in = read_json_input();
    $id = (int)($in['id'] ?? 0);
    if ($id > 0) {
        $pdo->prepare("INSERT OR IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)")->execute([$id, $user['id']]);
    } else {
        $ids = $pdo->prepare("SELECT id FROM notifications WHERE user_id IS NULL OR user_id = ?");
        $ids->execute([$user['id']]);
        $ins = $pdo->prepare("INSERT OR IGNORE INTO notification_reads (notification_id, user_id) VALUES (?, ?)");
        foreach ($ids->fetchAll() as $r) {
            try { $ins->execute([$r['id'], $user['id']]); } catch (Throwable $e) {}
        }
    }
    send_json(['ok' => true]);
}

// ----------------------------------------------------------------------------
// 8. لوحة تحكم المالك والمشرفين
// ----------------------------------------------------------------------------
if ($action === 'admin_overview') {
    $user = require_mod_or_owner($pdo, 'manage_chat');
    $counts = [
        'users' => (int)$pdo->query("SELECT COUNT(*) FROM users")->fetchColumn(),
        'questions' => (int)$pdo->query("SELECT COUNT(*) FROM questions")->fetchColumn(),
        'exams_taken' => (int)$pdo->query("SELECT COUNT(*) FROM exam_attempts")->fetchColumn(),
        'malazim' => (int)$pdo->query("SELECT COUNT(*) FROM malazim")->fetchColumn(),
        'summaries' => (int)$pdo->query("SELECT COUNT(*) FROM summaries")->fetchColumn(),
        'pending_reports' => (int)$pdo->query("SELECT COUNT(*) FROM chat_reports WHERE status = 'pending'")->fetchColumn(),
    ];
    send_json(['ok' => true, 'counts' => $counts]);
}

if ($action === 'admin_users') {
    require_mod_or_owner($pdo, 'manage_chat');
    $users = $pdo->query("SELECT id, username, email, full_name, avatar_url, role, permissions_json, is_banned, ban_reason, created_at, last_seen FROM users ORDER BY id DESC")->fetchAll();
    foreach ($users as &$u) {
        $u['permissions'] = json_decode($u['permissions_json'] ?: '{}', true) ?: [];
        unset($u['permissions_json']);
    }
    send_json(['ok' => true, 'users' => $users]);
}

if ($action === 'admin_user_update') {
    $actor = require_auth($pdo);
    $in = read_json_input();
    $targetId = (int)($in['user_id'] ?? 0);
    if ($targetId <= 0) send_json(['ok' => false, 'error' => 'معرف المستخدم غير صالح'], 400);

    // حظر / فك حظر متاح للمشرف والمالك
    if (isset($in['is_banned'])) {
        if (!has_perm($actor, 'manage_chat')) send_json(['ok' => false, 'error' => 'غير مصرح'], 403);
        $pdo->prepare("UPDATE users SET is_banned = ?, ban_reason = ? WHERE id = ? AND role != 'owner'")
            ->execute([!empty($in['is_banned']) ? 1 : 0, trim((string)($in['ban_reason'] ?? '')), $targetId]);
    }

    // تغيير الصلاحيات والرتبة للمالك فقط
    if (isset($in['role']) || isset($in['permissions'])) {
        if ($actor['role'] !== 'owner') send_json(['ok' => false, 'error' => 'تعيين المشرفين والصلاحيات للمالك فقط'], 403);
        $role = in_array($in['role'] ?? 'student', ['student', 'moderator'], true) ? $in['role'] : 'student';
        $perms = json_encode($in['permissions'] ?? [], JSON_UNESCAPED_UNICODE);
        $pdo->prepare("UPDATE users SET role = ?, permissions_json = ? WHERE id = ? AND role != 'owner'")
            ->execute([$role, $perms, $targetId]);
    }
    send_json(['ok' => true]);
}

if ($action === 'admin_reports') {
    require_mod_or_owner($pdo, 'review_reports');
    $reports = $pdo->query(
        "SELECT r.*, m.content AS message_content, m.user_id AS offending_user_id,
                ou.full_name AS offending_user_name, ru.full_name AS reporter_name
         FROM chat_reports r
         JOIN chat_messages m ON m.id = r.message_id
         LEFT JOIN users ou ON ou.id = m.user_id
         LEFT JOIN users ru ON ru.id = r.reporter_id
         ORDER BY r.id DESC LIMIT 60"
    )->fetchAll();
    send_json(['ok' => true, 'reports' => $reports]);
}

if ($action === 'admin_report_resolve') {
    $actor = require_mod_or_owner($pdo, 'review_reports');
    $in = read_json_input();
    $id = (int)($in['id'] ?? 0);
    $status = in_array($in['status'] ?? 'resolved', ['resolved', 'dismissed'], true) ? $in['status'] : 'resolved';
    $deleteMsg = !empty($in['delete_message']);
    $pdo->prepare("UPDATE chat_reports SET status = ?, reviewed_by = ? WHERE id = ?")->execute([$status, $actor['id'], $id]);
    if ($deleteMsg) {
        $msgId = (int)$pdo->query("SELECT message_id FROM chat_reports WHERE id = " . $id)->fetchColumn();
        if ($msgId > 0) $pdo->prepare("UPDATE chat_messages SET is_deleted = 1 WHERE id = ?")->execute([$msgId]);
    }
    send_json(['ok' => true]);
}

if ($action === 'admin_settings_save') {
    require_owner($pdo);
    $in = read_json_input();
    $st = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON CONFLICT(setting_key) DO UPDATE SET setting_value = excluded.setting_value");
    if (DB_DRIVER === 'mysql') {
        $st = $pdo->prepare("INSERT INTO site_settings (setting_key, setting_value) VALUES (?, ?) ON DUPLICATE KEY UPDATE setting_value = VALUES(setting_value)");
    }
    $allowedKeys = ['platform_name', 'platform_tagline', 'exam_date', 'exam_date_label', 'welcome_message', 'chat_spam_cooldown'];
    foreach ($allowedKeys as $k) {
        if (isset($in[$k])) {
            $st->execute([$k, trim((string)$in[$k])]);
        }
    }
    send_json(['ok' => true]);
}

if ($action === 'book_save') {
    $owner = require_owner($pdo);
    $in = read_json_input();
    $id = trim((string)($in['id'] ?? ''));
    $name = trim((string)($in['name'] ?? ''));
    if ($id === '' || $name === '') send_json(['ok' => false, 'error' => 'المعرف والاسم مطلوبان'], 400);
    $chapters = json_encode($in['chapters'] ?? ['الفصل الأول'], JSON_UNESCAPED_UNICODE);

    $chk = $pdo->prepare("SELECT id FROM subjects WHERE id = ?");
    $chk->execute([$id]);
    if ($chk->fetch()) {
        $pdo->prepare("UPDATE subjects SET name=?, subtitle=?, edition_year=?, book_url=?, download_url=?, book_url_2=?, download_url_2=?, chapters_json=? WHERE id=?")
            ->execute([$name, $in['subtitle'] ?? '', $in['edition_year'] ?? '2025-2026', $in['book_url'] ?? '', $in['download_url'] ?? '', $in['book_url_2'] ?? null, $in['download_url_2'] ?? null, $chapters, $id]);
    } else {
        $pdo->prepare("INSERT INTO subjects (id, name, subtitle, edition_year, book_url, download_url, book_url_2, download_url_2, chapters_json, sort_order) VALUES (?,?,?,?,?,?,?,?,?,99)")
            ->execute([$id, $name, $in['subtitle'] ?? '', $in['edition_year'] ?? '2025-2026', $in['book_url'] ?? '', $in['download_url'] ?? '', $in['book_url_2'] ?? null, $in['download_url_2'] ?? null, $chapters]);
    }
    $pdo->prepare("INSERT INTO notifications (user_id, type, title, body, link_section) VALUES (NULL, 'book', ?, ?, 'books')")
        ->execute(["تحديث كتاب: $name", "تم تحديث أو إضافة كتاب ($name) في مكتبة الكتب الدراسية."]);
    send_json(['ok' => true]);
}

if ($action === 'book_delete') {
    require_owner($pdo);
    $in = read_json_input();
    $pdo->prepare("DELETE FROM subjects WHERE id = ?")->execute([trim((string)($in['id'] ?? ''))]);
    send_json(['ok' => true]);
}

if ($action === 'question_save') {
    $owner = require_owner($pdo);
    $in = read_json_input();
    $id = (int)($in['id'] ?? 0);
    $subjectId = trim((string)($in['subject_id'] ?? ''));
    $prompt = trim((string)($in['prompt'] ?? ''));
    $correct = trim((string)($in['correct_answer'] ?? ''));
    if ($subjectId === '' || $prompt === '' || $correct === '') {
        send_json(['ok' => false, 'error' => 'المادة ونص السؤال والإجابة الصحيحة مطلوبة'], 400);
    }
    $optionsJson = isset($in['options']) ? json_encode($in['options'], JSON_UNESCAPED_UNICODE) : null;
    $keywordsJson = isset($in['keywords']) ? json_encode($in['keywords'], JSON_UNESCAPED_UNICODE) : '[]';

    if ($id > 0) {
        $pdo->prepare(
            "UPDATE questions SET subject_id=?, chapter=?, topic=?, section=?, q_type=?, difficulty=?, prompt=?, options_json=?, correct_answer=?, explanation=?, keywords_json=?, marks=?, source_type=?, exam_type=?, year=?, round_label=?, is_approved=? WHERE id=?"
        )->execute([
            $subjectId, (int)($in['chapter'] ?? 1), trim((string)($in['topic'] ?? '')), trim((string)($in['section'] ?? '')),
            $in['q_type'] ?? 'mcq', $in['difficulty'] ?? 'medium', $prompt, $optionsJson, $correct,
            trim((string)($in['explanation'] ?? '')), $keywordsJson, (int)($in['marks'] ?? 5),
            $in['source_type'] ?? 'official', $in['exam_type'] ?? 'both',
            !empty($in['year']) ? (int)$in['year'] : null, trim((string)($in['round_label'] ?? '')),
            isset($in['is_approved']) ? (int)$in['is_approved'] : 1, $id
        ]);
    } else {
        $pdo->prepare(
            "INSERT INTO questions (subject_id, chapter, topic, section, q_type, difficulty, prompt, options_json, correct_answer, explanation, keywords_json, marks, source_type, exam_type, year, round_label, is_approved, created_by)
             VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)"
        )->execute([
            $subjectId, (int)($in['chapter'] ?? 1), trim((string)($in['topic'] ?? '')), trim((string)($in['section'] ?? '')),
            $in['q_type'] ?? 'mcq', $in['difficulty'] ?? 'medium', $prompt, $optionsJson, $correct,
            trim((string)($in['explanation'] ?? '')), $keywordsJson, (int)($in['marks'] ?? 5),
            $in['source_type'] ?? 'official', $in['exam_type'] ?? 'both',
            !empty($in['year']) ? (int)$in['year'] : null, trim((string)($in['round_label'] ?? '')),
            1, $owner['id']
        ]);
    }
    send_json(['ok' => true]);
}

if ($action === 'question_delete') {
    require_owner($pdo);
    $in = read_json_input();
    $pdo->prepare("DELETE FROM questions WHERE id = ?")->execute([(int)($in['id'] ?? 0)]);
    send_json(['ok' => true]);
}

if ($action === 'malazim_save') {
    $owner = require_owner($pdo);
    $in = read_json_input();
    $pdfPath = handle_file_upload('file', 'malazim', ['pdf']);
    $coverPath = handle_file_upload('cover', 'malazim', ['jpg', 'jpeg', 'png', 'webp']);

    $subjectId = trim((string)($in['subject_id'] ?? ''));
    $title = trim((string)($in['title'] ?? ''));
    $teacher = trim((string)($in['teacher_name'] ?? ''));
    $desc = trim((string)($in['description'] ?? ''));
    $fileUrl = $pdfPath ?: trim((string)($in['file_url'] ?? ''));
    $coverUrl = $coverPath ?: trim((string)($in['cover_url'] ?? ''));

    if ($subjectId === '' || $title === '' || $fileUrl === '') {
        send_json(['ok' => false, 'error' => 'المادة وعنوان الملزمة وملف PDF مطلوبة'], 400);
    }

    $id = (int)($in['id'] ?? 0);
    if ($id > 0) {
        $pdo->prepare("UPDATE malazim SET subject_id=?, title=?, teacher_name=?, description=?, cover_url=?, file_url=? WHERE id=?")
            ->execute([$subjectId, $title, $teacher, $desc, $coverUrl, $fileUrl, $id]);
    } else {
        $pdo->prepare("INSERT INTO malazim (subject_id, title, teacher_name, description, cover_url, file_url, created_by) VALUES (?,?,?,?,?,?,?)")
            ->execute([$subjectId, $title, $teacher, $desc, $coverUrl, $fileUrl, $owner['id']]);
        $pdo->prepare("INSERT INTO notifications (user_id, type, title, body, link_section) VALUES (NULL, 'malzama', ?, ?, 'malazim')")
            ->execute(["ملزمة جديدة: $title", "تمت إضافة ملزمة ($title) للأستاذ $teacher في قسم الملازم."]);
    }
    send_json(['ok' => true]);
}

if ($action === 'malazim_delete') {
    require_owner($pdo);
    $in = read_json_input();
    $pdo->prepare("DELETE FROM malazim WHERE id = ?")->execute([(int)($in['id'] ?? 0)]);
    send_json(['ok' => true]);
}

if ($action === 'summary_save') {
    $owner = require_owner($pdo);
    $in = read_json_input();
    $pdfPath = handle_file_upload('file', 'summaries', ['pdf']);
    $subjectId = trim((string)($in['subject_id'] ?? ''));
    $chapter = (int)($in['chapter'] ?? 1);
    $title = trim((string)($in['title'] ?? ''));
    $desc = trim((string)($in['description'] ?? ''));
    $fileUrl = $pdfPath ?: trim((string)($in['file_url'] ?? ''));
    if ($subjectId === '' || $title === '' || $fileUrl === '') {
        send_json(['ok' => false, 'error' => 'المادة والعنوان وملف PDF مطلوبة'], 400);
    }
    $pdo->prepare("INSERT INTO summaries (subject_id, chapter, title, description, file_url, created_by) VALUES (?,?,?,?,?,?)")
        ->execute([$subjectId, $chapter, $title, $desc, $fileUrl, $owner['id']]);
    send_json(['ok' => true]);
}

if ($action === 'summary_delete') {
    require_owner($pdo);
    $in = read_json_input();
    $pdo->prepare("DELETE FROM summaries WHERE id = ?")->execute([(int)($in['id'] ?? 0)]);
    send_json(['ok' => true]);
}

if ($action === 'bot_commands') {
    $rows = $pdo->query("SELECT * FROM bot_commands ORDER BY id ASC")->fetchAll();
    send_json(['ok' => true, 'commands' => $rows]);
}

if ($action === 'bot_command_save') {
    require_owner($pdo);
    $in = read_json_input();
    $trigger = trim((string)($in['command_trigger'] ?? ''));
    $title = trim((string)($in['title'] ?? ''));
    $resp = trim((string)($in['response_text'] ?? ''));
    if ($trigger === '' || $resp === '') send_json(['ok' => false, 'error' => 'الأمر والرد مطلوبان'], 400);
    if ($trigger[0] !== '/') $trigger = '/' . $trigger;
    $id = (int)($in['id'] ?? 0);
    if ($id > 0) {
        $pdo->prepare("UPDATE bot_commands SET command_trigger=?, title=?, response_text=?, is_active=? WHERE id=?")
            ->execute([$trigger, $title, $resp, isset($in['is_active']) ? (int)$in['is_active'] : 1, $id]);
    } else {
        $pdo->prepare("INSERT INTO bot_commands (command_trigger, title, response_text, is_active) VALUES (?,?,?,1)")
            ->execute([$trigger, $title, $resp]);
    }
    send_json(['ok' => true]);
}

if ($action === 'admin_announcement_save') {
    $owner = require_owner($pdo);
    $in = read_json_input();
    $title = trim((string)($in['title'] ?? ''));
    $body = trim((string)($in['body'] ?? ''));
    $prio = in_array($in['priority'] ?? 'normal', ['normal', 'important', 'urgent'], true) ? $in['priority'] : 'normal';
    if ($title === '' || $body === '') send_json(['ok' => false, 'error' => 'العنوان والمحتوى مطلوبان'], 400);
    $pdo->prepare("INSERT INTO announcements (title, body, priority, is_active, created_by) VALUES (?,?,?,1,?)")
        ->execute([$title, $body, $prio, $owner['id']]);
    $pdo->prepare("INSERT INTO notifications (user_id, type, title, body, link_section) VALUES (NULL, 'announcement', ?, ?, 'home')")
        ->execute([$title, $body]);
    send_json(['ok' => true]);
}

if ($action === 'admin_tip_save') {
    require_owner($pdo);
    $in = read_json_input();
    $cat = trim((string)($in['category'] ?? 'عام'));
    $title = trim((string)($in['title'] ?? ''));
    $body = trim((string)($in['body'] ?? ''));
    if ($title === '' || $body === '') send_json(['ok' => false, 'error' => 'العنوان والنص مطلوبان'], 400);
    $pdo->prepare("INSERT INTO tips (category, title, body) VALUES (?,?,?)")->execute([$cat, $title, $body]);
    send_json(['ok' => true]);
}

if ($action === 'admin_announcement_delete') {
    require_owner($pdo);
    $in = read_json_input();
    $pdo->prepare("DELETE FROM announcements WHERE id = ?")->execute([(int)($in['id'] ?? 0)]);
    send_json(['ok' => true]);
}

if ($action === 'admin_tip_delete') {
    require_owner($pdo);
    $in = read_json_input();
    $pdo->prepare("DELETE FROM tips WHERE id = ?")->execute([(int)($in['id'] ?? 0)]);
    send_json(['ok' => true]);
}

if ($action === 'admin_backup') {
    require_owner($pdo);
    $backup = [
        'exported_at' => date('c'),
        'settings' => $pdo->query("SELECT * FROM site_settings")->fetchAll(),
        'subjects' => $pdo->query("SELECT * FROM subjects")->fetchAll(),
        'questions' => $pdo->query("SELECT * FROM questions")->fetchAll(),
        'malazim' => $pdo->query("SELECT * FROM malazim")->fetchAll(),
        'summaries' => $pdo->query("SELECT * FROM summaries")->fetchAll(),
        'tips' => $pdo->query("SELECT * FROM tips")->fetchAll(),
        'announcements' => $pdo->query("SELECT * FROM announcements")->fetchAll(),
        'bot_commands' => $pdo->query("SELECT * FROM bot_commands")->fetchAll(),
    ];
    send_json(['ok' => true, 'backup' => $backup]);
}

if ($action === 'admin_import_legacy') {
    $owner = require_owner($pdo);
    $in = read_json_input();
    $imported = ['questions' => 0, 'tips' => 0];
    if (!empty($in['questions']) && is_array($in['questions'])) {
        $insQ = $pdo->prepare(
            "INSERT INTO questions (legacy_id, subject_id, chapter, topic, q_type, prompt, correct_answer, keywords_json, marks, source_type, exam_type, created_by)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?, 5, 'ai_pattern', 'both', ?)"
        );
        foreach ($in['questions'] as $q) {
            if (empty($q['subjectId']) || empty($q['prompt']) || empty($q['answer'])) continue;
            $insQ->execute([
                $q['id'] ?? null, $q['subjectId'], (int)($q['chapter'] ?? 1),
                $q['topic'] ?? '', $q['type'] ?? 'def', $q['prompt'], $q['answer'],
                json_encode($q['keywords'] ?? [], JSON_UNESCAPED_UNICODE), $owner['id']
            ]);
            $imported['questions']++;
        }
    }
    if (!empty($in['tips']) && is_array($in['tips'])) {
        $insT = $pdo->prepare("INSERT INTO tips (category, title, body) VALUES (?, ?, ?)");
        foreach ($in['tips'] as $t) {
            if (empty($t['title']) || empty($t['body'])) continue;
            $insT->execute([$t['category'] ?? 'عام', $t['title'], $t['body']]);
            $imported['tips']++;
        }
    }
    send_json(['ok' => true, 'imported' => $imported]);
}

send_json(['ok' => false, 'error' => 'إجراء غير معروف: ' . $action], 404);
