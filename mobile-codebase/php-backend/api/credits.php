<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $customers = $pdo->query("SELECT * FROM credit_customers ORDER BY total_owed DESC")->fetchAll();
        foreach ($customers as &$c) {
            $total = (int)$c['paid_on_time_count'] + (int)$c['late_count'];
            $ratio = $total > 0 ? ((int)$c['paid_on_time_count'] / $total) : 0.7;
            $c['grade'] = $ratio >= 0.8 ? 'A' : ($ratio >= 0.5 ? 'B' : 'C');
        }
        $suppliers = $pdo->query("SELECT * FROM supplier_payables ORDER BY due_date ASC")->fetchAll();
        echo json_encode(['ok' => true, 'customers' => $customers, 'suppliers' => $suppliers]);
        exit;
    }

    if ($method === 'POST') {
        $body = readJsonBody();
        $action = $body['action'] ?? '';
        if ($action === 'repay_customer') {
            $stmt = $pdo->prepare("UPDATE credit_customers SET total_owed = GREATEST(0, total_owed - :amt), paid_on_time_count = paid_on_time_count + 1 WHERE id = :id");
            $stmt->execute([':amt' => (float)$body['amount'], ':id' => $body['customerId']]);
            echo json_encode(['ok' => true]);
            exit;
        }
        if ($action === 'pay_supplier') {
            $stmt = $pdo->prepare("UPDATE supplier_payables SET status = 'paid' WHERE id = :id");
            $stmt->execute([':id' => $body['supplierId']]);
            echo json_encode(['ok' => true]);
            exit;
        }
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
