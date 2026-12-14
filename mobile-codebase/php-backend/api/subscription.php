<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT * FROM subscriptions ORDER BY id DESC LIMIT 1");
        $sub = $stmt->fetch();
        $expired = $sub ? (strtotime($sub['expires_at']) < strtotime(date('Y-m-d'))) : false;
        echo json_encode(['ok' => true, 'subscription' => $sub, 'expired' => $expired]);
        exit;
    }

    if ($method === 'POST') {
        $body = readJsonBody();
        $plan = ($body['plan'] ?? 'pro') === 'basic' ? 'basic' : 'pro';
        $price = $plan === 'basic' ? 20000 : 30000;
        $provider = $body['provider'] ?? 'mpesa';
        $phone = $body['phone'] ?? '';

        $stmt = $pdo->prepare(
            "INSERT INTO subscriptions (plan, price_tzs, payment_provider, phone, expires_at)
             VALUES (:plan, :price, :provider, :phone, DATE_ADD(CURDATE(), INTERVAL 30 DAY))"
        );
        $stmt->execute([
            ':plan' => $plan,
            ':price' => $price,
            ':provider' => $provider,
            ':phone' => $phone,
        ]);

        echo json_encode(['ok' => true, 'plan' => $plan, 'priceTzs' => $price, 'provider' => $provider]);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
