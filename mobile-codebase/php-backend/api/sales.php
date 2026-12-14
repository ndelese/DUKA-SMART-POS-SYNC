<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $method = $_SERVER['REQUEST_METHOD'];

    if ($method === 'GET') {
        $stmt = $pdo->query("SELECT * FROM sales ORDER BY client_timestamp DESC LIMIT 100");
        echo json_encode(['ok' => true, 'sales' => $stmt->fetchAll()]);
        exit;
    }

    if ($method === 'POST') {
        $body = readJsonBody();
        $pdo->beginTransaction();

        $prodStmt = $pdo->prepare("SELECT * FROM products WHERE id = :id FOR UPDATE");
        $prodStmt->execute([':id' => $body['productId']]);
        $product = $prodStmt->fetch();

        if (!$product || (int)$product['quantity'] < (int)$body['quantity']) {
            $pdo->rollBack();
            http_response_code(400);
            echo json_encode(['ok' => false, 'error' => 'Insufficient stock']);
            exit;
        }

        $qty = (int)$body['quantity'];
        $selling = (float)$body['sellingPrice'];
        $buying = (float)$product['buying_price'];
        $total = $selling * $qty;
        $profit = $total - ($buying * $qty);
        $saleId = $body['id'] ?? ('sale-' . uniqid());

        $ins = $pdo->prepare(
            "INSERT INTO sales (id, branch_id, product_id, quantity, buying_price, selling_price, total, profit, payment_method, credit_mode, customer_id, user_id, client_timestamp)
             VALUES (:id, :branch_id, :product_id, :qty, :buying, :selling, :total, :profit, :method, :cmode, :cid, :uid, NOW())"
        );
        $ins->execute([
            ':id' => $saleId,
            ':branch_id' => $product['branch_id'],
            ':product_id' => $product['id'],
            ':qty' => $qty,
            ':buying' => $buying,
            ':selling' => $selling,
            ':total' => $total,
            ':profit' => $profit,
            ':method' => $body['paymentMethod'] ?? 'cash',
            ':cmode' => $body['creditMode'] ?? null,
            ':cid' => $body['customerId'] ?? null,
            ':uid' => $body['userId'] ?? 'user-owner',
        ]);

        $upd = $pdo->prepare("UPDATE products SET quantity = quantity - :qty, sold_units = sold_units + :qty WHERE id = :id");
        $upd->execute([':qty' => $qty, ':id' => $product['id']]);

        $pdo->commit();
        echo json_encode(['ok' => true, 'id' => $saleId, 'total' => $total, 'profit' => $profit]);
    }
} catch (Throwable $e) {
    if (isset($pdo) && $pdo->inTransaction()) {
        $pdo->rollBack();
    }
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
