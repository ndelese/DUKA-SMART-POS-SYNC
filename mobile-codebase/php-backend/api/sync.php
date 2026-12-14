<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $body = readJsonBody();

    $pdo->beginTransaction();
    $syncedSales = 0;
    $syncedExpenses = 0;

    if (!empty($body['sales']) && is_array($body['sales'])) {
        $stmt = $pdo->prepare(
            "INSERT INTO sales (id, branch_id, product_id, quantity, buying_price, selling_price, total, profit, payment_method, credit_mode, customer_id, user_id, client_timestamp)
             VALUES (:id, :branch_id, :product_id, :quantity, :buying_price, :selling_price, :total, :profit, :payment_method, :credit_mode, :customer_id, :user_id, :client_timestamp)
             ON DUPLICATE KEY UPDATE total = VALUES(total)"
        );
        $stockStmt = $pdo->prepare(
            "UPDATE products SET quantity = GREATEST(0, quantity - :qty), sold_units = sold_units + :qty WHERE id = :pid"
        );

        foreach ($body['sales'] as $sale) {
            $stmt->execute([
                ':id' => $sale['id'],
                ':branch_id' => $sale['branchId'],
                ':product_id' => $sale['productId'],
                ':quantity' => (int)$sale['quantity'],
                ':buying_price' => (float)$sale['buyingPrice'],
                ':selling_price' => (float)$sale['sellingPrice'],
                ':total' => (float)$sale['total'],
                ':profit' => (float)$sale['profit'],
                ':payment_method' => $sale['paymentMethod'],
                ':credit_mode' => $sale['creditMode'] ?? null,
                ':customer_id' => $sale['customerId'] ?? null,
                ':user_id' => $sale['userId'],
                ':client_timestamp' => date('Y-m-d H:i:s', strtotime($sale['timestamp'])),
            ]);
            $stockStmt->execute([
                ':qty' => (int)$sale['quantity'],
                ':pid' => $sale['productId'],
            ]);
            $syncedSales++;
        }
    }

    if (!empty($body['expenses']) && is_array($body['expenses'])) {
        $expStmt = $pdo->prepare(
            "INSERT INTO expenses (id, branch_id, type, is_personal_drawing, description, amount, expense_date, user_id)
             VALUES (:id, :branch_id, :type, :is_personal_drawing, :description, :amount, :expense_date, :user_id)
             ON DUPLICATE KEY UPDATE amount = VALUES(amount)"
        );

        foreach ($body['expenses'] as $exp) {
            $expStmt->execute([
                ':id' => $exp['id'],
                ':branch_id' => $exp['branchId'],
                ':type' => $exp['type'],
                ':is_personal_drawing' => !empty($exp['isPersonalDrawing']) ? 1 : 0,
                ':description' => $exp['description'],
                ':amount' => (float)$exp['amount'],
                ':expense_date' => $exp['date'],
                ':user_id' => $exp['userId'],
            ]);
            $syncedExpenses++;
        }
    }

    $pdo->commit();
    echo json_encode([
        'ok' => true,
        'syncedSales' => $syncedSales,
        'syncedExpenses' => $syncedExpenses,
        'serverTime' => date('c'),
    ]);
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
