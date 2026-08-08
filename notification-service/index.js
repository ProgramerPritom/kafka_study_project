const express = require('express');
const http = require('http');
const { Server } = require('socket.io');
const { Kafka } = require('kafkajs');
const cors = require('cors');

const app = express();
app.use(cors());

// Express HTTP Server & Socket.IO Integration
const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: '*', // সব ফ্রন্টএন্ড কানেকশন এলাউ করার জন্য
    methods: ['GET', 'POST'],
  },
});

// Kafka Consumer Setup
const kafka = new Kafka({
  clientId: 'notification-service',
  brokers: ['localhost:9092'],
});

const consumer = kafka.consumer({ groupId: 'notification-group' });

// Socket.IO Connection Event
io.on('connection', (socket) => {
  console.log(`🔌 Client connected to Notification WebSocket: ${socket.id}`);

  socket.on('disconnect', () => {
    console.log(`❌ Client disconnected: ${socket.id}`);
  });
});

// Kafka Consumer Run Function
async function startNotificationConsumer() {
  await consumer.connect();
  console.log('✅ Notification Service Kafka Consumer connected');

  // 'inventory.updated' টপিক সাবস্ক্রাইব করা
  await consumer.subscribe({ topic: 'inventory.updated', fromBeginning: false });

  await consumer.run({
    eachMessage: async ({ topic, partition, message }) => {
      const updateEvent = JSON.parse(message.value.toString());
      console.log(`📢 Received Inventory Update:`, updateEvent);

      // WebSockets (Socket.IO) দিয়ে কানেক্টেড সব ব্রাউজারে ইভেন্ট Broadcast করা
      io.emit('order-update', updateEvent);
      console.log(`📡 Broadcasted 'order-update' event to frontend UI`);
    },
  });
}

const PORT = 5000;
server.listen(PORT, () => {
  console.log(`🚀 Notification Service & WebSocket running on http://localhost:${PORT}`);
  startNotificationConsumer().catch(console.error);
});
