<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $body = readJsonBody();

    $productId = $body['productId'] ?? '';
    $actualStock = (int)($body['actualStock'] ?? 0);
    $auditedBy = $body['auditedBy'] ?? 'Owner';

    $stmt = $pdo->prepare("SELECT * FROM products WHERE id = :id LIMIT 1");
    $stmt->execute([':id' => $productId]);
    $product = $stmt->fetch();

    if (!$product) {
        http_response_code(404);
        echo json_encode(['ok' => false, 'error' => 'Product not found']);
        exit;
    }

    // Formula: Expected Stock = Opening Stock + Purchases - Sales
    $expectedStock = (int)$product['opening_stock'] + (int)$product['purchases'] - (int)$product['sold_units'];
    $missingUnits = max(0, $expectedStock - $actualStock);
    $theftAlert = $actualStock < $expectedStock ? 1 : 0;
    $lossValue = $missingUnits * (float)$product['buying_price'];

    $auditId = 'audit-' . uniqid();
    $ins = $pdo->prepare(
        "INSERT INTO stock_audits (id, branch_id, product_id, expected_stock, actual_stock, missing_units, loss_value, theft_alert, audited_by)
         VALUES (:id, :branch_id, :product_id, :expected, :actual, :missing, :loss, :alert, :by)"
    );
    $ins->execute([
        ':id' => $auditId,
        ':branch_id' => $product['branch_id'],
        ':product_id' => $productId,
        ':expected' => $expectedStock,
        ':actual' => $actualStock,
        ':missing' => $missingUnits,
        ':loss' => $lossValue,
        ':alert' => $theftAlert,
        ':by' => $auditedBy,
    ]);

    $upd = $pdo->prepare("UPDATE products SET quantity = :actual WHERE id = :id");
    $upd->execute([':actual' => $actualStock, ':id' => $productId]);

    echo json_encode([
        'ok' => true,
        'auditId' => $auditId,
        'expectedStock' => $expectedStock,
        'actualStock' => $actualStock,
        'missingUnits' => $missingUnits,
        'lossValue' => $lossValue,
        'theftAlert' => (bool)$theftAlert,
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
