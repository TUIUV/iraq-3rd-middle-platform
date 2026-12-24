<?php
/**
 * دوال مساعدة موحدة للمصادقة، الصلاحيات، التصحيح التلقائي، ورفع الملفات
 */

function send_json($data, int $code = 200): void
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('X-Content-Type-Options: nosniff');
    echo json_encode($data, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function read_json_input(): array
{
    $raw = file_get_contents('php://input');
    if (!$raw) {
        return $_POST ?: [];
    }
    $decoded = json_decode($raw, true);
    return is_array($decoded) ? $decoded : ($_POST ?: []);
}

function get_auth_token(): string
{
    $hdr = $_SERVER['HTTP_AUTHORIZATION'] ?? ($_SERVER['REDIRECT_HTTP_AUTHORIZATION'] ?? '');
    if (preg_match('/Bearer\s+([A-Za-z0-9._-]+)/i', $hdr, $m)) {
        return $m[1];
    }
    if (!empty($_COOKIE['iraq3_token'])) {
        return preg_replace('/[^A-Za-z0-9._-]/', '', (string)$_COOKIE['iraq3_token']);
    }
    if (!empty($_GET['token'])) {
        return preg_replace('/[^A-Za-z0-9._-]/', '', (string)$_GET['token']);
    }
    return '';
}

function current_user(PDO $pdo): ?array
{
    $token = get_auth_token();
    if ($token === '') {
        return null;
    }
    $stmt = $pdo->prepare(
        "SELECT u.id, u.username, u.email, u.full_name, u.avatar_url, u.role, u.permissions_json,
                u.is_banned, u.ban_reason, u.bio, u.notification_prefs_json, u.created_at, u.last_seen,
                s.expires_at
         FROM sessions s
         JOIN users u ON u.id = s.user_id
         WHERE s.token = ?"
    );
    $stmt->execute([$token]);
    $row = $stmt->fetch();
    if (!$row) {
        return null;
    }
    if (strtotime($row['expires_at']) < time()) {
        $pdo->prepare("DELETE FROM sessions WHERE token = ?")->execute([$token]);
        return null;
    }
    if ((int)$row['is_banned'] === 1) {
        return null;
    }
    $pdo->prepare("UPDATE users SET last_seen = CURRENT_TIMESTAMP WHERE id = ?")->execute([$row['id']]);
    $row['permissions'] = json_decode($row['permissions_json'] ?: '{}', true) ?: [];
    $row['notification_prefs'] = json_decode($row['notification_prefs_json'] ?: '{}', true) ?: [];
    unset($row['permissions_json'], $row['notification_prefs_json'], $row['expires_at']);
    return $row;
}

function require_auth(PDO $pdo): array
{
    $user = current_user($pdo);
    if (!$user) {
        send_json(['ok' => false, 'error' => 'يرجى تسجيل الدخول أولاً'], 401);
    }
    return $user;
}

function has_perm(array $user, string $perm): bool
{
    if ($user['role'] === 'owner') {
        return true;
    }
    if ($user['role'] === 'moderator') {
        return !empty($user['permissions'][$perm]);
    }
    return false;
}

function require_owner(PDO $pdo): array
{
    $user = require_auth($pdo);
    if ($user['role'] !== 'owner') {
        send_json(['ok' => false, 'error' => 'هذه الصلاحية مخصصة لمالك المنصة فقط'], 403);
    }
    return $user;
}

function require_mod_or_owner(PDO $pdo, string $perm = 'manage_chat'): array
{
    $user = require_auth($pdo);
    if (!has_perm($user, $perm)) {
        send_json(['ok' => false, 'error' => 'ليس لديك صلاحية تنفيذ هذا الإجراء'], 403);
    }
    return $user;
}

function normalize_arabic_text(string $text): string
{
    $text = trim($text);
    // إزالة التشكيل
    $text = preg_replace('/[\x{064B}-\x{065F}\x{0670}]/u', '', $text);
    $text = str_replace(['أ', 'إ', 'آ'], 'ا', $text);
    $text = str_replace('ة', 'ه', $text);
    $text = str_replace('ى', 'ي', $text);
    $text = mb_strtolower($text, 'UTF-8');
    $text = preg_replace('/[^\p{L}\p{N}\s\-\/\.]/u', ' ', $text);
    $text = preg_replace('/\s+/u', ' ', $text);
    return trim($text);
}

/**
 * محرك التصحيح الذكي للأسئلة الموضوعية والمقالية
 */
function grade_question_answer(array $q, $userAnswer): array
{
    $maxMarks = (float)($q['marks'] ?? 5);
    $qType = $q['q_type'] ?? 'mcq';
    $correct = (string)($q['correct_answer'] ?? '');
    $uStr = trim((string)$userAnswer);

    if ($uStr === '') {
        return ['earned' => 0.0, 'max' => $maxMarks, 'is_correct' => false, 'status' => 'unanswered'];
    }

    if ($qType === 'mcq' || $qType === 'tf') {
        $ok = normalize_arabic_text($uStr) === normalize_arabic_text($correct);
        return [
            'earned' => $ok ? $maxMarks : 0.0,
            'max' => $maxMarks,
            'is_correct' => $ok,
            'status' => $ok ? 'correct' : 'wrong'
        ];
    }

    if ($qType === 'blank') {
        $normU = normalize_arabic_text($uStr);
        $normC = normalize_arabic_text($correct);
        $keywords = json_decode($q['keywords_json'] ?: '[]', true) ?: [];
        if ($normU === $normC) {
            return ['earned' => $maxMarks, 'max' => $maxMarks, 'is_correct' => true, 'status' => 'correct'];
        }
        $matched = 0;
        foreach ($keywords as $kw) {
            if (mb_stripos($normU, normalize_arabic_text((string)$kw), 0, 'UTF-8') !== false) {
                $matched++;
            }
        }
        if (count($keywords) > 0 && $matched > 0) {
            $ratio = min(1.0, $matched / count($keywords));
            $earned = round($maxMarks * $ratio, 1);
            return [
                'earned' => $earned,
                'max' => $maxMarks,
                'is_correct' => $ratio >= 0.7,
                'status' => $ratio >= 0.7 ? 'correct' : 'partial'
            ];
        }
        return ['earned' => 0.0, 'max' => $maxMarks, 'is_correct' => false, 'status' => 'wrong'];
    }

    // أسئلة التعاريف والتعاليل والمقارنات والتعداد والمسائل
    $normU = normalize_arabic_text($uStr);
    $keywords = json_decode($q['keywords_json'] ?: '[]', true) ?: [];
    if (count($keywords) > 0) {
        $hits = 0;
        foreach ($keywords as $kw) {
            $nkw = normalize_arabic_text((string)$kw);
            if ($nkw !== '' && mb_stripos($normU, $nkw, 0, 'UTF-8') !== false) {
                $hits++;
            }
        }
        $ratio = $hits / count($keywords);
        $earned = round($maxMarks * min(1.0, $ratio), 1);
        return [
            'earned' => $earned,
            'max' => $maxMarks,
            'is_correct' => $ratio >= 0.6,
            'status' => $ratio >= 0.6 ? 'correct' : ($earned > 0 ? 'partial' : 'wrong')
        ];
    }

    // مقارنة تشابه الكلمات عند عدم وجود كلمات مفتاحية
    $cWords = array_unique(array_filter(explode(' ', normalize_arabic_text($correct)), fn($w) => mb_strlen($w, 'UTF-8') > 2));
    if (count($cWords) === 0) {
        return ['earned' => 0.0, 'max' => $maxMarks, 'is_correct' => false, 'status' => 'wrong'];
    }
    $hits = 0;
    foreach ($cWords as $w) {
        if (mb_stripos($normU, $w, 0, 'UTF-8') !== false) {
            $hits++;
        }
    }
    $ratio = min(1.0, ($hits / count($cWords)) * 1.4);
    $earned = round($maxMarks * $ratio, 1);
    return [
        'earned' => $earned,
        'max' => $maxMarks,
        'is_correct' => $ratio >= 0.55,
        'status' => $ratio >= 0.55 ? 'correct' : ($earned > 0 ? 'partial' : 'wrong')
    ];
}

function handle_file_upload(string $fieldName, string $subFolder, array $allowedExts): ?string
{
    if (empty($_FILES[$fieldName]) || $_FILES[$fieldName]['error'] === UPLOAD_ERR_NO_FILE) {
        return null;
    }
    $f = $_FILES[$fieldName];
    if ($f['error'] !== UPLOAD_ERR_OK) {
        send_json(['ok' => false, 'error' => 'فشل رفع الملف (رمز ' . $f['error'] . ')'], 400);
    }
    if ($f['size'] > MAX_UPLOAD_BYTES) {
        send_json(['ok' => false, 'error' => 'حجم الملف يتجاوز الحد المسموح (25MB)'], 400);
    }
    $ext = strtolower(pathinfo($f['name'], PATHINFO_EXTENSION));
    if (!in_array($ext, $allowedExts, true)) {
        send_json(['ok' => false, 'error' => 'صيغة الملف غير مدعومة'], 400);
    }
    $destDir = UPLOAD_DIR . '/' . $subFolder;
    if (!is_dir($destDir)) {
        @mkdir($destDir, 0775, true);
    }
    $safeName = bin2hex(random_bytes(10)) . '.' . $ext;
    $destPath = $destDir . '/' . $safeName;
    if (!move_uploaded_file($f['tmp_name'], $destPath)) {
        send_json(['ok' => false, 'error' => 'تعذر حفظ الملف المرفوع'], 500);
    }
    return 'uploads/' . $subFolder . '/' . $safeName;
}
