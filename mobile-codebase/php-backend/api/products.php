<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $branchId = $_GET['branch_id'] ?? 'all';
        if ($branchId !== 'all') {
            $stmt = $pdo->prepare("SELECT * FROM products WHERE branch_id = :b ORDER BY name ASC");
            $stmt->execute([':b' => $branchId]);
        } else {
            $stmt = $pdo->query("SELECT * FROM products ORDER BY name ASC");
        }
        $rows = $stmt->fetchAll();
        foreach ($rows as &$r) {
            $cogs = (float)$r['sold_units'] * (float)$r['buying_price'];
            $avgUnits = max(1, ((int)$r['opening_stock'] + (int)$r['quantity']) / 2);
            $avgVal = $avgUnits * (float)$r['buying_price'];
            $r['turnover_rate'] = $avgVal > 0 ? round($cogs / $avgVal, 2) : 0;
        }
        echo json_encode(['ok' => true, 'products' => $rows]);
        exit;
    }

    if ($method === 'POST') {
        $body = readJsonBody();
        $id = $body['id'] ?? ('prod-' . uniqid());
        $stmt = $pdo->prepare(
            "INSERT INTO products (id, branch_id, name, category, buying_price, selling_price, opening_stock, purchases, quantity, low_stock_threshold, is_quick_sale)
             VALUES (:id, :branch_id, :name, :category, :buying, :selling, :qty, 0, :qty, :threshold, :quick)
             ON DUPLICATE KEY UPDATE name = VALUES(name), buying_price = VALUES(buying_price), selling_price = VALUES(selling_price), quantity = VALUES(quantity), low_stock_threshold = VALUES(low_stock_threshold)"
        );
        $stmt->execute([
            ':id' => $id,
            ':branch_id' => $body['branchId'] ?? 'branch-kariakoo',
            ':name' => $body['name'],
            ':category' => $body['category'] ?? 'groceries',
            ':buying' => (float)$body['buyingPrice'],
            ':selling' => (float)$body['sellingPrice'],
            ':qty' => (int)$body['quantity'],
            ':threshold' => (int)($body['lowStockThreshold'] ?? 10),
            ':quick' => !empty($body['isQuickSale']) ? 1 : 0,
        ]);
        echo json_encode(['ok' => true, 'id' => $id]);
    }
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
