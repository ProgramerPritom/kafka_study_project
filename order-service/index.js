const express = require('express');
const cors = require('cors');
const { Kafka } = require('kafkajs');
const crypto = require('crypto');

const app = express();
app.use(express.json());
app.use(cors());

// 1. Kafka Client Configuration
const kafka = new Kafka({
  clientId: 'order-service',
  brokers: ['localhost:9092'],
});

// 2. Producer Initialization
const producer = kafka.producer();

// 3. POST /orders Endpoint
app.post('/orders', async (req, res) => {
  const { productId, quantity } = req.body;

  if (!productId || !quantity) {
    return res.status(400).json({ error: 'productId and quantity are required' });
  }

  const orderEvent = {
    orderId: crypto.randomUUID(),
    productId: productId,
    quantity: Number(quantity),
    timestamp: new Date().toISOString(),
  };

  try {
    // Publish Event to Kafka Topic 'order.created'
    await producer.send({
      topic: 'order.created',
      messages: [
        {
          key: productId, // Partition Key
          value: JSON.stringify(orderEvent),
        },
      ],
    });

    console.log(`📤 Event published to 'order.created':`, orderEvent);

    return res.status(201).json({
      message: 'Order received and event published to Kafka!',
      order: orderEvent,
    });
  } catch (error) {
    console.error('❌ Failed to publish order event:', error);
    return res.status(500).json({ error: 'Failed to place order' });
  }
});

// 4. Start Server only AFTER Kafka Producer connects successfully
const startServer = async () => {
  try {
    await producer.connect();
    console.log('✅ Kafka Producer connected successfully!');

    const PORT = 4000;
    app.listen(PORT, () => {
      console.log(`🚀 Order Service running on http://localhost:${PORT}`);
    });
  } catch (error) {
    console.error('❌ Error starting Order Service:', error);
    process.exit(1);
  }
};

startServer();
