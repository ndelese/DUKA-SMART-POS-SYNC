-- DukaSmart POS & Business Management System
-- MySQL 8.0+ Relational Database Schema

CREATE DATABASE IF NOT EXISTS dukasmart_pos CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
USE dukasmart_pos;

CREATE TABLE branches (
  id VARCHAR(64) PRIMARY KEY,
  name VARCHAR(120) NOT NULL,
  location VARCHAR(120) NOT NULL,
  manager_name VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE users (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  name VARCHAR(120) NOT NULL,
  username VARCHAR(80) NOT NULL UNIQUE,
  pin_hash VARCHAR(255) NOT NULL,
  role ENUM('owner', 'staff') NOT NULL DEFAULT 'staff',
  permission ENUM('full', 'insert_only', 'read_only') NOT NULL DEFAULT 'insert_only',
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE products (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  name VARCHAR(160) NOT NULL,
  category ENUM('drinks', 'groceries', 'clothing', 'wholesale', 'other') NOT NULL DEFAULT 'groceries',
  buying_price DECIMAL(14,2) NOT NULL,
  selling_price DECIMAL(14,2) NOT NULL,
  opening_stock INT NOT NULL DEFAULT 0,
  purchases INT NOT NULL DEFAULT 0,
  quantity INT NOT NULL DEFAULT 0,
  sold_units INT NOT NULL DEFAULT 0,
  low_stock_threshold INT NOT NULL DEFAULT 10,
  is_quick_sale TINYINT(1) NOT NULL DEFAULT 1,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE product_bundles (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  name VARCHAR(160) NOT NULL,
  product_ids JSON NOT NULL,
  normal_total DECIMAL(14,2) NOT NULL,
  bundle_price DECIMAL(14,2) NOT NULL,
  active TINYINT(1) NOT NULL DEFAULT 1,
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE credit_customers (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  name VARCHAR(120) NOT NULL,
  phone VARCHAR(40) NOT NULL,
  total_owed DECIMAL(14,2) NOT NULL DEFAULT 0,
  paid_on_time_count INT NOT NULL DEFAULT 0,
  late_count INT NOT NULL DEFAULT 0,
  due_date DATE NOT NULL,
  credit_mode ENUM('full_credit', 'profit_only') NOT NULL DEFAULT 'full_credit',
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE supplier_payables (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  supplier_name VARCHAR(140) NOT NULL,
  phone VARCHAR(40),
  amount_owed DECIMAL(14,2) NOT NULL,
  due_date DATE NOT NULL,
  term_days INT NOT NULL DEFAULT 30,
  status ENUM('unpaid', 'paid') NOT NULL DEFAULT 'unpaid',
  FOREIGN KEY (branch_id) REFERENCES branches(id)
);

CREATE TABLE sales (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  quantity INT NOT NULL,
  buying_price DECIMAL(14,2) NOT NULL,
  selling_price DECIMAL(14,2) NOT NULL,
  total DECIMAL(14,2) NOT NULL,
  profit DECIMAL(14,2) NOT NULL,
  payment_method ENUM('cash', 'mpesa', 'airtel_money', 'tigo_pesa', 'credit') NOT NULL,
  credit_mode ENUM('full_credit', 'profit_only') NULL,
  customer_id VARCHAR(64) NULL,
  user_id VARCHAR(64) NOT NULL,
  client_timestamp DATETIME NOT NULL,
  synced_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (product_id) REFERENCES products(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE expenses (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  type ENUM('rent', 'transport', 'utilities', 'salaries', 'taxes', 'personal_drawing', 'other') NOT NULL,
  is_personal_drawing TINYINT(1) NOT NULL DEFAULT 0,
  description VARCHAR(255) NOT NULL,
  amount DECIMAL(14,2) NOT NULL,
  expense_date DATE NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (user_id) REFERENCES users(id)
);

CREATE TABLE stock_audits (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  product_id VARCHAR(64) NOT NULL,
  expected_stock INT NOT NULL,
  actual_stock INT NOT NULL,
  missing_units INT NOT NULL,
  loss_value DECIMAL(14,2) NOT NULL,
  theft_alert TINYINT(1) NOT NULL DEFAULT 0,
  audited_by VARCHAR(120) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
  FOREIGN KEY (branch_id) REFERENCES branches(id),
  FOREIGN KEY (product_id) REFERENCES products(id)
);

CREATE TABLE audit_logs (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  action_type ENUM('sale', 'stock_edit', 'deletion', 'audit', 'expense', 'payment', 'login') NOT NULL,
  details_en TEXT NOT NULL,
  details_sw TEXT NOT NULL,
  user_id VARCHAR(64) NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE subscriptions (
  id INT AUTO_INCREMENT PRIMARY KEY,
  plan ENUM('trial', 'basic', 'pro') NOT NULL DEFAULT 'trial',
  price_tzs INT NOT NULL DEFAULT 30000,
  payment_provider ENUM('mpesa', 'airtel_money', 'tigo_pesa') NULL,
  phone VARCHAR(40) NULL,
  expires_at DATE NOT NULL,
  updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP ON UPDATE CURRENT_TIMESTAMP
);

CREATE TABLE customer_feedback (
  id VARCHAR(64) PRIMARY KEY,
  branch_id VARCHAR(64) NOT NULL,
  customer_name VARCHAR(120) NOT NULL,
  rating TINYINT NOT NULL,
  comment TEXT NOT NULL,
  created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
