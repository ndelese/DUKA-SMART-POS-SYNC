USE dukasmart_pos;

INSERT INTO branches (id, name, location, manager_name) VALUES
('branch-kariakoo', 'Kariakoo Main', 'Dar es Salaam', 'Juma Mwinyi'),
('branch-buguruni', 'Buguruni Shop', 'Dar es Salaam', 'Amina Hassan')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO users (id, branch_id, name, username, pin_hash, role, permission) VALUES
('user-owner', 'branch-kariakoo', 'Juma Mwinyi', 'juma_owner', '1234', 'owner', 'full'),
('user-amina', 'branch-buguruni', 'Amina Hassan', 'amina_sales', '1111', 'staff', 'insert_only'),
('user-baraka', 'branch-kariakoo', 'Baraka Peter', 'baraka_viewer', '2222', 'staff', 'read_only')
ON DUPLICATE KEY UPDATE name = VALUES(name);

INSERT INTO products (id, branch_id, name, category, buying_price, selling_price, opening_stock, purchases, quantity, sold_units, low_stock_threshold, is_quick_sale) VALUES
('prod-1', 'branch-kariakoo', 'Azam Cola 350ml (Crate 24)', 'drinks', 12000, 15500, 40, 25, 18, 47, 12, 1),
('prod-2', 'branch-kariakoo', 'Sembe 5kg (Azania)', 'groceries', 7200, 9000, 50, 30, 22, 58, 15, 1),
('prod-3', 'branch-kariakoo', 'Cooking Oil 5L (Korie)', 'groceries', 18500, 22500, 20, 10, 7, 23, 8, 1),
('prod-4', 'branch-kariakoo', 'Kitenge Dress Fabric (Piece)', 'clothing', 14000, 24000, 25, 0, 22, 3, 5, 0),
('prod-5', 'branch-buguruni', 'Uhai Water 500ml (Pack 12)', 'drinks', 4200, 6000, 60, 40, 26, 74, 20, 1),
('prod-6', 'branch-buguruni', 'Sugar 1kg (Kilombero)', 'groceries', 2800, 3500, 80, 40, 9, 111, 15, 1)
ON DUPLICATE KEY UPDATE quantity = VALUES(quantity);

INSERT INTO subscriptions (plan, price_tzs, expires_at) VALUES
('trial', 30000, DATE_ADD(CURDATE(), INTERVAL 7 DAY));
