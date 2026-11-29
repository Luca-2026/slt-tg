<?php
declare(strict_types=1);

// CLI only, no public diagnostics route, no configuration values in output.
if (PHP_SAPI !== 'cli') { http_response_code(404); exit; }
require_once dirname(__DIR__) . '/public/api/room-planner-config.php';
require_once dirname(__DIR__) . '/public/api/room-planner-store.php';
require_once dirname(__DIR__) . '/public/api/room-planner-pdf.php';

$failed = false;
try {
    $path = room_planner_setting('SLT_PLANNER_STORAGE') ?: dirname(__DIR__) . '/slt-private/room-planner.json';
    new RoomPlannerStore($path);
    echo "Privater Planungsspeicher: OK (Schreiben, Sperren, Lesen geprüft)\n";
    echo 'PDF: ' . (room_planner_latex_enabled() ? 'LaTeX aktiviert; PHP-Fallback verfügbar' : 'PHP-Fallback verfügbar') . "\n";
    $key = room_planner_setting('SLT_PLANNER_AI_PROXY_SECRET');
    $url = room_planner_setting('SLT_PLANNER_AI_URL');
    $parts = is_string($url) ? parse_url($url) : false;
    $ready = function_exists('curl_init') && is_string($key) && strlen($key) >= 32 && is_array($parts) && ($parts['scheme'] ?? '') === 'https' && !isset($parts['user']) && !isset($parts['pass']) && !isset($parts['query']) && !isset($parts['fragment']) && str_ends_with($parts['path'] ?? '', '/room-planner-advice');
    echo 'KI-Konfiguration: ' . ($ready ? 'gesetzt; TLS und gemeinsamer Nachweis benötigen Hosting-Abnahme' : 'unvollständig — cURL, Funktionsadresse und gemeinsamen Schlüssel prüfen') . "\n";
    if (!$ready) $failed = true;
} catch (Throwable) {
    echo "Hosting-Konfiguration: FEHLER — privaten Pfad, JSON-Konfiguration und Schreibrechte prüfen\n";
    $failed = true;
}
echo 'PHP-Session: ' . (function_exists('session_start') ? 'verfügbar' : 'FEHLER') . "\n";
if (!function_exists('session_start')) $failed = true;
exit($failed ? 1 : 0);