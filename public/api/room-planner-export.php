<?php
declare(strict_types=1);

require_once __DIR__ . '/room-planner-visuals.php';

/** R12-compatible entities in metres, generated only from the owned stored model. */
function room_planner_dxf(array $plan): string
{
    $pair = static fn(int $code, string|float|int $value): string => $code . "\n" . $value . "\n";
    $line = static fn(string $layer, array $a, array $b): string => $pair(0, 'LINE') . $pair(8, $layer) . $pair(10, $a['x']) . $pair(20, $a['y']) . $pair(30, 0) . $pair(11, $b['x']) . $pair(21, $b['y']) . $pair(31, 0);
    $circle = static fn(string $layer, array $p, float $r): string => $pair(0, 'CIRCLE') . $pair(8, $layer) . $pair(10, $p['x']) . $pair(20, $p['y']) . $pair(30, 0) . $pair(40, $r);
    $text = static fn(array $p, string $label): string => $pair(0, 'TEXT') . $pair(8, 'BESCHRIFTUNG') . $pair(10, $p['x']) . $pair(20, $p['y']) . $pair(30, 0) . $pair(40, 0.18) . $pair(1, preg_replace('/[^\x20-\x7E]/', '?', $label) ?? '');
    $corners = room_planner_outline($plan);
    $entities = '';
    foreach ($corners as $i => $corner) $entities .= $line('RAUM', $corner, $corners[($i + 1) % count($corners)]);
    $table = room_planner_visual_table($plan);
    $corners = [];
    foreach ([[-1, -1], [1, -1], [1, 1], [-1, 1]] as [$x, $y]) $corners[] = ['x' => $plan['table']['x'] + $x * $table['width'] / 2, 'y' => $plan['table']['y'] + $y * $table['length'] / 2];
    foreach ($corners as $i => $corner) $entities .= $line('TISCH', $corner, $corners[($i + 1) % 4]);
    foreach (room_planner_visual_seats($plan) as $seat) $entities .= $circle('STUEHLE', $seat, 0.24) . $text(['x' => $seat['x'] - 0.1, 'y' => $seat['y']], $seat['label']);
    $display = room_planner_visual_display($plan);
    $entities .= $line('DISPLAY',['x'=>$display['x']-$plan['displaySize']*.011,'y'=>$display['y']],['x'=>$display['x']+$plan['displaySize']*.011,'y'=>$display['y']]) . $text($display,'Display');
    foreach (room_planner_visual_desk($plan) as $device) $entities .= $line($device['layer'], ['x'=>$device['point']['x']-.15,'y'=>$device['point']['y']-.07],['x'=>$device['point']['x']+.15,'y'=>$device['point']['y']+.07]) . $text($device['point'],$device['label']);
    $entities .= $circle('KAMERA', $plan['camera'], 0.12) . $text(['x' => $plan['camera']['x'] + 0.15, 'y' => $plan['camera']['y']], $plan['cameraId']);
    if ($plan['microphoneId'] === 'shure-mxa920') $entities .= $circle('MIKROFON', $plan['microphone'], 0.3) . $text(['x' => $plan['microphone']['x'] + 0.35, 'y' => $plan['microphone']['y']], 'MXA920');
    if (in_array($plan['speakerId'], ['yamaha-vxc4', 'front-column', 'front-point'], true)) foreach ($plan['speakers'] as $speaker) $entities .= $circle('LAUTSPRECHER', $speaker, 0.12) . $text(['x'=>$speaker['x']+.15,'y'=>$speaker['y']],$plan['speakerId']);
    return $pair(0, 'SECTION') . $pair(2, 'ENTITIES') . $entities . $pair(0, 'ENDSEC') . $pair(0, 'EOF');
}