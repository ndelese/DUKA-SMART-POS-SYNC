<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $body = readJsonBody();
    $pin = trim((string)($body['pin'] ?? ''));
    $username = trim((string)($body['username'] ?? ''));

    if ($pin === '') {
        http_response_code(400);
        echo json_encode(['ok' => false, 'error' => 'PIN is required']);
        exit;
    }

    if ($username !== '') {
        $stmt = $pdo->prepare("SELECT id, branch_id, name, username, role, permission FROM users WHERE username = :u AND pin_hash = :p LIMIT 1");
        $stmt->execute([':u' => $username, ':p' => $pin]);
    } else {
        $stmt = $pdo->prepare("SELECT id, branch_id, name, username, role, permission FROM users WHERE pin_hash = :p LIMIT 1");
        $stmt->execute([':p' => $pin]);
    }

    $user = $stmt->fetch();
    if (!$user) {
        http_response_code(401);
        echo json_encode(['ok' => false, 'error' => 'Invalid PIN']);
        exit;
    }

    echo json_encode(['ok' => true, 'user' => $user]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
