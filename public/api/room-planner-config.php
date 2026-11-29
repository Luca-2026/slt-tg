<?php
declare(strict_types=1);

/** Canonical paths, including symlinks, must remain outside the served tree. */
function room_planner_private_directory(string $directory): string
{
    $root = realpath($_SERVER['DOCUMENT_ROOT'] ?? dirname(__DIR__));
    if ($root === false || $root === '') $root = realpath(dirname(__DIR__));
    $resolved = realpath($directory);
    if ($root === false || $resolved === false || $resolved === $root || str_starts_with($resolved, $root . DIRECTORY_SEPARATOR)) {
        throw new RuntimeException('Private planner directory required');
    }
    return $resolved;
}

function room_planner_config(): array
{
    static $config = null;
    if (is_array($config)) return $config;
    $path = getenv('SLT_PLANNER_CONFIG') ?: dirname(__DIR__, 2) . '/slt-private/room-planner-config.json';
    if (!is_file($path)) {
        if (getenv('SLT_PLANNER_CONFIG')) throw new RuntimeException('Planner configuration missing');
        return $config = [];
    }
    $resolved = realpath($path);
    if ($resolved === false) throw new RuntimeException('Planner configuration unavailable');
    room_planner_private_directory(dirname($resolved));
    $raw = file_get_contents($resolved);
    if ($raw === false || strlen($raw) > 16384) throw new RuntimeException('Planner configuration invalid');
    $values = json_decode($raw, true, 8, JSON_THROW_ON_ERROR);
    if (!is_array($values) || array_is_list($values)) throw new RuntimeException('Planner configuration invalid');
    $allowed = ['SLT_PLANNER_STORAGE', 'SLT_PLANNER_REVIEW_TOKEN', 'SLT_PLANNER_AI_URL', 'SLT_PLANNER_AI_PROXY_SECRET', 'SLT_PLANNER_LATEX', 'SLT_PLANNER_PDFLATEX', 'SLT_PLANNER_DWGREAD'];
    foreach ($values as $key => $value) {
        if (!in_array($key, $allowed, true) || !is_string($value)) throw new RuntimeException('Planner configuration invalid');
    }
    return $config = $values;
}

function room_planner_setting(string $name): string|false
{
    $config = room_planner_config();
    $environment = getenv($name);
    return $environment !== false ? $environment : ($config[$name] ?? false);
}