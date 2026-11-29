<?php
declare(strict_types=1);

require_once __DIR__ . '/room-planner-store.php';
require_once __DIR__ . '/room-planner-pdf.php';
require_once __DIR__ . '/room-planner-export.php';
require_once __DIR__ . '/room-planner-geometry.php';

ini_set('display_errors', '0');
session_name('slt_room_planner');
session_set_cookie_params(['lifetime' => 0, 'path' => '/api', 'secure' => isset($_SERVER['HTTPS']) && $_SERVER['HTTPS'] !== 'off', 'httponly' => true, 'samesite' => 'Lax']);
session_start();
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
header('Referrer-Policy: no-referrer');

function room_planner_uuid(): string
{
    $bytes = random_bytes(16);
    $bytes[6] = chr((ord($bytes[6]) & 0x0f) | 0x40);
    $bytes[8] = chr((ord($bytes[8]) & 0x3f) | 0x80);
    $hex = bin2hex($bytes);
    return substr($hex, 0, 8) . '-' . substr($hex, 8, 4) . '-' . substr($hex, 12, 4) . '-' . substr($hex, 16, 4) . '-' . substr($hex, 20);
}

function room_planner_response(array $body, int $status = 200): never
{
    http_response_code($status);
    echo json_encode($body, JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
    exit;
}

function room_planner_error(string $message, int $status = 422, array $fields = []): never
{
    room_planner_response(array_filter(['success' => false, 'error' => $message, 'fields' => $fields ?: null]), $status);
}

function room_planner_csrf(): string
{
    if (!isset($_SESSION['planner_csrf'])) {
        $_SESSION['planner_csrf'] = bin2hex(random_bytes(32));
    }
    return $_SESSION['planner_csrf'];
}

function room_planner_require_csrf(array $input): void
{
    $provided = $_SERVER['HTTP_X_CSRF_TOKEN'] ?? '';
    if (!is_string($provided) || !hash_equals(room_planner_csrf(), $provided)) {
        room_planner_error('Die Sitzungsprüfung ist abgelaufen. Bitte Seite neu laden; es wurde nichts geändert.', 403);
    }
}

function room_planner_store(): RoomPlannerStore
{
    $default = dirname(__DIR__, 2) . '/slt-private/room-planner.json';
    return new RoomPlannerStore(room_planner_setting('SLT_PLANNER_STORAGE') ?: $default);
}

function room_planner_capabilities(bool $persistence): array
{
    return [
        'persistence' => $persistence,
        'pdfEngine' => room_planner_latex_enabled() ? 'latex' : 'php',
        'reviewEnabled' => is_string(room_planner_setting('SLT_PLANNER_REVIEW_TOKEN')) && strlen(room_planner_setting('SLT_PLANNER_REVIEW_TOKEN')) >= 24,
        'aiEnabled' => room_planner_ai_configured(),
        'dwgEnabled' => function_exists('proc_open') && is_string(room_planner_setting('SLT_PLANNER_DWGREAD')) && is_executable(room_planner_setting('SLT_PLANNER_DWGREAD')),
    ];
}

function room_planner_string(array $input, string $key, int $max): string
{
    $value = $input[$key] ?? '';
    if (!is_string($value)) return '';
    $value = trim($value);
    return function_exists('mb_substr') ? mb_substr($value, 0, $max) : substr($value, 0, $max);
}

function room_planner_length(string $value): int
{
    return function_exists('mb_strlen') ? mb_strlen($value) : strlen($value);
}

function room_planner_contact(array $input): array
{
    $contact = [];
    foreach (['company' => 'Firma', 'contactName' => 'Ansprechpartner', 'email' => 'E-Mail', 'location' => 'Ort'] as $key => $label) {
        $contact[$key] = room_planner_string($input, $key, 254);
    }
    $errors = [];
    if (room_planner_length($contact['company']) < 2 || room_planner_length($contact['company']) > 160) $errors['company'] = 'Bitte eine Firma mit 2 bis 160 Zeichen angeben.';
    if (room_planner_length($contact['contactName']) < 2 || room_planner_length($contact['contactName']) > 160) $errors['contactName'] = 'Bitte einen Ansprechpartner mit 2 bis 160 Zeichen angeben.';
    if (room_planner_length($contact['location']) < 2 || room_planner_length($contact['location']) > 160) $errors['location'] = 'Bitte einen Ort mit 2 bis 160 Zeichen angeben.';
    if (strlen($contact['email']) > 254 || !filter_var($contact['email'], FILTER_VALIDATE_EMAIL)) $errors['email'] = 'Bitte eine gültige E-Mail-Adresse angeben.';
    if ($errors) room_planner_error('Bitte die markierten Kontaktfelder prüfen.', 422, $errors);
    return $contact;
}

function room_planner_point(mixed $point, float $width, float $length): array
{
    if (!is_array($point) || !isset($point['x'], $point['y']) || !is_numeric($point['x']) || !is_numeric($point['y'])) {
        throw new InvalidArgumentException('Objektposition ungültig');
    }
    $x = (float) $point['x']; $y = (float) $point['y'];
    if (!is_finite($x) || !is_finite($y) || $x < 0 || $y < 0 || $x > $width || $y > $length) {
        throw new InvalidArgumentException('Objektposition außerhalb des Raums');
    }
    return ['x' => round($x, 3), 'y' => round($y, 3)];
}

function room_planner_plan(mixed $input): array
{
    if (!is_array($input)) throw new InvalidArgumentException('Planung fehlt');
    $number = static function (string $key, float $min, float $max) use ($input): float {
        if (!isset($input[$key]) || !is_numeric($input[$key])) throw new InvalidArgumentException('Raummaß fehlt');
        $value = (float) $input[$key];
        if (!is_finite($value) || $value < $min || $value > $max) throw new InvalidArgumentException('Raummaß außerhalb des zulässigen Bereichs');
        return $value;
    };
    $plan = [
        'name' => room_planner_string($input, 'name', 100) ?: 'Unbenannter Raum',
        'width' => $number('width', 3, 20),
        'length' => $number('length', 3, 25),
        'height' => $number('height', 2.4, 6),
        'seatCount' => $number('seatCount', 2, 24),
        'tableShape' => $input['tableShape'] ?? '',
        'cameraId' => $input['cameraId'] ?? '',
        'microphoneId' => $input['microphoneId'] ?? '',
        'speakerId' => $input['speakerId'] ?? '',
        'cameraHeight' => $number('cameraHeight', 0.8, 6),
        'displaySize' => $number('displaySize', 75, 98),
    ];
    if ($plan['seatCount'] !== floor($plan['seatCount'])) throw new InvalidArgumentException('Sitzplätze müssen ganzzahlig sein');
    $plan['seatCount'] = (int) $plan['seatCount'];
    if (!in_array($plan['tableShape'], ['rectangle', 'oval'], true)) throw new InvalidArgumentException('Tischform ungültig');
    if (!in_array($plan['cameraId'], ['yealink-a40', 'logitech-rally-bar-mini', 'aver-cam520-pro3'], true)) throw new InvalidArgumentException('Kamera ungültig');
    if (!in_array($plan['microphoneId'], ['integrated', 'shure-mxa920', 'open'], true)) throw new InvalidArgumentException('Mikrofon ungültig');
    if (!in_array($plan['speakerId'], ['integrated', 'yamaha-vxc4', 'front-column', 'front-point', 'open'], true)) throw new InvalidArgumentException('Lautsprecher ungültig');
    if (!in_array($plan['displaySize'], [75.0, 86.0, 98.0], true)) throw new InvalidArgumentException('Displaygröße ungültig');
    $plan['displaySize'] = (int) $plan['displaySize'];
    if ($plan['cameraHeight'] > $plan['height']) throw new InvalidArgumentException('Kamerahöhe über Raumhöhe');
    $integratedCamera = $plan['cameraId'] !== 'aver-cam520-pro3';
    if (!$integratedCamera && ($plan['microphoneId'] === 'integrated' || $plan['speakerId'] === 'integrated')) throw new InvalidArgumentException('Diese Kamera hat keine integrierte Audiokette');
    foreach (['table', 'camera', 'microphone'] as $key) $plan[$key] = room_planner_point($input[$key] ?? null, $plan['width'], $plan['length']);
    if (array_key_exists('display',$input)) $plan['display']=room_planner_point($input['display'],$plan['width'],$plan['length']);
    foreach (['touchPanel','tableConnection'] as $key) if (array_key_exists($key,$input)) {
        if (!is_bool($input[$key])) throw new InvalidArgumentException('Tischoption ungültig');
        $plan[$key]=$input[$key];
    }
    $speakers = $input['speakers'] ?? [];
    if (!is_array($speakers) || count($speakers) < 1 || count($speakers) > 4) throw new InvalidArgumentException('Ein bis vier Lautsprecherpositionen erforderlich');
    $plan['speakers'] = array_map(static fn(mixed $point): array => room_planner_point($point, $plan['width'], $plan['length']), $speakers);
    if (isset($input['outline'])) {
        if (!is_array($input['outline']) || !array_is_list($input['outline']) || count($input['outline']) > 128) throw new InvalidArgumentException('Raumkontur ungültig');
        $outline = array_map(static fn(mixed $p): array => room_planner_point($p, $plan['width'], $plan['length']), $input['outline']);
        if (!room_planner_valid_outline($outline) || abs(min(array_column($outline, 'x'))) > .002 || abs(min(array_column($outline, 'y'))) > .002 || abs(max(array_column($outline,'x'))-$plan['width']) > .002 || abs(max(array_column($outline,'y'))-$plan['length']) > .002) throw new InvalidArgumentException('Raumkontur überschneidet sich oder Maße stimmen nicht überein');
        foreach ([$plan['table'], $plan['camera'], $plan['microphone'], ...$plan['speakers'], ... (isset($plan['display']) ? [$plan['display']] : [])] as $p) if (!room_planner_contains($outline,$p)) throw new InvalidArgumentException('Objekt außerhalb der Raumkontur');
        $plan['outline']=$outline;
    }
    return $plan;
}

function room_planner_variants(mixed $input): array
{
    if (!is_array($input) || count($input) > 4) throw new InvalidArgumentException('Maximal vier Varianten erlaubt');
    return array_map(static function (mixed $variant, int $index): array {
        if (!is_array($variant)) throw new InvalidArgumentException('Variante ungültig');
        $name = room_planner_string($variant, 'name', 100) ?: 'Variante ' . ($index + 1);
        return ['id' => 'variant-' . ($index + 1), 'name' => $name, 'plan' => room_planner_plan($variant['plan'] ?? null)];
    }, $input, array_keys($input));
}

function room_planner_public_record(array $record): array
{
    unset($record['editHash'], $record['editToken']);
    return $record;
}

/** Operator-only destination; never accept a URL, key or model from a browser request. */
function room_planner_ai_configured(): bool
{
    $url = room_planner_setting('SLT_PLANNER_AI_URL'); $key = room_planner_setting('SLT_PLANNER_AI_PROXY_SECRET');
    if (!function_exists('curl_init') || !is_string($url) || !is_string($key) || strlen($key) < 32) return false;
    $parts = parse_url($url);
    if (!is_array($parts) || isset($parts['user']) || isset($parts['pass']) || isset($parts['query']) || isset($parts['fragment'])) return false;
    $scheme = $parts['scheme'] ?? ''; $host = $parts['host'] ?? '';
    return $host !== '' && (($scheme === 'https') || ($scheme === 'http' && in_array($host, ['127.0.0.1', 'localhost', '[::1]'], true))) && str_ends_with($parts['path'] ?? '', '/room-planner-advice');
}

function room_planner_ai_candidates(array $plan): array
{
    $seats = room_planner_visual_seats($plan);
    $farthest = max(array_map(static fn(array $seat): float => hypot($seat['x'] - $plan['camera']['x'], $seat['y'] - $plan['camera']['y']), $seats));
    $display = $farthest > 7 ? 98 : ($farthest > 4 ? 86 : 75);
    $result = [];
    foreach (['yealink-a40' => [110, 54], 'logitech-rally-bar-mini' => [113, 80.7], 'aver-cam520-pro3' => [72.8, 44.1]] as $id => $fov) {
        foreach ($id === 'aver-cam520-pro3' ? ['ceiling'] : ['compact', 'ceiling'] as $mode) {
            $camera = 0; $audio = 0; $outside = 0;
            foreach ($seats as $seat) {
                $dx = $seat['x'] - $plan['camera']['x']; $dy = $seat['y'] - $plan['camera']['y'];
                $distance = hypot($dx, $dy);
                if ($dy > 0 && abs(atan2($dx, $dy) * 180 / M_PI) <= $fov[0] / 2 && abs(atan2($plan['cameraHeight'] - 1.15, $dy) * 180 / M_PI) <= $fov[1] / 2 && room_planner_sight($plan,$plan['camera'],$seat)) $camera++;
                foreach ([[-.25,-.25],[.25,-.25],[.25,.25],[-.25,.25]] as [$ox,$oy]) if (!room_planner_contains(room_planner_outline($plan),['x'=>$seat['x']+$ox,'y'=>$seat['y']+$oy])) { $outside++; break; }
                $mic = abs($seat['x'] - $plan['microphone']['x']) <= 9.14 / 2 && abs($seat['y'] - $plan['microphone']['y']) <= 9.14 / 2;
                $speaker = false; $radius = max(0, $plan['height'] - 1.15) * tan(65 * M_PI / 180);
                foreach ($plan['speakers'] as $point) if (hypot($seat['x'] - $point['x'], $seat['y'] - $point['y']) <= $radius) $speaker = true;
                if ($mic && $speaker) $audio++;
            }
            $result[] = ['id' => $id . ':' . $mode, 'cameraId' => $id, 'audio' => $mode === 'ceiling' ? 'Shure MXA920 -> DSP/AEC -> UC; amplifier -> Yamaha VXC4' : 'integrated; audio reach unknown', 'speakerCount' => count($plan['speakers']), 'displayInchPlanningAssumption' => $display, 'cameraFovH' => $fov[0], 'cameraFovV' => $fov[1], 'cameraCovered' => $camera, 'audioGeometricCovered' => $mode === 'ceiling' ? $audio : null, 'seatsOutsideRoom' => $outside];
        }
    }
    return $result;
}

function room_planner_ai_advice(array $plan): array
{
    if (!room_planner_ai_configured()) throw new RuntimeException('AI not configured');
    $geometry = $plan; unset($geometry['name'], $geometry['display'], $geometry['touchPanel'], $geometry['tableConnection']);
    $payload = json_encode(['geometry' => $geometry], JSON_THROW_ON_ERROR | JSON_UNESCAPED_UNICODE);
    $stamp = (string) time(); $nonce = bin2hex(random_bytes(16));
    $signature = hash_hmac('sha256', $stamp . '.' . $nonce . '.' . $payload, (string) room_planner_setting('SLT_PLANNER_AI_PROXY_SECRET'));
    $curl = curl_init((string) room_planner_setting('SLT_PLANNER_AI_URL'));
    if ($curl === false) throw new RuntimeException('AI transport');
    $response = '';
    try {
        curl_setopt_array($curl, [CURLOPT_POST => true, CURLOPT_POSTFIELDS => $payload, CURLOPT_HTTPHEADER => ['Content-Type: application/json', 'Accept: application/json', 'X-Planner-Timestamp: ' . $stamp, 'X-Planner-Nonce: ' . $nonce, 'X-Planner-Signature: ' . $signature], CURLOPT_FOLLOWLOCATION => false, CURLOPT_CONNECTTIMEOUT => 5, CURLOPT_TIMEOUT => 60, CURLOPT_SSL_VERIFYPEER => true, CURLOPT_SSL_VERIFYHOST => 2, CURLOPT_WRITEFUNCTION => static function ($handle, string $chunk) use (&$response): int {
            if (strlen($response) + strlen($chunk) > 65536) return 0;
            $response .= $chunk; return strlen($chunk);
        }]);
        $success = curl_exec($curl);
        $status = curl_getinfo($curl, CURLINFO_RESPONSE_CODE);
        if ($success === false || $status !== 200) throw new RuntimeException('AI upstream unavailable');
    } finally { curl_close($curl); }
    $body = json_decode($response, true, 32, JSON_THROW_ON_ERROR);
    if (($body['success'] ?? null) !== true) throw new RuntimeException('AI not accepted');
    $advice = $body['advice'] ?? null;
    if (!is_array($advice) || count($advice) !== 4 || !is_string($advice['candidateId'] ?? null) || !in_array($advice['candidateId'], array_column(room_planner_ai_candidates($plan), 'id'), true)) throw new RuntimeException('AI unknown candidate');
    if (!is_string($advice['summary'] ?? null) || trim($advice['summary']) === '' || room_planner_length($advice['summary']) > 1600) throw new RuntimeException('AI summary');
    foreach (['reasons' => 6, 'checks' => 8] as $field => $maximum) {
        $items = $advice[$field] ?? null;
        if (!is_array($items) || !array_is_list($items) || count($items) < 1 || count($items) > $maximum) throw new RuntimeException('AI list');
        foreach ($items as $text) if (!is_string($text) || trim($text) === '' || room_planner_length($text) > 600) throw new RuntimeException('AI text');
    }
    return $advice;
}

if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') room_planner_error('Nur POST mit JSON wird akzeptiert.', 405);
if (isset($_SERVER['CONTENT_LENGTH']) && (int) $_SERVER['CONTENT_LENGTH'] > 200000) room_planner_error('Die Planungsdaten sind zu groß.', 413);
$contentType = $_SERVER['CONTENT_TYPE'] ?? '';
if (!str_starts_with(strtolower($contentType), 'application/json')) room_planner_error('JSON-Inhalt erforderlich.', 415);
$raw = file_get_contents('php://input');
if ($raw === false || strlen($raw) > 200000) room_planner_error('Die Planungsdaten sind zu groß.', 413);
try {
    $input = json_decode($raw, true, 32, JSON_THROW_ON_ERROR);
    if (!is_array($input)) throw new JsonException('Object expected');
} catch (JsonException) {
    room_planner_error('Ungültige JSON-Daten.', 400);
}
$action = $input['action'] ?? '';
if ($action === 'session') {
    try {
        room_planner_store();
        $persistence = true;
    } catch (Throwable) {
        $persistence = false;
    }
    try { $capabilities = room_planner_capabilities($persistence); }
    catch (Throwable) { room_planner_error('Die Hosting-Konfiguration ist nicht verfügbar. Es wurde nichts gespeichert.', 503); }
    room_planner_response(['success' => true, 'csrf' => room_planner_csrf(), 'capabilities' => $capabilities]);
}
room_planner_require_csrf($input);

// Anonymous geometry review is independent of contact/owned record creation.
if ($action === 'recommend-open') {
    if (!room_planner_ai_configured()) room_planner_error('Die KI-Verbindung ist noch nicht eingerichtet.', 503);
    if (time() - (int) ($_SESSION['planner_ai_last'] ?? 0) < 20) room_planner_error('Bitte vor einer weiteren KI-Prüfung kurz warten.', 429);
    try { $plan=room_planner_plan($input['plan']??null); }
    catch (InvalidArgumentException) { room_planner_error('Ungültiges Raummodell.',422); }
    $_SESSION['planner_ai_last']=time();
    try { room_planner_response(['success'=>true,'advice'=>room_planner_ai_advice($plan)]); }
    catch (Throwable) { room_planner_error('Die KI-Bewertung konnte nicht abgeschlossen werden. Ihre Planung bleibt erhalten.',502); }
}


try {
    $store = room_planner_store();
} catch (Throwable) {
    room_planner_error('Der Planungsspeicher ist nicht verfügbar. Es wurde nichts gespeichert oder verändert.', 503);
}

try {
if ($action === 'save') {
    if (!empty($input['website'])) room_planner_error('Die Eingabe konnte nicht angenommen werden.', 422);
    try {
        $plan = room_planner_plan($input['plan'] ?? null);
        $variants = room_planner_variants($input['variants'] ?? []);
    } catch (InvalidArgumentException $error) {
        room_planner_error('Die Planung wurde nicht gespeichert: ' . $error->getMessage(), 422);
    }
    if (isset($input['id']) || isset($input['editToken'])) {
        $id = room_planner_string($input, 'id', 64);
        $token = room_planner_string($input, 'editToken', 128);
        $record = $store->update($id, $token, $plan, $variants);
        if (!$record) room_planner_error('Diese Planung kann mit dem vorliegenden Bearbeitungsnachweis nicht verändert werden.', 403);
        room_planner_response(['success' => true, 'id' => $id, 'updatedAt' => $record['updatedAt']]);
    }
    $contact = room_planner_contact(is_array($input['contact'] ?? null) ? $input['contact'] : []);
    $record = $store->create($contact, $plan, $variants);
    $verified = $store->owned($record['id'], $record['editToken']);
    if (!$verified) room_planner_error('Der Speicher konnte den neuen Datensatz nicht bestätigen. Die Planung bleibt gesperrt.', 500);
    room_planner_response(['success' => true, 'id' => $record['id'], 'editToken' => $record['editToken'], 'capabilities' => room_planner_capabilities(true)], 201);
}

if ($action === 'recommend') {
    $record = $store->owned(room_planner_string($input, 'id', 64), room_planner_string($input, 'editToken', 128));
    if (!$record) room_planner_error('KI-Prüfung verweigert: bestätigte Planung oder Bearbeitungsnachweis fehlt.', 403);
    if (!room_planner_ai_configured()) room_planner_error('Die Cloud-KI-Verbindung ist noch nicht konfiguriert. Die geometrische Vorauswahl bleibt verfügbar.', 503);
    if (time() - (int) ($_SESSION['planner_ai_last'] ?? 0) < 20) room_planner_error('Bitte kurz warten, bevor Sie eine weitere KI-Prüfung starten.', 429);
    $_SESSION['planner_ai_last'] = time();
    try {
        $plan = room_planner_plan($record['plan']);
        $advice = room_planner_ai_advice($plan);
        room_planner_response(['success' => true, 'advice' => $advice, 'analyzedPlan' => $plan]);
    } catch (Throwable) {
        room_planner_error('Die Cloud-KI konnte keine gültige Bewertung liefern. Es wurde kein KI-Vorschlag übernommen; Ihre Planung bleibt erhalten.', 502);
    }
}

if ($action === 'report') {
    $id = room_planner_string($input, 'id', 64);
    $token = room_planner_string($input, 'editToken', 128);
    $record = $store->owned($id, $token);
    if (!$record) room_planner_error('Bericht verweigert: Planung oder Bearbeitungsnachweis ungültig.', 403);
    $format = $input['format'] ?? '';
    if (!in_array($format, ['pdf', 'tex', 'json', 'dxf'], true)) room_planner_error('Nur PDF, LaTeX, JSON und DXF werden unterstützt.', 400);
    try {
        if ($format === 'json') {
            $payload = ['format' => 'slt-konferenzraumplan', 'version' => 1, 'plan' => $record['plan'], 'variants' => array_map(static fn(array $variant): array => ['name' => $variant['name'], 'plan' => $variant['plan']], $record['variants'])];
            $json = json_encode($payload, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            header('Content-Disposition: attachment; filename="slt-konferenzraumplan.json"');
            echo $json;
            exit;
        }
        if ($format === 'dxf') {
            $dxf = room_planner_dxf($record['plan']);
            header('Content-Type: application/dxf');
            header('Content-Disposition: attachment; filename="slt-konferenzraumplan.dxf"');
            echo $dxf;
            exit;
        }
        $tex = room_planner_tex($record);
        if ($format === 'tex') {
            header('Content-Type: application/x-tex; charset=utf-8');
            header('Content-Disposition: attachment; filename="slt-konferenzraumbericht.tex"');
            echo $tex;
            exit;
        }
        $pdf = room_planner_latex_pdf($tex);
        $engine = 'latex';
        if ($pdf === null) {
            $pdf = room_planner_plain_pdf($record);
            $engine = 'php-fallback';
        }
        header('Content-Type: application/pdf');
        header('Content-Disposition: attachment; filename="slt-konferenzraumbericht.pdf"');
        header('X-Report-Engine: ' . $engine);
        echo $pdf;
        exit;
    } catch (Throwable) {
        room_planner_error('Der Bericht konnte nicht erstellt werden. Die Planung bleibt gespeichert.', 500);
    }
}

$reviewToken = room_planner_setting('SLT_PLANNER_REVIEW_TOKEN');
$authorization = $_SERVER['HTTP_AUTHORIZATION'] ?? '';
$providedReviewToken = str_starts_with($authorization, 'Bearer ') ? substr($authorization, 7) : '';
if (!is_string($reviewToken) || strlen($reviewToken) < 24 || !is_string($providedReviewToken) || !hash_equals($reviewToken, $providedReviewToken)) {
    room_planner_error('Die SLT-Prüfliste ist ohne gültigen Prüfschlüssel nicht verfügbar.', 401);
}

if ($action === 'review') {
    room_planner_response(['success' => true, 'entries' => array_map('room_planner_public_record', $store->all())]);
}

if ($action === 'review-status') {
    $id = room_planner_string($input, 'id', 64);
    $status = $input['status'] ?? '';
    if (!in_array($status, ['neu', 'in-pruefung', 'fertig'], true)) room_planner_error('Prüfstatus ungültig.', 422);
    if (!$store->setStatus($id, $status)) room_planner_error('Planung nicht gefunden.', 404);
    room_planner_response(['success' => true, 'id' => $id, 'status' => $status]);
}

room_planner_error('Unbekannte Aktion.', 404);

} catch (Throwable) {
    room_planner_error('Die Planung konnte nicht bestätigt werden. Bitte erneut versuchen; es wurde kein Export gestartet.', 503);
}
