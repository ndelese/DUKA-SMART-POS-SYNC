# DukaSmart POS — React Native (JavaScript) + PHP + MySQL Source

This folder contains the native Android React Native (JavaScript), PHP REST API, and MySQL database schema matching the live interactive mobile web application.

## Structure
- `mysql/schema.sql` — MySQL 8.0 database schema (branches, users, products, bundles, sales, expenses, credit_customers, supplier_payables, stock_audits, audit_logs, subscriptions, customer_feedback).
- `php-backend/config/database.php` — PDO MySQL connection and JSON request/CORS helpers.
- `php-backend/api/sync.php` — Offline-first batch sync endpoint with conflict resolution and stock updates.
- `php-backend/api/fraud_audit.php` — Stock mismatch (`Expected = Opening + Purchases - Sales`) theft detector.
- `php-backend/api/reports.php` — Income Statement, Operating Expenses, and Personal Drawings reporting endpoint.
- `react-native/App.js` — React Native JS entry with ENG/SW language switching and bottom tab navigation.
- `react-native/src/screens/SalesFormScreen.js` — POS sale entry form with auto-calculated totals and Mobile Money/Credit options.
- `react-native/src/screens/StockAuditScreen.js` — Physical stock count theft audit screen.
- `react-native/src/services/offlineDb.js` — Local offline storage queue and PHP API sync client.
