<?php
require_once __DIR__ . '/../config/database.php';

try {
    $pdo = getDbConnection();
    $branchId = $_GET['branch_id'] ?? 'all';
    $whereBranch = $branchId !== 'all' ? "WHERE branch_id = :branch_id" : "";
    $params = $branchId !== 'all' ? [':branch_id' => $branchId] : [];

    // Income Statement totals
    $salesStmt = $pdo->prepare(
        "SELECT COALESCE(SUM(total), 0) AS revenue,
                COALESCE(SUM(buying_price * quantity), 0) AS cogs,
                COALESCE(SUM(profit), 0) AS gross_profit
         FROM sales {$whereBranch}"
    );
    $salesStmt->execute($params);
    $salesTotals = $salesStmt->fetch();

    $expStmt = $pdo->prepare(
        "SELECT COALESCE(SUM(CASE WHEN is_personal_drawing = 0 THEN amount ELSE 0 END), 0) AS business_expenses,
                COALESCE(SUM(CASE WHEN is_personal_drawing = 1 THEN amount ELSE 0 END), 0) AS personal_drawings
         FROM expenses {$whereBranch}"
    );
    $expStmt->execute($params);
    $expTotals = $expStmt->fetch();

    $grossProfit = (float)$salesTotals['gross_profit'];
    $businessExpenses = (float)$expTotals['business_expenses'];
    $netProfit = $grossProfit - $businessExpenses;

    echo json_encode([
        'ok' => true,
        'incomeStatement' => [
            'revenue' => (float)$salesTotals['revenue'],
            'cogs' => (float)$salesTotals['cogs'],
            'grossProfit' => $grossProfit,
            'operatingExpenses' => $businessExpenses,
            'netProfit' => $netProfit,
        ],
        'personalDrawings' => (float)$expTotals['personal_drawings'],
    ]);
} catch (Throwable $e) {
    http_response_code(500);
    echo json_encode(['ok' => false, 'error' => $e->getMessage()]);
}
