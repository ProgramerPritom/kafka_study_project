CREATE DATABASE IF NOT EXISTS orders_db;
USE orders_db;

-- Inventory / Products Table
CREATE TABLE IF NOT EXISTS inventory (
    id VARCHAR(50) PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    stock INT NOT NULL,
    price DECIMAL(10, 2) NOT NULL
);

-- Orders Table
CREATE TABLE IF NOT EXISTS orders (
    id VARCHAR(50) PRIMARY KEY,
    product_id VARCHAR(50) NOT NULL,
    quantity INT NOT NULL,
    status VARCHAR(50) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    FOREIGN KEY (product_id) REFERENCES inventory(id)
);

-- Seed Initial 3 Products
INSERT INTO inventory (id, name, stock, price) VALUES
('P1', 'Wireless Mouse', 10, 25.00),
('P2', 'Mechanical Keyboard', 5, 85.00),
('P3', 'Gaming Headset', 0, 45.00)
ON DUPLICATE KEY UPDATE id=id;
