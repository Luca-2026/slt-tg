<?php
declare(strict_types=1);

require_once __DIR__ . '/room-planner-visuals.php';
require_once __DIR__ . '/room-planner-config.php';
require_once __DIR__ . '/room-planner-cabling.php';

function room_planner_tex_escape(string $value): string
{
    $replacements = [
        '\\' => '\\textbackslash{}', '&' => '\\&', '%' => '\\%', '$' => '\\$', '#' => '\\#',
        '_' => '\\_', '{' => '\\{', '}' => '\\}', '~' => '\\textasciitilde{}', '^' => '\\textasciicircum{}',
    ];
    return strtr($value, $replacements);
}

function room_planner_bom(array $plan): array
{
    $lines = [];
    $cameraNames = ['yealink-a40' => 'Yealink MeetingBar A40', 'logitech-rally-bar-mini' => 'Logitech Rally Bar Mini', 'aver-cam520-pro3' => 'AVer CAM520 Pro3'];
    $cameraBudgets = ['yealink-a40' => [2200, 4200], 'logitech-rally-bar-mini' => [2400, 4600], 'aver-cam520-pro3' => [2300, 4800]];
    $displayBudgets = [75 => [1600, 3600], 86 => [2600, 5800], 98 => [5200, 10800]];
    $lines[] = [$cameraNames[$plan['cameraId']], 1, $cameraBudgets[$plan['cameraId']][0], $cameraBudgets[$plan['cameraId']][1]];
    $lines[] = ['Display ' . $plan['displaySize'] . ' Zoll inkl. Halterung', 1, $displayBudgets[$plan['displaySize']][0], $displayBudgets[$plan['displaySize']][1]];
    if ($plan['cameraId'] === 'aver-cam520-pro3') $lines[] = ['Raum-PC / UC-Integration und Bedienung', 1, 2200, 6200];
    if ($plan['microphoneId'] === 'shure-mxa920') {
        $lines[] = ['Shure MXA920', 1, 4200, 7200];
        $lines[] = ['DSP/AEC, Audio-Netzwerk und UC-Anbindung', 1, 2400, 6800];
    } elseif ($plan['microphoneId'] === 'open') {
        $lines[] = ['Mikrofonierung und DSP/AEC (noch nicht ausgelegt)', 1, 0, 0];
    }
    if ($plan['speakerId'] === 'yamaha-vxc4') {
        $lines[] = ['Yamaha VXC4 (Planansatz)', count($plan['speakers']), 180, 420];
        $lines[] = ['Verstärkung und Lautsprecher-Verkabelung', 1, 900, 3200];
    } elseif (in_array($plan['speakerId'], ['front-column', 'front-point'], true)) {
        $lines[] = [$plan['speakerId'] === 'front-column' ? 'Zeilenlautsprecher Front (Modell/Preis offen)' : 'Wandlautsprecher Front (Modell/Preis offen)', count($plan['speakers']), 0, 0];
    } elseif ($plan['speakerId'] === 'open') {
        $lines[] = ['Wiedergabe und Verstärkung (noch nicht ausgelegt)', 1, 0, 0];
    }
    if ($plan['touchPanel']??false) $lines[]=['Touchpanel am Tisch (Modell/Preis offen)',1,0,0];
    if ($plan['tableConnection']??false) $lines[]=['Tischanschlussfeld (Module/Preis offen)',1,0,0];
    $lines[] = ['Montage-, Verkabelungs- und Inbetriebnahme-Reserve', 1, 2200, 7800];
    return $lines;
}

function room_planner_tex(array $record): string
{
    $plan = $record['plan'];
    $contact = $record['contact'];
    $bom = room_planner_bom($plan);
    $low = $high = 0;
    $rows = '';
    foreach ($bom as [$label, $quantity, $from, $to]) {
        $low += $from * $quantity;
        $high += $to * $quantity;
        $rows .= room_planner_tex_escape($label) . ' & ' . $quantity . ' & ' . number_format($from * $quantity, 0, ',', '.') . ' EUR & ' . number_format($to * $quantity, 0, ',', '.') . " EUR \\\\ \n";
    }
    $checks = [
        'Raummaße, Kalibrierung, Fluchtwege und Montage vor Ort prüfen.',
        'Kamerahöhe, Blendung, Sichtbeziehungen und Presets am Objekt prüfen.',
        'Mikrofon-Loben, DSP/AEC, Netzwerk und Plattform projektspezifisch auslegen.',
        'Lautsprecheranzahl und -position mit akustischer Berechnung bestätigen.',
        'Alle Netto-Planwerte vor externer Verwendung kaufmännisch freigeben.',
    ];
    $checkRows = '';
    foreach ($checks as $check) {
        $checkRows .= '\\item ' . room_planner_tex_escape($check) . "\n";
    }
    $template = file_get_contents(__DIR__ . '/room-planner-report.tex');
    if ($template === false) {
        throw new RuntimeException('LaTeX template missing');
    }
    return strtr($template, [
        '@@TITLE@@' => room_planner_tex_escape($plan['name']),
        '@@COMPANY@@' => room_planner_tex_escape($contact['company']),
        '@@CONTACT@@' => room_planner_tex_escape($contact['contactName']),
        '@@EMAIL@@' => room_planner_tex_escape($contact['email']),
        '@@LOCATION@@' => room_planner_tex_escape($contact['location']),
        '@@WIDTH@@' => number_format($plan['width'], 2, ',', '.'),
        '@@LENGTH@@' => number_format($plan['length'], 2, ',', '.'),
        '@@HEIGHT@@' => number_format($plan['height'], 2, ',', '.'),
        '@@SEATS@@' => (string) $plan['seatCount'],
        '@@CAMERA@@' => room_planner_tex_escape($plan['cameraId']),
        '@@MODELVIEWS@@' => room_planner_tex_visuals($plan) . "\\section*{Verkabelungsanforderungen}\n\\begin{itemize}\n" . implode("\n",array_map(static fn(string $line): string => '\\item ' . room_planner_tex_escape($line),room_planner_cabling($plan))) . "\n\\end{itemize}\n",
        '@@BOMROWS@@' => $rows,
        '@@BUDGETLOW@@' => number_format($low, 0, ',', '.'),
        '@@BUDGETHIGH@@' => number_format($high, 0, ',', '.'),
        '@@CHECKS@@' => $checkRows,
    ]);
}

function room_planner_latex_enabled(): bool
{
    $binary = room_planner_setting('SLT_PLANNER_PDFLATEX') ?: '/usr/bin/pdflatex';
    return room_planner_setting('SLT_PLANNER_LATEX') === '1' && is_executable($binary) && function_exists('proc_open');
}

function room_planner_latex_pdf(string $tex): ?string
{
    if (!room_planner_latex_enabled()) {
        return null;
    }
    $binary = room_planner_setting('SLT_PLANNER_PDFLATEX') ?: '/usr/bin/pdflatex';
    $directory = sys_get_temp_dir() . '/slt-planner-' . bin2hex(random_bytes(12));
    if (!mkdir($directory, 0700, true)) {
        return null;
    }
    $texPath = $directory . '/report.tex';
    $pdfPath = $directory . '/report.pdf';
    try {
        if (file_put_contents($texPath, $tex, LOCK_EX) === false) {
            return null;
        }
        chmod($texPath, 0600);
        $command = [$binary, '-no-shell-escape', '-interaction=nonstopmode', '-halt-on-error', '-output-directory=' . $directory, $texPath];
        $process = proc_open($command, [0 => ['pipe', 'r'], 1 => ['pipe', 'w'], 2 => ['pipe', 'w']], $pipes, $directory);
        if (!is_resource($process)) {
            return null;
        }
        fclose($pipes[0]);
        stream_set_blocking($pipes[1], false);
        stream_set_blocking($pipes[2], false);
        $start = microtime(true);
        do {
            $status = proc_get_status($process);
            if (!$status['running']) {
                break;
            }
            stream_get_contents($pipes[1]);
            stream_get_contents($pipes[2]);
            if (microtime(true) - $start > 15) {
                proc_terminate($process);
                fclose($pipes[1]); fclose($pipes[2]); proc_close($process);
                return null;
            }
            usleep(50000);
        } while (true);
        fclose($pipes[1]); fclose($pipes[2]);
        $exit = proc_close($process);
        if ($exit !== 0 || !is_file($pdfPath)) {
            return null;
        }
        $pdf = file_get_contents($pdfPath);
        return $pdf !== false && str_starts_with($pdf, '%PDF-') ? $pdf : null;
    } finally {
        foreach (glob($directory . '/*') ?: [] as $file) {
            if (is_file($file)) {
                unlink($file);
            }
        }
        if (is_dir($directory)) {
            rmdir($directory);
        }
    }
}

function room_planner_pdf_escape(string $value): string
{
    $converted = iconv('UTF-8', 'CP1252//TRANSLIT', $value);
    if ($converted === false) {
        $converted = preg_replace('/[^\x20-\x7E]/', '?', $value) ?? '';
    }
    return str_replace(['\\', '(', ')', "\r", "\n"], ['\\\\', '\\(', '\\)', ' ', ' '], $converted);
}

function room_planner_plain_pdf(array $record): string
{
    $plan = $record['plan'];
    $contact = $record['contact'];
    $lines = [
        'SLT TECHNOLOGY GROUP - KONFERENZRAUM-VORPLANUNG',
        'Technische Arbeitsgrundlage - kein Angebot - keine verbindliche Auslegung',
        '',
        'Projekt: ' . $plan['name'],
        'Firma: ' . $contact['company'],
        'Kontakt: ' . $contact['contactName'] . ' / ' . $contact['email'],
        'Ort: ' . $contact['location'],
        sprintf('Raum: %.2f x %.2f x %.2f m / %d Sitzplätze', $plan['width'], $plan['length'], $plan['height'], $plan['seatCount']),
        'Kamera: ' . $plan['cameraId'],
        'Mikrofon: ' . $plan['microphoneId'],
        'Lautsprecher: ' . $plan['speakerId'],
        '',
        'STÜCKLISTE UND NETTO-PLANWERTE',
    ];
    $low = $high = 0;
    foreach (room_planner_bom($plan) as [$label, $quantity, $from, $to]) {
        $low += $from * $quantity; $high += $to * $quantity;
        $lines[] = sprintf('%s / %d Stück oder Los / %s - %s EUR', $label, $quantity, number_format($from * $quantity, 0, ',', '.'), number_format($to * $quantity, 0, ',', '.'));
    }
    $lines = array_merge($lines, [
        'Summe unverbindlicher Planungsannahmen netto: ' . number_format($low, 0, ',', '.') . ' - ' . number_format($high, 0, ',', '.') . ' EUR',
        'Keine Herstellerpreise und kein SLT-Angebot. Kaufmännische Freigabe erforderlich.',
        '', 'OFFENE PRÜFPUNKTE',
        '- Raummaße, Fluchtwege, Montage, Kamerasicht und Presets vor Ort prüfen.',
        '- Mikrofon-Loben, DSP/AEC, Netzwerk und Plattform auslegen.',
        '- Lautsprecheranzahl, Zielpegel, Nachhall und Sprachverständlichkeit berechnen.',
        '- Budgetspannen technisch und kaufmännisch freigeben.',
        '', 'DWG wird nicht erzeugt. DXF-Austausch und DWG-Fachprüfung bleiben getrennt.',
    ]);
    $lines=array_merge($lines,['','VERKABELUNGSANFORDERUNGEN'],room_planner_cabling($plan));
    $wrapped = [];
    foreach ($lines as $line) {
        foreach (explode("\n", wordwrap($line, 92, "\n", true)) as $part) {
            $wrapped[] = $part;
        }
    }
    $pages = array_chunk($wrapped, 46);
    $pageStreams = [room_planner_pdf_visual_stream($plan)];
    foreach ($pages as $pageLines) {
        $textStream = "BT /F1 9 Tf 42 800 Td 15 TL\n";
        foreach ($pageLines as $line) {
            $textStream .= '(' . room_planner_pdf_escape($line) . ") Tj T*\n";
        }
        $pageStreams[] = $textStream . 'ET';
    }
    $objects = [1 => '', 2 => '', 3 => '<< /Type /Font /Subtype /Type1 /BaseFont /Helvetica /Encoding /WinAnsiEncoding >>'];
    $pageReferences = [];
    $next = 4;
    foreach ($pageStreams as $stream) {
        $pageNumber = $next++;
        $contentNumber = $next++;
        $pageReferences[] = $pageNumber . ' 0 R';
        $objects[$pageNumber] = "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 595 842] /Resources << /Font << /F1 3 0 R >> >> /Contents $contentNumber 0 R >>";
        $objects[$contentNumber] = '<< /Length ' . strlen($stream) . " >>\nstream\n" . $stream . "\nendstream";
    }
    $objects[1] = '<< /Type /Catalog /Pages 2 0 R >>';
    $objects[2] = '<< /Type /Pages /Kids [' . implode(' ', $pageReferences) . '] /Count ' . count($pageStreams) . ' >>';
    ksort($objects);
    $pdf = "%PDF-1.4\n%SLT\n";
    $offsets = [0];
    foreach ($objects as $number => $body) {
        $offsets[$number] = strlen($pdf);
        $pdf .= "$number 0 obj\n$body\nendobj\n";
    }
    $xref = strlen($pdf);
    $count = count($objects) + 1;
    $pdf .= "xref\n0 $count\n0000000000 65535 f \n";
    for ($number = 1; $number < $count; $number++) {
        $pdf .= sprintf('%010d 00000 n ', $offsets[$number]) . "\n";
    }
    $pdf .= "trailer\n<< /Size $count /Root 1 0 R >>\nstartxref\n$xref\n%%EOF";
    return $pdf;
}
