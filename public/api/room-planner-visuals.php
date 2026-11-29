<?php
declare(strict_types=1);

require_once __DIR__ . '/room-planner-geometry.php';

/** Shared geometric report model. No imported background data enters these functions. */
function room_planner_visual_table(array $plan): array
{
    $sideSeats = max(1, (int) ceil($plan['seatCount'] / 2));
    return [
        'width' => min(max(1.25 + $plan['seatCount'] * 0.025, 1.3), min(2.2, $plan['width'] - 2)),
        'length' => min(max(1.4 + $sideSeats * 0.62, 2), max(2, $plan['length'] - 2.2)),
    ];
}

function room_planner_visual_display(array $plan): array {
    return $plan['display'] ?? (isset($plan['outline']) ? $plan['camera'] : ['x'=>$plan['camera']['x'],'y'=>.09]);
}
function room_planner_visual_desk(array $plan): array {
    $table=room_planner_visual_table($plan); $devices=[];
    if ($plan['touchPanel'] ?? false) $devices[]=['label'=>'Touchpanel','layer'=>'TOUCHPANEL','point'=>['x'=>$plan['table']['x']+$table['width']*.24,'y'=>$plan['table']['y']-$table['length']*.27]];
    if ($plan['tableConnection'] ?? false) $devices[]=['label'=>'Tischanschlussfeld','layer'=>'TISCHANSCHLUSSFELD','point'=>$plan['table']];
    return $devices;
}

function room_planner_visual_seats(array $plan): array
{
    $table = room_planner_visual_table($plan);
    $sideCount = (int) ceil($plan['seatCount'] / 2);
    $usableLength = max(0.6, $table['length'] - 0.65);
    $seats = [];
    for ($index = 0; $index < $plan['seatCount']; $index++) {
        $side = $index % 2 === 0 ? -1 : 1;
        $sideIndex = (int) floor($index / 2);
        $along = $sideCount === 1 ? 0.5 : $sideIndex / ($sideCount - 1);
        $seats[] = [
            'label' => 'P' . ($index + 1),
            'x' => $plan['table']['x'] + $side * ($table['width'] / 2 + 0.58),
            'y' => $plan['table']['y'] - $usableLength / 2 + $along * $usableLength,
        ];
    }
    return $seats;
}

function room_planner_visual_camera_fov(string $cameraId): float
{
    return ['yealink-a40' => 110.0, 'logitech-rally-bar-mini' => 113.0, 'aver-cam520-pro3' => 72.8][$cameraId];
}

function room_planner_visual_ray(array $origin, float $angle, float $width, float $length): array
{
    $dx = sin($angle); $dy = cos($angle);
    $distances = [];
    if ($dx > 0.000001) $distances[] = ($width - $origin['x']) / $dx;
    if ($dx < -0.000001) $distances[] = -$origin['x'] / $dx;
    if ($dy > 0.000001) $distances[] = ($length - $origin['y']) / $dy;
    if ($dy < -0.000001) $distances[] = -$origin['y'] / $dy;
    $positive = array_values(array_filter($distances, static fn(float $distance): bool => $distance > 0));
    $distance = $positive ? min($positive) : 0;
    return ['x' => $origin['x'] + $dx * $distance, 'y' => $origin['y'] + $dy * $distance];
}

function room_planner_visual_number(float $value): string
{
    return rtrim(rtrim(number_format($value, 3, '.', ''), '0'), '.');
}

function room_planner_visual_projection(array $plan): callable
{
    $scale = min(160 / ($plan['width'] + $plan['length'] * 0.55), 130 / $plan['length'], 70 / $plan['height']);
    return static fn(array $point, float $z = 0): array => [
        'x' => $point['x'] * $scale + $point['y'] * $scale * 0.55,
        'y' => $point['y'] * $scale * 0.38 + $z * $scale,
    ];
}

function room_planner_tex_visuals(array $plan): string
{
    $scale = min(78 / $plan['width'], 82 / $plan['length']);
    $n = static fn(float $value): string => room_planner_visual_number($value * $scale);
    $table = room_planner_visual_table($plan);
    $cameraFov = room_planner_visual_camera_fov($plan['cameraId']);
    $left = room_planner_polygon_ray($plan, -$cameraFov / 2 * M_PI / 180);
    $right = room_planner_polygon_ray($plan, $cameraFov / 2 * M_PI / 180);
    $tex = "\\section*{Modellansichten}\nMaßstäblicher Grundriss und schematische räumliche Ansicht aus demselben gespeicherten parametrischen Modell. Eine importierte Hintergrunddatei ist nicht enthalten.\n";
    $tex .= "\\begin{center}\\begin{tikzpicture}[x=1mm,y=1mm]\n";
    $tex .= '\\draw[SLTBlue,thick] ' . implode(' -- ',array_map(static fn(array $p): string => '(' . $n($p['x']) . ',' . $n($p['y']) . ')',room_planner_outline($plan))) . " -- cycle;\n";
    $tex .= '\\draw[SLTOrange] (' . $n($plan['camera']['x']) . ',' . $n($plan['camera']['y']) . ') -- (' . $n($left['x']) . ',' . $n($left['y']) . ');' . "\n";
    $tex .= '\\draw[SLTOrange] (' . $n($plan['camera']['x']) . ',' . $n($plan['camera']['y']) . ') -- (' . $n($right['x']) . ',' . $n($right['y']) . ');' . "\n";
    $tex .= '\begin{scope}\clip ' . implode(' -- ',array_map(static fn(array $p): string => '(' . $n($p['x']) . ',' . $n($p['y']) . ')',room_planner_outline($plan))) . " -- cycle;\n";
    if ($plan['microphoneId'] === 'shure-mxa920') {
        $half = 9.14 / 2;
        $tex .= '\\draw[SLTBlue,dashed] (' . $n($plan['microphone']['x'] - $half) . ',' . $n($plan['microphone']['y'] - $half) . ') rectangle (' . $n($plan['microphone']['x'] + $half) . ',' . $n($plan['microphone']['y'] + $half) . ");\n";
    }
    $tex .= "\end{scope}\n";
    if ($plan['tableShape'] === 'oval') {
        $tex .= '\\draw[fill=gray!55] (' . $n($plan['table']['x']) . ',' . $n($plan['table']['y']) . ') ellipse ({' . $n($table['width'] / 2) . '} and {' . $n($table['length'] / 2) . "});\n";
    } else {
        $tex .= '\\draw[fill=gray!55] (' . $n($plan['table']['x'] - $table['width'] / 2) . ',' . $n($plan['table']['y'] - $table['length'] / 2) . ') rectangle (' . $n($plan['table']['x'] + $table['width'] / 2) . ',' . $n($plan['table']['y'] + $table['length'] / 2) . ");\n";
    }
    $display=room_planner_visual_display($plan);
    $tex .= '\draw[SLTBlue,line width=1mm] (' . $n($display['x']-$plan['displaySize']*.011) . ',' . $n($display['y']) . ') -- (' . $n($display['x']+$plan['displaySize']*.011) . ',' . $n($display['y']) . ");\n";
    foreach(room_planner_visual_desk($plan) as $device) { $q=$device['point']; $tex .= '\node[fill=SLTBlue,text=white,font=\tiny] at (' . $n($q['x']) . ',' . $n($q['y']) . ') {' . $device['label'] . "};\n"; }
    foreach (room_planner_visual_seats($plan) as $seat) {
        $tex .= '\\fill[SLTBlue] (' . $n($seat['x']) . ',' . $n($seat['y']) . ') circle (0.8mm);';
        $tex .= '\\node[font=\\tiny,anchor=west] at (' . $n($seat['x'] + 0.08) . ',' . $n($seat['y']) . ') {' . $seat['label'] . "};\n";
    }
    $tex .= '\\draw[fill=black] (' . $n($plan['camera']['x'] - 0.3) . ',' . $n($plan['camera']['y'] - 0.1) . ') rectangle (' . $n($plan['camera']['x'] + 0.3) . ',' . $n($plan['camera']['y'] + 0.1) . ");\n";
    if ($plan['microphoneId'] === 'shure-mxa920') {
        $tex .= '\\draw[SLTBlue,fill=white] (' . $n($plan['microphone']['x'] - 0.25) . ',' . $n($plan['microphone']['y'] - 0.25) . ') rectangle (' . $n($plan['microphone']['x'] + 0.25) . ',' . $n($plan['microphone']['y'] + 0.25) . ");\n";
    }
    if (in_array($plan['speakerId'], ['yamaha-vxc4', 'front-column', 'front-point'], true)) {
        foreach ($plan['speakers'] as $speaker) $tex .= '\\draw[SLTBlue,fill=white] (' . $n($speaker['x']) . ',' . $n($speaker['y']) . ") circle (1mm);\n";
    }
    $tex .= "\\end{tikzpicture}\n\\textbf{Maßstäblicher Grundriss}\\end{center}\n";

    $project = room_planner_visual_projection($plan);
    $p = static fn(array $point, float $z = 0): array => $project($point, $z);
    $floor = array_map($p,room_planner_outline($plan));
    $path = static function (array $points): string { return implode(' -- ', array_map(static fn(array $point): string => '(' . room_planner_visual_number($point['x']) . ',' . room_planner_visual_number($point['y']) . ')', $points)) . ' -- cycle'; };
    $tex .= "\\begin{center}\\begin{tikzpicture}[x=1mm,y=1mm]\n";
    $tex .= '\\draw[SLTBlue,fill=SLTBlue!8] ' . $path($floor) . ";\n";
    foreach (room_planner_outline($plan) as $i=>$a) { $b=room_planner_outline($plan)[($i+1)%count(room_planner_outline($plan))]; $tex .= '\\draw[SLTBlue,fill=SLTBlue!5] ' . $path([$p($a),$p($b),$p($b,$plan['height']),$p($a,$plan['height'])]) . ";\n"; }
    $corners = [
        ['x' => $plan['table']['x'] - $table['width'] / 2, 'y' => $plan['table']['y'] - $table['length'] / 2],
        ['x' => $plan['table']['x'] + $table['width'] / 2, 'y' => $plan['table']['y'] - $table['length'] / 2],
        ['x' => $plan['table']['x'] + $table['width'] / 2, 'y' => $plan['table']['y'] + $table['length'] / 2],
        ['x' => $plan['table']['x'] - $table['width'] / 2, 'y' => $plan['table']['y'] + $table['length'] / 2],
    ];
    $tex .= '\\draw[fill=gray!55] ' . $path(array_map(static fn(array $point): array => $p($point, 0.74), $corners)) . ";\n";
    foreach (room_planner_visual_seats($plan) as $seat) { $point = $p($seat, 0.45); $tex .= '\\fill[SLTBlue] (' . room_planner_visual_number($point['x']) . ',' . room_planner_visual_number($point['y']) . ") circle (0.6mm);\n"; }
    $d=$p(room_planner_visual_display($plan),$plan['cameraHeight']+.185+$plan['displaySize']*.0125/2);
    $tex .= '\draw[SLTBlue,fill=white] (' . room_planner_visual_number($d['x']-8) . ',' . room_planner_visual_number($d['y']-4) . ') rectangle (' . room_planner_visual_number($d['x']+8) . ',' . room_planner_visual_number($d['y']+4) . ");\n";
    foreach(room_planner_visual_desk($plan) as $device) { $q=$p($device['point'],.82); $tex .= '\node[fill=SLTBlue,text=white,font=\tiny] at (' . room_planner_visual_number($q['x']) . ',' . room_planner_visual_number($q['y']) . ') {' . $device['label'] . "};\n"; }
    $camera = $p($plan['camera'], $plan['cameraHeight']);
    $tex .= '\\draw[fill=black] (' . room_planner_visual_number($camera['x'] - 1.5) . ',' . room_planner_visual_number($camera['y'] - 0.8) . ') rectangle (' . room_planner_visual_number($camera['x'] + 1.5) . ',' . room_planner_visual_number($camera['y'] + 0.8) . ");\n";
    if (in_array($plan['speakerId'], ['front-column', 'front-point'], true)) foreach ($plan['speakers'] as $speaker) {
        $point = $p($speaker, min($plan['height'] - .5, $plan['cameraHeight'] + .7));
        $h = $plan['speakerId'] === 'front-column' ? 8 : 3;
        $tex .= '\draw[fill=black] (' . room_planner_visual_number($point['x']-1) . ',' . room_planner_visual_number($point['y']-$h) . ') rectangle (' . room_planner_visual_number($point['x']+1) . ',' . room_planner_visual_number($point['y']+$h) . ");\n";
    }
    $tex .= "\\end{tikzpicture}\n\\textbf{Räumliche Modellansicht}\\end{center}\n";
    return $tex;
}

function room_planner_pdf_visual_text(string $text, float $x, float $y, float $size = 9): string
{
    return 'BT /F1 ' . room_planner_visual_number($size) . ' Tf ' . room_planner_visual_number($x) . ' ' . room_planner_visual_number($y) . ' Td (' . room_planner_pdf_escape($text) . ") Tj ET\n";
}

function room_planner_pdf_visual_ellipse(float $cx, float $cy, float $rx, float $ry, bool $fill = false): string
{
    $k = 0.5522847498; $x = $cx - $rx; $y = $cy - $ry;
    $n = static fn(float $value): string => room_planner_visual_number($value);
    $stream = $n($cx + $rx) . ' ' . $n($cy) . " m\n";
    $stream .= $n($cx + $rx) . ' ' . $n($cy + $k * $ry) . ' ' . $n($cx + $k * $rx) . ' ' . $n($cy + $ry) . ' ' . $n($cx) . ' ' . $n($cy + $ry) . " c\n";
    $stream .= $n($cx - $k * $rx) . ' ' . $n($cy + $ry) . ' ' . $n($cx - $rx) . ' ' . $n($cy + $k * $ry) . ' ' . $n($cx - $rx) . ' ' . $n($cy) . " c\n";
    $stream .= $n($cx - $rx) . ' ' . $n($cy - $k * $ry) . ' ' . $n($cx - $k * $rx) . ' ' . $n($cy - $ry) . ' ' . $n($cx) . ' ' . $n($cy - $ry) . " c\n";
    $stream .= $n($cx + $k * $rx) . ' ' . $n($cy - $ry) . ' ' . $n($cx + $rx) . ' ' . $n($cy - $k * $ry) . ' ' . $n($cx + $rx) . ' ' . $n($cy) . " c\n";
    return $stream . ($fill ? "f\n" : "S\n");
}

function room_planner_pdf_visual_polygon(array $points, bool $fill = false): string
{
    $n = static fn(float $value): string => room_planner_visual_number($value);
    $stream = $n($points[0]['x']) . ' ' . $n($points[0]['y']) . " m\n";
    foreach (array_slice($points, 1) as $point) $stream .= $n($point['x']) . ' ' . $n($point['y']) . " l\n";
    return $stream . ($fill ? "f\n" : "S\n");
}

function room_planner_pdf_visual_stream(array $plan): string
{
    $stream = "0 0.314 0.49 RG 0 0.314 0.49 rg\n";
    $stream .= room_planner_pdf_visual_text('SLT TECHNOLOGY GROUP - MODELLANSICHTEN', 42, 800, 15);
    $stream .= room_planner_pdf_visual_text('Massstablicher Grundriss / gespeicherte Meterkoordinaten', 42, 768, 11);
    $scale = min(490 / $plan['width'], 255 / $plan['length']);
    $originX = 42 + (511 - $plan['width'] * $scale) / 2; $originY = 480;
    $map = static fn(array $point): array => ['x' => $originX + $point['x'] * $scale, 'y' => $originY + $point['y'] * $scale];
    $outline=room_planner_outline($plan); $stream .= room_planner_pdf_visual_polygon(array_map($map,array_merge($outline,[$outline[0]])));
    $fov = room_planner_visual_camera_fov($plan['cameraId']);
    $camera = $map($plan['camera']);
    $stream .= "1 0.557 0.008 RG\n";
    foreach ([-$fov / 2, $fov / 2] as $degrees) {
        $end = $map(room_planner_polygon_ray($plan, $degrees * M_PI / 180));
        $stream .= room_planner_visual_number($camera['x']) . ' ' . room_planner_visual_number($camera['y']) . ' m ' . room_planner_visual_number($end['x']) . ' ' . room_planner_visual_number($end['y']) . " l S\n";
    }
    $stream .= "q\n" . room_planner_pdf_visual_polygon(array_map($map,array_merge($outline,[$outline[0]])));
    // Rebuild the closed room path as a clipping boundary, without painting it.
    $clipPath = room_planner_pdf_visual_polygon(array_map($map,array_merge($outline,[$outline[0]])));
    $stream .= substr($clipPath,0,-2) . "W n\n";
    if ($plan['microphoneId'] === 'shure-mxa920') {
        $bottomLeft = $map(['x' => $plan['microphone']['x'] - 4.57, 'y' => $plan['microphone']['y'] - 4.57]);
        $stream .= "0 0.314 0.49 RG [4 3] 0 d\n" . room_planner_visual_number($bottomLeft['x']) . ' ' . room_planner_visual_number($bottomLeft['y']) . ' ' . room_planner_visual_number(9.14 * $scale) . ' ' . room_planner_visual_number(9.14 * $scale) . " re S\n[] 0 d\n";
    }
    $stream .= "Q\n";
    $table = room_planner_visual_table($plan); $center = $map($plan['table']);
    $stream .= "0.42 0.45 0.48 rg 0.1 0.14 0.18 RG\n";
    if ($plan['tableShape'] === 'oval') $stream .= room_planner_pdf_visual_ellipse($center['x'], $center['y'], $table['width'] * $scale / 2, $table['length'] * $scale / 2, true);
    else $stream .= room_planner_visual_number($center['x'] - $table['width'] * $scale / 2) . ' ' . room_planner_visual_number($center['y'] - $table['length'] * $scale / 2) . ' ' . room_planner_visual_number($table['width'] * $scale) . ' ' . room_planner_visual_number($table['length'] * $scale) . " re f\n";
    $display=$map(room_planner_visual_display($plan));
    $stream .= "0 0.314 0.49 RG\n" . room_planner_visual_number($display['x']-$plan['displaySize']*.011*$scale) . ' ' . room_planner_visual_number($display['y']) . ' m ' . room_planner_visual_number($display['x']+$plan['displaySize']*.011*$scale) . ' ' . room_planner_visual_number($display['y']) . " l S\n";
    foreach(room_planner_visual_desk($plan) as $device) { $q=$map($device['point']); $stream .= "0 0.314 0.49 rg\n" . room_planner_visual_number($q['x']-3) . ' ' . room_planner_visual_number($q['y']-2) . " 6 4 re f\n" . room_planner_pdf_visual_text($device['label'],$q['x']+4,$q['y'],5); }
    $stream .= "0 0.314 0.49 rg\n";
    foreach (room_planner_visual_seats($plan) as $seat) {
        $point = $map($seat);
        $stream .= room_planner_pdf_visual_ellipse($point['x'], $point['y'], 3, 3, true);
        $stream .= "0 0 0 rg\n" . room_planner_pdf_visual_text($seat['label'], $point['x'] + 4, $point['y'] + 2, 5) . "0 0.314 0.49 rg\n";
    }
    $stream .= "0.1 0.14 0.18 rg\n" . room_planner_visual_number($camera['x'] - 5) . ' ' . room_planner_visual_number($camera['y'] - 2) . " 10 4 re f\n";
    if ($plan['microphoneId'] === 'shure-mxa920') { $mic = $map($plan['microphone']); $stream .= "1 1 1 rg 0 0.314 0.49 RG\n" . room_planner_visual_number($mic['x'] - 4) . ' ' . room_planner_visual_number($mic['y'] - 4) . " 8 8 re B\n"; }
    if (in_array($plan['speakerId'], ['yamaha-vxc4', 'front-column', 'front-point'], true)) foreach ($plan['speakers'] as $speaker) { $point = $map($speaker); $stream .= "1 1 1 rg 0 0.314 0.49 RG\n" . room_planner_pdf_visual_ellipse($point['x'], $point['y'], 3, 3) ; }

    $stream .= "0 0 0 rg\n" . room_planner_pdf_visual_text('Raeumliche Modellansicht / schematische Perspektive', 42, 420, 11);
    $project = room_planner_visual_projection($plan);
    $p = static function (array $point, float $z = 0) use ($project): array { $value = $project($point, $z); return ['x' => $value['x'] + 120, 'y' => $value['y'] + 190]; };
    $floor = array_map($p,room_planner_outline($plan));
    $stream .= "0.93 0.96 0.98 rg 0 0.314 0.49 RG\n" . room_planner_pdf_visual_polygon($floor, true);
    foreach (room_planner_outline($plan) as $i=>$a) { $b=room_planner_outline($plan)[($i+1)%count(room_planner_outline($plan))]; $wall=[$p($a),$p($b),$p($b,$plan['height']),$p($a,$plan['height'])]; $stream .= "0 0.314 0.49 RG\n" . room_planner_pdf_visual_polygon(array_merge($wall,[$wall[0]])); }
    $corners = [
        ['x' => $plan['table']['x'] - $table['width'] / 2, 'y' => $plan['table']['y'] - $table['length'] / 2],
        ['x' => $plan['table']['x'] + $table['width'] / 2, 'y' => $plan['table']['y'] - $table['length'] / 2],
        ['x' => $plan['table']['x'] + $table['width'] / 2, 'y' => $plan['table']['y'] + $table['length'] / 2],
        ['x' => $plan['table']['x'] - $table['width'] / 2, 'y' => $plan['table']['y'] + $table['length'] / 2],
    ];
    $top = array_map(static fn(array $point): array => $p($point, 0.74), $corners);
    $stream .= "0.42 0.45 0.48 rg 0.1 0.14 0.18 RG\n" . room_planner_pdf_visual_polygon($top, true);
    $stream .= room_planner_pdf_visual_polygon(array_merge($top, [$top[0]]));
    $stream .= "0 0.314 0.49 rg\n";
    foreach (room_planner_visual_seats($plan) as $seat) { $point = $p($seat, 0.45); $stream .= room_planner_pdf_visual_ellipse($point['x'], $point['y'], 2, 2, true); }
    $d=$p(room_planner_visual_display($plan),$plan['cameraHeight']+.185+$plan['displaySize']*.0125/2);
    $stream .= "0 0.314 0.49 RG\n" . room_planner_visual_number($d['x']-12) . ' ' . room_planner_visual_number($d['y']-7) . " 24 14 re S\n" . room_planner_pdf_visual_text('SLT AV',$d['x']-9,$d['y']-2,5);
    foreach(room_planner_visual_desk($plan) as $device) { $q=$p($device['point'],.82); $stream .= "0 0.314 0.49 rg\n" . room_planner_visual_number($q['x']-3) . ' ' . room_planner_visual_number($q['y']-2) . " 6 4 re f\n" . room_planner_pdf_visual_text($device['label'],$q['x']+4,$q['y'],5); }
    $camera3d = $p($plan['camera'], $plan['cameraHeight']);
    $stream .= "0.1 0.14 0.18 rg\n" . room_planner_visual_number($camera3d['x'] - 5) . ' ' . room_planner_visual_number($camera3d['y'] - 3) . " 10 6 re f\n";
    $stream .= "0 0 0 rg\n" . room_planner_pdf_visual_text('Kamera', $camera3d['x'] + 8, $camera3d['y'] + 2, 7);
    if (in_array($plan['speakerId'], ['front-column', 'front-point'], true)) foreach ($plan['speakers'] as $speaker) {
        $point = $p($speaker, min($plan['height'] - .5, $plan['cameraHeight'] + .7));
        $h = $plan['speakerId'] === 'front-column' ? 16 : 6;
        $stream .= room_planner_visual_number($point['x']-2) . ' ' . room_planner_visual_number($point['y']-$h/2) . ' 4 ' . $h . " re f\n";
    }
    $stream .= room_planner_pdf_visual_text('Nur parametrisches Modell. Keine importierte Hintergrunddatei enthalten.', 42, 100, 8);
    $stream .= room_planner_pdf_visual_text('Geometrische Arbeitsgrundlage; Vor-Ort-, Audio- und CAD-Fachpruefung bleiben erforderlich.', 42, 84, 8);
    return $stream;
}
