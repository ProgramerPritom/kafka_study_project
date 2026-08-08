# ⚡ Kafka Order Pipeline & Real-Time E-Commerce Microservices

> **Project Goal:** Master Event-Driven Architecture, Apache Kafka (KRaft mode), Redis Cache-Aside Caching, MySQL relational storage, WebSockets, and Production-Grade Reliability through a hands-on E-Commerce pipeline.

---

## 🎯 1. Project Targets & Core Objectives (আমাদের মূল লক্ষ্য)

1. **Understand Event-Driven Microservices:** Decouple order placement from inventory processing and user notifications.
2. **Master Apache Kafka:** Understand Producers, Consumers, Consumer Groups, Topics, Partition Keys, and Event Streaming.
3. **High-Performance Caching:** Implement the **Cache-Aside Pattern** using Redis to reduce MySQL read loads.
4. **Real-time Push:** Stream Kafka events directly to a React frontend via Socket.IO WebSockets.
5. **Production Reliability (Upcoming):** Implement **Idempotent Consumers** (message deduplication) and **Dead Letter Queue (DLQ)** for zero data loss.

---

## 🏗️ 2. System Architecture & Topology (সিস্টেমের কাজের ফ্লো)

```
                       [ Customer Browser / React UI (Port 5173) ]
                                      │              ▲
                       POST /orders   │              │ Socket.IO WebSockets
                       (Instant Buy)  ▼              │ (order-update event)
                             ┌────────────────┐ ┌───────────────────────────┐
                             │ Order Service  │ │   Notification Service    │
                             │   (Producer)   │ │  (WebSocket Bridge :5000) │
                             │  (Port 4000)   │ └─────────────▲─────────────┘
                             └───────┬────────┘               │
                                     │                        │
                              Produce│                        │ Consume
                               Event │                        │ Event
                                     ▼                        │
                         ┌────────────────────────────────────────┐
                         │       Apache Kafka Cluster (Docker)    │
                         │                                        │
                         │  • Topic: order.created                │
                         │  • Topic: inventory.updated            │
                         └───────────────────┬────────────────────┘
                                             │
                                      Consume│
                                       Event │
                                             ▼
                             ┌────────────────────────────────┐
                             │       Inventory Consumer       │
                             │   (Group: inventory-group)     │
                             └───────┬────────────────┬───────┘
                                     │                │
                        Cache-Aside  │                │ Update / Insert
                        Read & Write │                │ Order Status
                                     ▼                ▼
                               ┌───────────┐    ┌───────────┐
                               │   Redis   │    │   MySQL   │
                               │  (Cache)  │    │ (Database)│
                               └───────────┘    └───────────┘
```

---

## ✅ 3. What We Have Accomplished So Far (আমরা কী কী সম্পন্ন করেছি)

### **Phase 0 — Environment Setup (Completed)**
- [x] Docker Compose configured with **Apache Kafka 3.7.0** (KRaft Mode - Zookeeperless), **Kafka UI**, **Redis**, **MySQL 8**, and **phpMyAdmin**.
- [x] Auto-database initialization script (`mysql-init/init.sql`) creating `inventory` and `orders` tables with initial product seed data (`P1`, `P2`, `P3`).

### **Phase 1 — Order Service (Producer) (Completed)**
- [x] Scaffolded `order-service` Express application running on **Port 4000** (resolved Windows Hyper-V port exclusion).
- [x] Built `POST /orders` REST API endpoint using Node `crypto.randomUUID()`.
- [x] Connected KafkaJS Producer on startup and published order events to the **`order.created`** topic with Partition Keys (`productId`).

### **Phase 2 — Inventory Consumer (Redis + MySQL) (Completed)**
- [x] Scaffolded `inventory-consumer` service subscribing to `order.created` with Consumer Group `inventory-group`.
- [x] Implemented **Cache-Aside Pattern**:
  1. Check Redis (`stock:productId`).
  2. If *Cache Miss*, fetch stock from MySQL and store in Redis.
  3. Validate stock availability.
- [x] Updated stock in MySQL and Redis upon valid order.
- [x] Persisted order status (`confirmed` vs `failed_out_of_stock`) in MySQL `orders` table.
- [x] Published result event to **`inventory.updated`** topic in Kafka.

### **Phase 3 — Notification Consumer + Real-Time Gateway (Completed)**
- [x] Scaffolded `notification-service` running Express + Socket.IO on **Port 5000**.
- [x] Subscribed to `inventory.updated` topic with Consumer Group `notification-group`.
- [x] Broadcasted incoming updates to connected WebSocket clients via `io.emit("order-update", event)`.

### **Phase 4 — Full E-Commerce Storefront & Real-Time Admin Dashboard (Completed)**
- [x] Scaffolded React (Vite 5) frontend app running on **Port 5173/5174**.
- [x] Built 3 interactive views:
  1. **Customer Storefront:** Full E-Commerce catalog with product images, live stock counters, cart drawer, and Instant Buy.
  2. **Kafka Event Stream:** Live feed of events coming from Kafka with color-coded status badges (`Confirmed` = Emerald, `Out of Stock` = Crimson).
  3. **Architecture Topology:** Interactive microservice visualizer.

---

## 🔮 4. Next Steps & Remaining Advanced Modules (আর কী কী করতে হবে)

To make this project 100% production-ready for senior-level interviews, we will implement these advanced modules next:

### **Phase 5 — Production Reliability & Failure Handling**
- [ ] **Module 5.1: Idempotent Consumer (Message Deduplication)**
  - *Problem:* Kafka guarantees At-Least-Once delivery. Network retries can cause duplicate `order.created` events.
  - *Solution:* Store processed `orderId` in Redis with TTL. If a consumer receives the same `orderId` again, skip processing to prevent deducting stock twice.
- [ ] **Module 5.2: Dead Letter Queue (DLQ) & Error Handling**
  - *Problem:* Corrupted payloads or database failures shouldn't crash the consumer loop or block other orders.
  - *Solution:* Catch processing errors and produce failed events to `order.dlq` topic for manual inspection.
- [ ] **Module 5.3: Consumer Group Scaling & Partition Rebalancing Test**
  - Launch a 2nd instance of `inventory-consumer` to observe how Kafka automatically rebalances partitions across multiple consumers.

### **Phase 6 — Portfolio Polish & Presentation**
- [ ] Record a 30-second screen capture showing: **Item Buy on UI → Instant Stock Drop → Kafka UI Message → Real-time Stream Badge**.
- [ ] Finalize GitHub repository structure with architecture badge.

---

## 🧪 5. Expected Output & Service Matrix (আউটপুট ম্যাট্রিক্স)

| Service Name | Port / URL | Responsibility | Dependencies |
| :--- | :--- | :--- | :--- |
| **Kafka Broker** | `localhost:9092` | Event Streaming Core | Docker (KRaft) |
| **Kafka UI** | `http://localhost:8080` | Cluster & Topic Dashboard | Docker |
| **phpMyAdmin** | `http://localhost:8081` | MySQL Database GUI | Docker |
| **Order Service** | `http://localhost:4000` | REST API (Producer) | Node.js, Express, KafkaJS |
| **Inventory Consumer**| Background Process | Stock Engine (Consumer) | Node.js, Redis, MySQL, KafkaJS |
| **Notification Service**| `http://localhost:5000` | WebSockets Gateway | Node.js, Socket.IO, KafkaJS |
| **React Frontend** | `http://localhost:5173` | E-Commerce & Event UI | React, Vite, Socket.IO Client |

### **Expected Order Execution Response (Sample):**

**Kafka `order.created` Event:**
```json
{
  "orderId": "40f1a0f7-615d-452b-9da0-4aefae08fcc6",
  "productId": "P1",
  "quantity": 2,
  "timestamp": "2026-08-08T06:46:01.213Z"
}
```

**Kafka `inventory.updated` Event:**
```json
{
  "orderId": "40f1a0f7-615d-452b-9da0-4aefae08fcc6",
  "productId": "P1",
  "quantity": 2,
  "status": "confirmed",
  "timestamp": "2026-08-08T06:56:39.729Z"
}
```
