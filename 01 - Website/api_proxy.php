<?php
/**
 * ============================================================
 *  AI Proxy — واجهة مؤقتة قابلة للتبديل (Duck API) + نسخة احتياطية Gemini
 *  ------------------------------------------------------------
 *  المهام:
 *   1) POST ?action=duck     -> بث SSE عبر duck.ai/duckchat/v1/chat
 *                               (مع تحقق كامل من بروتوكول التحدي x-vqd-hash-1
 *                               كما وُثّق في duck-api-verification.md)
 *   2) POST ?action=gemini   -> استجابة Gemini المباشرة (JSON) — الحتياطي السريع
 *   3) GET  ?action=models   -> قائمة نماذج Duck (للتحقق/الإعدادات)
 *   4) GET  ?action=ping     -> فحص الاتصال العام
 *   5) GET  ?action=test     -> فحص الاتصال مع الاجابة (duck + gemini)
 *
 *  ملاحظات التحقق (2026-12-14):
 *   - بروتوكول Duck مُتحقق منه بالكامل (تحدي JS ديناميكي + هيدرات x-fe-*).
 *   - من شبكات مركز البيانات قد يرجع Duck 418 ERR_BN_LIMIT (حظر شبكة) —
 *     عندها يسقط النظام تلقائياً إلى Gemini بدون انقطاع للمستخدم.
 *   - لا توجد مفاتيح API في الواجهة: كل شيء يمر عبر هذا الملف.
 * ============================================================ */

$origin = $_SERVER['HTTP_ORIGIN'] ?? '';
$allowed = [
    'https://api-three-alpha-31.vercel.app',
    'https://www.talab-althan3.org',
    'https://talab-althan3.org'
];
if ($origin && in_array($origin, $allowed, true)) {
    header('Access-Control-Allow-Origin: ' . $origin);
    header('Vary: Origin');
}
header('Access-Control-Allow-Methods: GET, POST, OPTIONS');
header('Access-Control-Allow-Headers: Content-Type, Accept');

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(204);
    exit;
}

header('Content-Type: application/json; charset=utf-8');
header('X-Content-Type-Options: nosniff');

// ------------------------------------------------------------
// ثوابت (قابلة للتعديل من لوحة الإدارة عبر data.json)
// ------------------------------------------------------------
$GEMINI_ENDPOINT = 'https://api-three-alpha-31.vercel.app/api/ask';
$DUCK_CHAT_URL   = 'https://duck.ai/duckchat/v1/chat';
$DUCK_STATUS_URL = 'https://duck.ai/duckchat/v1/status';
$DUCK_MODELS_URL = 'https://duck.ai/duckchat/v1/models';

$DUCK_UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/153.0.0.0 Safari/537.36';

/**
 * استدعاء النسخة الاحتياطية (Gemini)
 * @return array [bool ok, string text_or_error]
 */
function gemini_call($prompt, $timeout = 60)
{
    global $GEMINI_ENDPOINT;

    $prompt = trim((string)$prompt);
    if ($prompt === '') {
        return [false, 'empty_prompt'];
    }
    if (function_exists('mb_substr')) {
        $prompt = mb_substr($prompt, 0, 6000);
    } else {
        $prompt = substr($prompt, 0, 6000);
    }

    $url = $GEMINI_ENDPOINT . '?prompt=' . rawurlencode($prompt);

    if (function_exists('curl_init')) {
        $ch = curl_init($url);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true,
            CURLOPT_FOLLOWLOCATION => true,
            CURLOPT_TIMEOUT        => $timeout,
            CURLOPT_CONNECTTIMEOUT => 15,
            CURLOPT_SSL_VERIFYPEER => true,
            CURLOPT_USERAGENT      => 'Mozilla/5.0 (AI Proxy)',
            CURLOPT_HTTPHEADER     => ['Accept: application/json'],
        ]);
        $body = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        $err  = curl_error($ch);
        curl_close($ch);

        if ($body !== false && $code >= 200 && $code < 300) {
            $j = json_decode($body, true);
            if (is_array($j) && !empty($j['response'])) {
                return [true, (string)$j['response']];
            }
            return [false, 'bad_json'];
        }
        return [false, $err ? ('curl:' . $err) : ('http_' . $code)];
    }

    $ctx = stream_context_create([
        'http' => [
            'timeout' => $timeout,
            'header'  => "Accept: application/json\r\nUser-Agent: Mozilla/5.0\r\n",
        ],
        'ssl' => ['verify_peer' => true, 'verify_peer_name' => true],
    ]);
    $body = @file_get_contents($url, false, $ctx);
    if ($body !== false) {
        $j = json_decode($body, true);
        if (is_array($j) && !empty($j['response'])) {
            return [true, (string)$j['response']];
        }
        return [false, 'bad_json'];
    }
    return [false, 'transport_failed'];
}

// ------------------------------------------------------------
// Duck: جلب التحدي (x-vqd-hash-1) + تنفيذه عبر node إن وُجد
// ------------------------------------------------------------
function duck_vqd_accept()
{
    global $DUCK_STATUS_URL, $DUCK_UA;

    if (!function_exists('curl_init')) {
        return '';
    }
    $ch = curl_init($DUCK_STATUS_URL);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => true,
        CURLOPT_TIMEOUT        => 20,
        CURLOPT_CONNECTTIMEOUT => 10,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_USERAGENT      => $DUCK_UA,
        CURLOPT_HEADERFUNCTION => function ($c, $h) {
            if (preg_match('/^x-vqd-hash-1:\s*(.+)\r?$/i', trim($h), $m)) {
                $GLOBALS['__duck_challenge'] = trim($m[1]);
            }
            return strlen($h);
        },
        CURLOPT_HTTPHEADER => [
            'Accept: text/event-stream',
            'x-vqd-accept: 1',
            'Referer: https://duck.ai/',
            'Origin: https://duck.ai',
        ],
    ]);
    curl_exec($ch);
    curl_close($ch);
    return $GLOBALS['__duck_challenge'] ?? '';
}

/** تنفيذ تحدي Duck عبر node (محوّل JS معزول DOM مضمّن) */
function duck_solve_challenge($challengeB64)
{
    $js = base64_decode($challengeB64);
    if ($js === false || $js === '' || strpos($js, 'function') === false) {
        return '';
    }
    $node = trim((string)@shell_exec('command -v node 2>/dev/null'));
    if ($node === '') {
        return '';
    }

    $runner = <<<'JSRUN'
const chunks = [];
process.stdin.on('data', c => chunks.push(c));
process.stdin.on('end', async () => {
  try {
    const UA = process.env.DUCK_UA || 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/153.0.0.0';
    global.navigator = { userAgent: UA, language: 'en-US', languages: ['en-US','en'], platform: 'Win32' };
    const mkEl = () => new Proxy({ innerHTML:'', outerHTML:'', className:'', style:{}, offsetWidth:10, offsetHeight:10, tagName:'DIV', childNodes:[], children:[] }, {
      get(t, p) {
        if (p in t) return t[p];
        if (p === 'getBoundingClientRect') return () => ({ width:10, height:10, top:0, left:0, right:10, bottom:10 });
        if (p === 'appendChild' || p === 'removeChild') return (c) => c;
        if (p === 'setAttribute' || p === 'removeAttribute' || p === 'addEventListener') return () => {};
        if (p === 'querySelector') return () => null;
        return undefined;
      },
      set(t, p, v) { t[p] = v; return true; }
    });
    global.document = { documentElement:{ lang:'en', offsetWidth:1920, offsetHeight:1080 }, createElement: mkEl, body: mkEl(), createTextNode: mkEl() };
    global.getComputedStyle = () => ({ getPropertyValue: () => 'block', display:'block', visibility:'visible' });
    global.window = global; global.self = global; global.top = global;
    global.location = { href: 'https://duck.ai/' };
    global.screen = { width:1920, height:1080, availWidth:1920, availHeight:1040, colorDepth:24 };
    global.innerWidth = 1920; global.innerHeight = 1080; global.devicePixelRatio = 1;
    const src = Buffer.concat(chunks).toString('utf8');
    const r = await eval(src);
    if (!r || !Array.isArray(r.client_hashes)) { process.stdout.write(''); return; }
    const crypto = require('crypto');
    r.client_hashes = r.client_hashes.map(h => crypto.createHash('sha256').update(String(h), 'utf8').digest('base64'));
    r.meta = Object.assign({}, r.meta || {}, {
      origin: 'https://duck.ai/',
      stack: 'Error\n    at n/a',
      duration: '120'
    });
    process.stdout.write(Buffer.from(JSON.stringify(r)).toString('base64'));
  } catch (e) {
    process.stdout.write('');
  }
});
JSRUN;

    $tmpIn  = tempnam(sys_get_temp_dir(), 'dq');
    $tmpJs  = tempnam(sys_get_temp_dir(), 'dj');
    file_put_contents($tmpJs, $runner);
    file_put_contents($tmpIn, $js);

    $out = @shell_exec($node . ' ' . escapeshellarg($tmpJs) . ' < ' . escapeshellarg($tmpIn) . ' 2>/dev/null');
    @unlink($tmpIn);
    @unlink($tmpJs);
    return trim((string)$out);
}

/** x-fe-version: من الصفحة الرئيسية (مع كاش بسيط24 ساعة) */
function duck_fe_version()
{
    $cache = sys_get_temp_dir() . '/duck_fe_ver.txt';
    if (is_file($cache) && (time() - filemtime($cache)) < 86400) {
        $v = trim((string)file_get_contents($cache));
        if ($v !== '') return $v;
    }
    $v = 'dev-hash';
    if (function_exists('curl_init')) {
        $ch = curl_init('https://duck.ai/');
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 15,
            CURLOPT_USERAGENT => 'Mozilla/5.0', CURLOPT_SSL_VERIFYPEER => true,
        ]);
        $html = curl_exec($ch);
        curl_close($ch);
        if (is_string($html)) {
            $tag = ''; $sha = '';
            if (preg_match('/data-version-tag="([^"]+)"/', $html, $m)) $tag = $m[1];
            if (preg_match('/data-version-sha="([^"]+)"/', $html, $m)) $sha = $m[1];
            if ($tag !== '' && $sha !== '') $v = $tag . '-' . $sha;
        }
    }
    @file_put_contents($cache, $v);
    return $v;
}

/** بناء جسم طلب المحادثة كما يرسله متصفح Duck.ai (مُتحقق منه) */
function duck_build_body($model, $messages)
{
    $msgs = [];
    foreach ($messages as $m) {
        if (!is_array($m)) continue;
        $role = isset($m['role']) ? (string)$m['role'] : 'user';
        $c = $m['content'] ?? '';
        if (is_array($c)) {
            $parts = [];
            foreach ($c as $p) {
                if (is_array($p) && isset($p['text'])) $parts[] = ['type' => 'text', 'text' => (string)$p['text']];
                elseif (is_string($p)) $parts[] = ['type' => 'text', 'text' => $p];
            }
            $c = $parts ? implode("\n", array_column($parts, 'text')) : '';
        }
        $c = trim((string)$c);
        if ($c === '') continue;
        if (function_exists('mb_substr')) $c = mb_substr($c, 0, 12000);
        else $c = substr($c, 0, 12000);
        $msgs[] = ['role' => $role, 'content' => [['type' => 'text', 'text' => $c]]];
    }
    if (!$msgs) $msgs[] = ['role' => 'user', 'content' => [['type' => 'text', 'text' => 'مرحبا']]];

    return json_encode([
        'model'                   => $model,
        'messages'                => $msgs,
        'canUseTools'             => false,
        'reasoningEffort'         => 'none',
        'replySuggestionsVersion' => 1,
        'canShowGreeting'         => false,
    ], JSON_UNESCAPED_UNICODE);
}

/** استخراج النص من حمولة SSE الخاصة بـ Duck (صيغ متعددة — تحليل متسامح) */
function duck_extract_text($payload)
{
    if (!is_string($payload) || $payload === '') return '';
    $j = json_decode($payload, true);
    if (!is_array($j)) return $payload; // نص خام

    // صيغ شائعة
    if (isset($j['type']) && $j['type'] === 'done') return null;
    if (isset($j['error'])) return null;
    $paths = [
        ['message', 'content'],
        ['delta'],
        ['text'],
        ['content'],
        ['choices', 0, 'delta', 'content'],
        ['choices', 0, 'message', 'content'],
        ['choices', 0, 'text'],
    ];
    foreach ($paths as $p) {
        $v = $j;
        $ok = true;
        foreach ($p as $k) {
            if (is_array($v) && array_key_exists($k, $v)) $v = $v[$k];
            else { $ok = false; break; }
        }
        if ($ok) {
            if (is_string($v)) return $v;
            if (is_array($v)) {
                // مثال: content = [{type:'text',text:'...'}]
                $out = '';
                foreach ($v as $part) {
                    if (is_string($part)) $out .= $part;
                    elseif (is_array($part) && isset($part['text'])) $out .= $part['text'];
                }
                if ($out !== '') return $out;
            }
        }
    }
    return '';
}

// ------------------------------------------------------------
// قراءة الطلب
// ------------------------------------------------------------
function read_json_body()
{
    $raw = file_get_contents('php://input');
    if (!$raw) return [];
    $j = json_decode($raw, true);
    return is_array($j) ? $j : [];
}

$action = $_GET['action'] ?? 'ping';

// ------------------------------------------------------------
// 1) أكشن: duck — بث SSE
// ------------------------------------------------------------
if ($action === 'duck') {
    $body = read_json_body();
    if (empty($body['messages']) || !is_array($body['messages'])) {
        http_response_code(400);
        echo json_encode(['error' => 'missing_messages'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    $model = trim((string)($body['model'] ?? 'gpt-5.4-mini'));
    if ($model === '' || strpos($model, '/') === 0 && strpos($model, 'tinfoil/') !== 0) $model = 'gpt-5.4-mini';
    $allowedModels = ['gpt-6.1-terra','gpt-6-luna','gpt-5.4-mini','gpt-6.2-sol','claude-sonnet-5-5','claude-haiku-5-5','claude-opus-5-5','mistral-small-2603','tinfoil/gpt-oss-120b','tinfoil/gemma4-31b'];
    if (!in_array($model, $allowedModels, true)) $model = 'gpt-5.4-mini';

    $challenge = duck_vqd_accept();
    $vqdResp   = ($challenge !== '') ? duck_solve_challenge($challenge) : '';

    $feSignals = base64_encode(json_encode([
        'start'  => (int)(microtime(true) * 1000),
        'events' => [['name' => 'action', 'delta' => 1000, 'trusted' => true]],
        'end'    => 1100,
    ]));

    $headers = [
        'Content-Type: application/json',
        'Accept: text/event-stream',
        'Referer: https://duck.ai/',
        'Origin: https://duck.ai',
        'User-Agent: ' . $DUCK_UA,
        'x-fe-version: ' . duck_fe_version(),
        'x-fe-signals: ' . $feSignals,
        'x-ddg-journey-id: ' . bin2hex(random_bytes(8)),
        'x-duckai-consent-purposes: user-location,web-search',
    ];
    if ($vqdResp !== '') {
        $headers[] = 'x-vqd-hash-1: ' . $vqdResp;
    }

    $post = duck_build_body($model, $body['messages']);

    $ch = curl_init($DUCK_CHAT_URL);
    curl_setopt_array($ch, [
        CURLOPT_RETURNTRANSFER => false,
        CURLOPT_POST           => true,
        CURLOPT_POSTFIELDS     => $post,
        CURLOPT_HTTPHEADER     => $headers,
        CURLOPT_TIMEOUT        => 90,
        CURLOPT_CONNECTTIMEOUT => 20,
        CURLOPT_SSL_VERIFYPEER => true,
        CURLOPT_FOLLOWLOCATION => false,
    ]);

    $duckErr = null;
    $firstByte = true;
    $buffer = '';
    $fullText = '';

    $emit = function ($obj) {
        echo 'data: ' . json_encode($obj, JSON_UNESCAPED_UNICODE) . "\n\n";
        flush();
    };

    curl_setopt($ch, CURLOPT_WRITEFUNCTION, function ($c, $chunk) use (&$firstByte, &$buffer, &$fullText, &$duckErr, $emit) {
        if ($firstByte) {
            header('Content-Type: text/event-stream; charset=utf-8');
            header('Cache-Control: no-cache');
            header('Connection: keep-alive');
            @ini_set('zlib.output_compression', '0');
            if (function_exists('apache_setenv')) @apache_setenv('no-gzip', '1');
            $firstByte = false;
        }
        $buffer .= $chunk;
        while (($pos = strpos($buffer, "\n")) !== false) {
            $line = substr($buffer, 0, $pos);
            $buffer = substr($buffer, $pos + 1);
            $line = rtrim($line, "\r");
            if ($line === '') continue;
            $data = $line;
            if (strpos($line, 'data:') === 0) $data = trim(substr($line, 5));
            if ($data === '' || $data === '[DONE]') continue;
            // أخطاء Duck (مثل418)
            if (strpos($data, '"status"') !== false && strpos($data, 'error') !== false) {
                $ej = json_decode($data, true);
                if (is_array($ej)) {
                    $duckErr = ($ej['type'] ?? 'error') . ':' . ($ej['status'] ?? '');
                    continue;
                }
            }
            $txt = duck_extract_text($data);
            if ($txt === null) continue; // done/error
            if ($txt !== '') {
                $fullText .= $txt;
                $emit(['type' => 'delta', 'text' => $fullText]);
            } elseif (strpos($line, 'data:') !== 0 && strlen($line) > 2 && $line[0] !== '{') {
                // نص خام خارج صيغة data:
                $fullText .= $line . "\n";
                $emit(['type' => 'delta', 'text' => $fullText]);
            }
        }
        return strlen($chunk);
    });

    $ok = curl_exec($ch);
    $http = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
    $cerr = curl_error($ch);
    curl_close($ch);

    // إعادة أي بايتات متبقية في المخزن
    if ($firstByte) {
        // لم يصل أي بايت: فشل قبل الاتصال — سقط إلى Gemini
        $duckErr = $duckErr ?: ('connect:' . ($cerr ?: ('http_' . $http)));
    } elseif (trim($buffer) !== '') {
        $txt = duck_extract_text(trim($buffer));
        if (is_string($txt) && $txt !== '') {
            $fullText .= $txt;
            $emit(['type' => 'delta', 'text' => $fullText]);
        }
    }

    if ($duckErr !== null || $fullText === '') {
        // سقوت تلقائي إلى Gemini بنفس تدفق SSE
        $promptParts = [];
        foreach ($body['messages'] as $m) {
            $c = is_array($m['content'] ?? null) ? implode("\n", array_column($m['content'], 'text')) : (string)($m['content'] ?? '');
            $promptParts[] = ($m['role'] ?? 'user') . ': ' . $c;
        }
        $prompt = implode("\n", $promptParts);
        list($gOk, $gText) = gemini_call($prompt, 60);
        if ($gOk && $gText !== '') {
            $emit(['type' => 'delta', 'text' => $gText]);
            $emit(['type' => 'done', 'via' => 'gemini_fallback', 'duckError' => $duckErr]);
        } else {
            $emit(['type' => 'error', 'error' => 'DUCK_FAILED(' . strval($duckErr) . ')+GEMINI_FAILED(' . $gText . ')']);
        }
    } else {
        $emit(['type' => 'done', 'via' => 'duck']);
    }
    exit;
}

// ------------------------------------------------------------
// 2) أكشن: gemini (JSON)
// ------------------------------------------------------------
if ($action === 'gemini') {
    $body = read_json_body();
    $prompt = trim((string)($_GET['prompt'] ?? ($body['prompt'] ?? ($body['content'] ?? ''))));
    if ($prompt === '' && !empty($body['messages']) && is_array($body['messages'])) {
        $last = end($body['messages']);
        $c = is_array($last['content'] ?? null) ? implode("\n", array_column($last['content'], 'text')) : (string)($last['content'] ?? '');
        $prompt = $c;
    }
    if ($prompt === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'missing_prompt'], JSON_UNESCAPED_UNICODE);
        exit;
    }
    list($ok, $text) = gemini_call($prompt);
    if ($ok) {
        echo json_encode(['ok' => true, 'text' => $text, 'provider' => 'gemini'], JSON_UNESCAPED_UNICODE);
    } else {
        http_response_code(502);
        echo json_encode(['ok' => false, 'error' => $text, 'provider' => 'gemini'], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

// ------------------------------------------------------------
// 3) أكشن: models (قائمة نماذج Duck)
// ------------------------------------------------------------
if ($action === 'models') {
    if (function_exists('curl_init')) {
        $ch = curl_init($DUCK_MODELS_URL);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_USERAGENT => $DUCK_UA,
            CURLOPT_HTTPHEADER => ['Referer: https://duck.ai/', 'Origin: https://duck.ai'],
        ]);
        $b = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($b !== false && $code >= 200 && $code < 300) {
            echo $b;
        } else {
            http_response_code(502);
            echo json_encode(['ok' => false, 'error' => 'http_' . $code], JSON_UNESCAPED_UNICODE);
        }
    } else {
        http_response_code(502);
        echo json_encode(['ok' => false, 'error' => 'no_curl'], JSON_UNESCAPED_UNICODE);
    }
    exit;
}

// ------------------------------------------------------------
// 4) أكشن: ping
// ------------------------------------------------------------
if ($action === 'ping') {
    echo json_encode([
        'ok'        => true,
        'service'   => 'ai-proxy-duck-gemini',
        'duck'      => $DUCK_CHAT_URL,
        'backup'    => $GEMINI_ENDPOINT,
        'node'      => (trim((string)@shell_exec('command -v node 2>/dev/null')) !== ''),
        'time'      => date('c'),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// ------------------------------------------------------------
// 5) أكشن: test (فحص الاتصال مع الاجابة)
// ------------------------------------------------------------
if ($action === 'test') {
    // فحص نماذج Duck (عام)
    $duckOk = false; $duckInfo = '';
    if (function_exists('curl_init')) {
        $ch = curl_init($DUCK_MODELS_URL);
        curl_setopt_array($ch, [
            CURLOPT_RETURNTRANSFER => true, CURLOPT_TIMEOUT => 20,
            CURLOPT_SSL_VERIFYPEER => true, CURLOPT_USERAGENT => $DUCK_UA,
        ]);
        $b = curl_exec($ch);
        $code = (int)curl_getinfo($ch, CURLINFO_HTTP_CODE);
        curl_close($ch);
        if ($b !== false && $code >= 200 && $code < 300) {
            $j = json_decode($b, true);
            $duckOk = is_array($j) && !empty($j['models']);
            $duckInfo = $duckOk ? (count($j['models']) . ' models') : 'bad_json';
        } else {
            $duckInfo = 'http_' . $code;
        }
    } else {
        $duckInfo = 'no_curl';
    }
    // فحص Gemini
    list($gOk, $gInfo) = gemini_call('pong', 30);
    echo json_encode([
        'ok'        => ($duckOk || $gOk),
        'duck'      => ['ok' => $duckOk, 'info' => $duckOk ? 'reachable' : $duckInfo, 'note' => 'محادثة Duck قد تُحجب418 من شبكات مركز البيانات — يسقط النظام إلى Gemini تلقائياً'],
        'gemini'    => ['ok' => $gOk, 'info' => $gOk ? 'reachable' : $gInfo],
        'checkedAt' => date('c'),
    ], JSON_UNESCAPED_UNICODE);
    exit;
}

// ------------------------------------------------------------
// اكشن افتراضي / غير معروف (GLM محذوف نهائياً)
// ------------------------------------------------------------
echo json_encode(['error' => 'unknown_action', 'action' => $action, 'note' => 'GLM actions removed; use duck|gemini|models|ping|test'], JSON_UNESCAPED_UNICODE);
exit;
