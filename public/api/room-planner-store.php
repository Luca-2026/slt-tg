<?php
declare(strict_types=1);

require_once __DIR__ . '/room-planner-config.php';

final class RoomPlannerStore
{
    private string $path;
    private ?PDO $pdo = null;

    public function __construct(string $path)
    {
        $this->path = $path;
        $directory = dirname($path);
        if (!is_dir($directory) && !mkdir($directory, 0750, true) && !is_dir($directory)) {
            throw new RuntimeException('Storage directory cannot be created');
        }
        room_planner_private_directory($directory);
        if (is_link($path) || is_link($path . '.lock')) throw new RuntimeException('Storage symlinks are not allowed');
        if (file_exists($path) && !is_file($path)) throw new RuntimeException('Storage must be a regular file');
        if (str_ends_with(strtolower($path), '.sqlite')) {
            if (!class_exists('PDO') || !in_array('sqlite', PDO::getAvailableDrivers(), true)) throw new RuntimeException('SQLite unavailable; configure a JSON path instead');
            $this->pdo = new PDO('sqlite:' . $path, null, null, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
            $this->pdo->exec('PRAGMA journal_mode=WAL');
            $this->pdo->exec('CREATE TABLE IF NOT EXISTS room_plans (
                id TEXT PRIMARY KEY,
                edit_hash TEXT NOT NULL,
                contact_json TEXT NOT NULL,
                plan_json TEXT NOT NULL,
                variants_json TEXT NOT NULL,
                status TEXT NOT NULL,
                created_at TEXT NOT NULL,
                updated_at TEXT NOT NULL
            )');
            chmod($path, 0640);
        }
        $this->verifyAvailable();
    }

    private function verifyAvailable(): void
    {
        if ($this->pdo) {
            $this->pdo->exec('BEGIN IMMEDIATE');
            try { $this->pdo->exec('UPDATE room_plans SET status = status WHERE 0'); }
            finally { $this->pdo->exec('ROLLBACK'); }
            return;
        }
        $this->readJson();
        $probe = tempnam(dirname($this->path), 'planner-health-');
        if ($probe === false) throw new RuntimeException('Storage cannot be written');
        $target = $probe . '.committed';
        try {
            chmod($probe, 0600);
            if (file_put_contents($probe, '{}', LOCK_EX) !== 2 || !rename($probe, $target) || file_get_contents($target) !== '{}') throw new RuntimeException('Storage health check failed');
        } finally {
            if (is_file($probe)) unlink($probe);
            if (is_file($target)) unlink($target);
        }
    }

    public function create(array $contact, array $plan, array $variants): array
    {
        $id = room_planner_uuid();
        $editToken = rtrim(strtr(base64_encode(random_bytes(32)), '+/', '-_'), '=');
        $now = gmdate('c');
        $record = [
            'id' => $id,
            'editHash' => hash('sha256', $editToken),
            'contact' => $contact,
            'plan' => $plan,
            'variants' => $variants,
            'status' => 'neu',
            'createdAt' => $now,
            'updatedAt' => $now,
        ];
        if ($this->pdo) {
            $statement = $this->pdo->prepare('INSERT INTO room_plans (id, edit_hash, contact_json, plan_json, variants_json, status, created_at, updated_at) VALUES (?, ?, ?, ?, ?, ?, ?, ?)');
            $statement->execute([$id, $record['editHash'], json_encode($contact, JSON_THROW_ON_ERROR), json_encode($plan, JSON_THROW_ON_ERROR), json_encode($variants, JSON_THROW_ON_ERROR), 'neu', $now, $now]);
        } else {
            $this->mutateJson(function (array $records) use ($record): array {
                $records[$record['id']] = $record;
                return $records;
            });
        }
        $record['editToken'] = $editToken;
        return $record;
    }

    public function owned(string $id, string $editToken): ?array
    {
        $record = $this->find($id);
        if (!$record || !hash_equals($record['editHash'], hash('sha256', $editToken))) {
            return null;
        }
        return $record;
    }

    public function update(string $id, string $editToken, array $plan, array $variants): ?array
    {
        $record = $this->owned($id, $editToken);
        if (!$record) {
            return null;
        }
        $record['plan'] = $plan;
        $record['variants'] = $variants;
        $record['updatedAt'] = gmdate('c');
        if ($this->pdo) {
            $statement = $this->pdo->prepare('UPDATE room_plans SET plan_json = ?, variants_json = ?, updated_at = ? WHERE id = ?');
            $statement->execute([json_encode($plan, JSON_THROW_ON_ERROR), json_encode($variants, JSON_THROW_ON_ERROR), $record['updatedAt'], $id]);
        } else {
            $this->mutateJson(function (array $records) use ($record): array {
                $records[$record['id']] = $record;
                return $records;
            });
        }
        return $record;
    }

    public function all(): array
    {
        if ($this->pdo) {
            $rows = $this->pdo->query('SELECT * FROM room_plans ORDER BY created_at DESC LIMIT 100')->fetchAll(PDO::FETCH_ASSOC);
            return array_map([$this, 'fromRow'], $rows);
        }
        $records = $this->readJson();
        $records = array_values($records);
        usort($records, static fn(array $a, array $b): int => strcmp($b['createdAt'], $a['createdAt']));
        return array_slice($records, 0, 100);
    }

    public function setStatus(string $id, string $status): bool
    {
        $record = $this->find($id);
        if (!$record) {
            return false;
        }
        $record['status'] = $status;
        $record['updatedAt'] = gmdate('c');
        if ($this->pdo) {
            $statement = $this->pdo->prepare('UPDATE room_plans SET status = ?, updated_at = ? WHERE id = ?');
            $statement->execute([$status, $record['updatedAt'], $id]);
        } else {
            $this->mutateJson(function (array $records) use ($record): array {
                $records[$record['id']] = $record;
                return $records;
            });
        }
        return true;
    }

    private function find(string $id): ?array
    {
        if ($this->pdo) {
            $statement = $this->pdo->prepare('SELECT * FROM room_plans WHERE id = ?');
            $statement->execute([$id]);
            $row = $statement->fetch(PDO::FETCH_ASSOC);
            return $row ? $this->fromRow($row) : null;
        }
        $records = $this->readJson();
        return $records[$id] ?? null;
    }

    private function fromRow(array $row): array
    {
        return [
            'id' => $row['id'],
            'editHash' => $row['edit_hash'],
            'contact' => json_decode($row['contact_json'], true, 512, JSON_THROW_ON_ERROR),
            'plan' => json_decode($row['plan_json'], true, 512, JSON_THROW_ON_ERROR),
            'variants' => json_decode($row['variants_json'], true, 512, JSON_THROW_ON_ERROR),
            'status' => $row['status'],
            'createdAt' => $row['created_at'],
            'updatedAt' => $row['updated_at'],
        ];
    }

    private function readJson(): array
    {
        $lock = fopen($this->path . '.lock', 'c');
        if (!$lock || !flock($lock, LOCK_SH)) {
            throw new RuntimeException('Storage cannot be locked');
        }
        try {
            if (!file_exists($this->path)) {
                return [];
            }
            $contents = file_get_contents($this->path);
            if ($contents === false || $contents === '') {
                throw new RuntimeException('Existing storage cannot be read');
            }
            $records = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
            if (!is_array($records)) {
                throw new RuntimeException('Storage is invalid');
            }
            return $records;
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }

    private function mutateJson(callable $mutation): void
    {
        $lock = fopen($this->path . '.lock', 'c');
        if (!$lock || !flock($lock, LOCK_EX)) {
            throw new RuntimeException('Storage cannot be locked');
        }
        try {
            $records = [];
            if (file_exists($this->path)) {
                $contents = file_get_contents($this->path);
                if ($contents === false || $contents === '') throw new RuntimeException('Existing storage cannot be read');
                $records = json_decode($contents, true, 512, JSON_THROW_ON_ERROR);
                if (!is_array($records)) throw new RuntimeException('Storage is invalid');
            }
            $records = $mutation($records);
            $json = json_encode($records, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE | JSON_THROW_ON_ERROR);
            $temporary = tempnam(dirname($this->path), 'planner-');
            if ($temporary === false || file_put_contents($temporary, $json, LOCK_EX) !== strlen($json)) {
                throw new RuntimeException('Storage cannot be written');
            }
            chmod($temporary, 0640);
            if (!rename($temporary, $this->path)) {
                unlink($temporary);
                throw new RuntimeException('Storage cannot be committed');
            }
        } finally {
            flock($lock, LOCK_UN);
            fclose($lock);
        }
    }
}
