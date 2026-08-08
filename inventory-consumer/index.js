const { Kafka } = require('kafkajs');
const mysql = require('mysql2/promise');
const Redis = require('ioredis');

// 1. MySQL Connection
const dbConfig = {
  host: 'localhost',
  port: 3307,
  user: 'root',
  password: 'root',
  database: 'orders_db',
};

// 2. Redis Client
const redis = new Redis({
  host: 'localhost',
  port: 6379,
});

// 3. Kafka Setup
const kafka = new Kafka({
  clientId: 'inventory-consumer',
  brokers: ['localhost:9092'],
});

const consumer = kafka.consumer({ groupId: 'inventory-group' });
const producer = kafka.producer(); 

// 4. Cache-Aside Pattern
async function getStock(productId, connection) {
  const cacheKey = `stock:${productId}`;
  
  const cachedStock = await redis.get(cacheKey);
  if (cachedStock !== null) {
    console.log(`⚡ [Cache Hit] Product ${productId} stock from Redis: ${cachedStock}`);
    return parseInt(cachedStock, 10);
  }

  // Cache Miss
  console.log(`🔍 [Cache Miss] Fetching Product ${productId} stock from MySQL...`);
  const [rows] = await connection.execute(
    'SELECT stock FROM inventory WHERE id = ?',
    [productId]
  );

  if (rows.length === 0) return null;

  const stock = rows[0].stock;
  await redis.set(cacheKey, stock);
  return stock;
}

// 5. Main Consumer Start Function
async function runConsumer() {
  const db = await mysql.createConnection(dbConfig);
  console.log('✅ Connected to MySQL Database');

  await consumer.connect();
  await producer.connect();
  console.log('✅ Kafka Consumer & Producer connected');

  // 'order.created'  Subscribe
  await consumer.subscribe({ topic: 'order.created', fromBeginning: true });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const orderEvent = JSON.parse(message.value.toString());
      const { orderId, productId, quantity } = orderEvent;

      console.log(`\n📥 Received Order Event: Order ${orderId} for ${quantity}x ${productId}`);

      try {
        // ১. ক্যাশ-অ্যাসাইড দিয়ে স্টক চেক
        const currentStock = await getStock(productId, db);

        let orderStatus = 'failed_out_of_stock';

        if (currentStock !== null && currentStock >= quantity) {
          const newStock = currentStock - quantity;

          // ২. MySQL-এ স্টক আপডেট
          await db.execute('UPDATE inventory SET stock = ? WHERE id = ?', [newStock, productId]);

          // ৩. Redis-এ ক্যাশ আপডেট (Write-through update)
          await redis.set(`stock:${productId}`, newStock);

          orderStatus = 'confirmed';
          console.log(`✅ Stock updated for ${productId}. Remaining stock: ${newStock}`);
        } else {
          console.log(`❌ Order failed! Insufficient stock for ${productId}. Available: ${currentStock}`);
        }

        // ৪. Orders টেবিলে অর্ডারের স্ট্যাটাস সেভ
        await db.execute(
          'INSERT INTO orders (id, product_id, quantity, status) VALUES (?, ?, ?, ?)',
          [orderId, productId, quantity, orderStatus]
        );

        // ৫. 'inventory.updated' টপিকে Publish করা
        const resultEvent = {
          orderId,
          productId,
          quantity,
          status: orderStatus,
          timestamp: new Date().toISOString(),
        };

        await producer.send({
          topic: 'inventory.updated',
          messages: [{ key: productId, value: JSON.stringify(resultEvent) }],
        });

        console.log(`📤 Published result to 'inventory.updated' with status: ${orderStatus}`);

      } catch (err) {
        console.error(`💥 Error processing order ${orderId}:`, err);
      }
    },
  });
}

runConsumer().catch(console.error);
