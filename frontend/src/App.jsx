import React, { useState, useEffect } from 'react';
import { io } from 'socket.io-client';
import { 
  ShoppingBag, 
  ShoppingCart, 
  Zap, 
  Activity, 
  CheckCircle2, 
  XCircle, 
  Layers, 
  Database, 
  Clock, 
  ArrowRight, 
  Server, 
  RefreshCw,
  Plus,
  Minus,
  Check,
  AlertTriangle,
  Radio,
  Cpu,
  Flame,
  LayoutGrid,
  ListFilter
} from 'lucide-react';

const SOCKET_URL = 'http://localhost:5000';
const ORDER_API_URL = 'http://localhost:4000/orders';

const INITIAL_PRODUCTS = [
  {
    id: 'P1',
    name: 'Ergonomic Wireless Mouse',
    category: 'Accessories',
    price: 25.00,
    image: '/images/mouse.png',
    rating: 4.9,
    description: 'Precision optical sensor, dual-mode Bluetooth & 2.4GHz wireless connectivity.',
    initialStock: 6
  },
  {
    id: 'P2',
    name: 'RGB Mechanical Keyboard',
    category: 'Keyboards',
    price: 85.00,
    image: '/images/keyboard.png',
    rating: 4.8,
    description: 'Hot-swappable tactile switches, per-key RGB lighting, solid aluminum frame.',
    initialStock: 5
  },
  {
    id: 'P3',
    name: 'Ultra Pro Gaming Headset',
    category: 'Audio',
    price: 45.00,
    image: '/images/headset.png',
    rating: 4.7,
    description: 'Spatial 7.1 surround sound, noise-canceling microphone, ultra-comfortable memory foam.',
    initialStock: 0 // Out of stock initial
  }
];

export default function App() {
  const [activeTab, setActiveTab] = useState('store'); // 'store' | 'stream' | 'architecture'
  const [connected, setConnected] = useState(false);
  const [orders, setOrders] = useState([]);
  const [cart, setCart] = useState({}); // { productId: count }
  const [isCartOpen, setIsCartOpen] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [toast, setToast] = useState(null);
  const [stocks, setStocks] = useState({
    P1: 6,
    P2: 5,
    P3: 0
  });

  // WebSocket Connection for real-time Kafka event streaming
  useEffect(() => {
    const socket = io(SOCKET_URL, {
      transports: ['websocket', 'polling'],
      reconnectionAttempts: 10,
    });

    socket.on('connect', () => {
      console.log('⚡ Connected to Notification Service WebSocket');
      setConnected(true);
    });

    socket.on('disconnect', () => {
      console.log('❌ WebSocket Disconnected');
      setConnected(false);
    });

    // Handle incoming events from Kafka -> Notification Consumer -> Socket.IO
    socket.on('order-update', (event) => {
      console.log('📢 Live Kafka Notification:', event);
      setOrders((prev) => [event, ...prev]);

      // If order confirmed, dynamically update local product stock
      if (event.status === 'confirmed') {
        setStocks((prev) => ({
          ...prev,
          [event.productId]: Math.max(0, (prev[event.productId] || 0) - event.quantity)
        }));
      }

      showToast(
        event.status === 'confirmed'
          ? `🎉 Order Confirmed! Kafka Event Processed for ${event.productId}`
          : `⚠️ Order Failed! ${event.productId} is Out of Stock`,
        event.status === 'confirmed' ? 'success' : 'error'
      );
    });

    return () => socket.disconnect();
  }, []);

  const showToast = (message, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const addToCart = (productId) => {
    const currentQty = cart[productId] || 0;
    setCart({ ...cart, [productId]: currentQty + 1 });
    showToast(`Added item to cart`, 'info');
  };

  const removeFromCart = (productId) => {
    const currentQty = cart[productId] || 0;
    if (currentQty <= 1) {
      const updated = { ...cart };
      delete updated[productId];
      setCart(updated);
    } else {
      setCart({ ...cart, [productId]: currentQty - 1 });
    }
  };

  const handleQuickBuy = async (productId, quantity = 1) => {
    setIsSubmitting(true);
    try {
      const response = await fetch(ORDER_API_URL, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ productId, quantity }),
      });

      const data = await response.json();
      if (response.ok) {
        showToast(`📤 Order Received! Produced event to topic 'order.created'`, 'info');
      } else {
        showToast(`❌ Error: ${data.error || 'Failed to place order'}`, 'error');
      }
    } catch (err) {
      console.error(err);
      showToast('❌ Order Service unreachable on port 4000', 'error');
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleCartCheckout = async () => {
    const items = Object.entries(cart);
    if (items.length === 0) return;

    setIsSubmitting(true);
    setIsCartOpen(false);

    for (const [productId, quantity] of items) {
      await handleQuickBuy(productId, quantity);
    }

    setCart({});
  };

  const totalCartCount = Object.values(cart).reduce((a, b) => a + b, 0);
  const totalCartPrice = Object.entries(cart).reduce((sum, [id, qty]) => {
    const prod = INITIAL_PRODUCTS.find((p) => p.id === id);
    return sum + (prod ? prod.price * qty : 0);
  }, 0);

  const confirmedCount = orders.filter((o) => o.status === 'confirmed').length;
  const failedCount = orders.filter((o) => o.status === 'failed_out_of_stock').length;

  return (
    <div style={{ minHeight: '100vh', paddingBottom: '60px' }}>
      
      {/* Toast Notification */}
      {toast && (
        <div 
          className="glass-panel"
          style={{
            position: 'fixed',
            bottom: '24px',
            right: '24px',
            zIndex: 2000,
            padding: '16px 24px',
            borderRadius: '14px',
            borderLeft: `5px solid ${toast.type === 'success' ? '#10b981' : toast.type === 'error' ? '#f43f5e' : '#3b82f6'}`,
            display: 'flex',
            alignItems: 'center',
            gap: '12px',
            fontSize: '14px',
            fontWeight: 600,
            boxShadow: '0 20px 40px rgba(0,0,0,0.6)',
            animation: 'slideInDown 0.3s ease-out'
          }}
        >
          {toast.message}
        </div>
      )}

      {/* Top Navbar */}
      <nav className="glass-panel" style={{ borderRadius: 0, borderTop: 0, borderLeft: 0, borderRight: 0, sticky: 'top', top: 0, zIndex: 100 }}>
        <div style={{ maxWidth: '1280px', margin: '0 auto', padding: '16px 24px', display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          
          {/* Logo */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', cursor: 'pointer' }} onClick={() => setActiveTab('store')}>
            <div style={{ background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)', padding: '10px', borderRadius: '12px', display: 'flex' }}>
              <Zap size={22} color="#fff" />
            </div>
            <div>
              <h1 className="gradient-text" style={{ fontSize: '22px', fontWeight: 800, letterSpacing: '-0.5px' }}>
                TechPulse Market
              </h1>
              <span style={{ fontSize: '11px', color: 'var(--text-muted)', fontWeight: 600, letterSpacing: '0.5px' }}>
                EVENT-DRIVEN ARCHITECTURE DEMO
              </span>
            </div>
          </div>

          {/* Navigation Tabs */}
          <div style={{ display: 'flex', background: 'rgba(255,255,255,0.04)', padding: '6px', borderRadius: '12px', gap: '6px' }}>
            <button
              onClick={() => setActiveTab('store')}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'store' ? 'var(--accent-purple)' : 'transparent',
                color: activeTab === 'store' ? '#fff' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease'
              }}
            >
              <ShoppingBag size={16} />
              <span>Customer Store</span>
            </button>

            <button
              onClick={() => setActiveTab('stream')}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'stream' ? 'var(--accent-purple)' : 'transparent',
                color: activeTab === 'stream' ? '#fff' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease'
              }}
            >
              <Activity size={16} />
              <span>Kafka Event Stream ({orders.length})</span>
            </button>

            <button
              onClick={() => setActiveTab('architecture')}
              style={{
                padding: '8px 18px',
                borderRadius: '8px',
                border: 'none',
                background: activeTab === 'architecture' ? 'var(--accent-purple)' : 'transparent',
                color: activeTab === 'architecture' ? '#fff' : 'var(--text-secondary)',
                fontWeight: 600,
                fontSize: '14px',
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px',
                transition: 'all 0.2s ease'
              }}
            >
              <Layers size={16} />
              <span>Architecture Topology</span>
            </button>
          </div>

          {/* Right Header Status & Cart */}
          <div style={{ display: 'flex', alignItems: 'center', gap: '16px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', fontSize: '13px', color: connected ? '#34d399' : '#f43f5e', fontWeight: 600 }}>
              <div className={`pulse-dot ${connected ? 'connected' : ''}`} />
              <span>{connected ? 'Pipeline Active' : 'Offline'}</span>
            </div>

            {/* Cart Button */}
            <button
              onClick={() => setIsCartOpen(true)}
              style={{
                position: 'relative',
                padding: '10px 16px',
                borderRadius: '12px',
                border: '1px solid var(--border-color)',
                background: 'rgba(255,255,255,0.05)',
                color: '#fff',
                fontWeight: 600,
                cursor: 'pointer',
                display: 'flex',
                alignItems: 'center',
                gap: '8px'
              }}
            >
              <ShoppingCart size={18} color="#a78bfa" />
              <span>Cart</span>
              {totalCartCount > 0 && (
                <span style={{
                  background: 'var(--accent-purple)',
                  color: '#fff',
                  borderRadius: '20px',
                  padding: '2px 8px',
                  fontSize: '12px',
                  fontWeight: 700
                }}>
                  {totalCartCount}
                </span>
              )}
            </button>
          </div>

        </div>
      </nav>

      {/* Main Container */}
      <main style={{ maxWidth: '1280px', margin: '32px auto 0', padding: '0 24px' }}>
        
        {/* TAB 1: CUSTOMER STOREFRONT */}
        {activeTab === 'store' && (
          <div>
            {/* Banner */}
            <div className="glass-panel" style={{ padding: '36px', marginBottom: '36px', background: 'linear-gradient(135deg, rgba(139, 92, 246, 0.15), rgba(6, 182, 212, 0.15))', position: 'relative', overflow: 'hidden' }}>
              <div style={{ maxWidth: '640px' }}>
                <span style={{ background: 'rgba(139, 92, 246, 0.2)', color: '#c084fc', padding: '4px 12px', borderRadius: '20px', fontSize: '12px', fontWeight: 700, textTransform: 'uppercase', letterSpacing: '1px', display: 'inline-block', marginBottom: '12px' }}>
                  Real-time Event Streaming Powered
                </span>
                <h2 style={{ fontSize: '32px', fontWeight: 800, marginBottom: '12px', lineHeight: '1.2' }}>
                  Next-Gen Electronics Store
                </h2>
                <p style={{ color: 'var(--text-secondary)', fontSize: '15px', lineHeight: '1.6' }}>
                  Every order placed here triggers an asynchronous event in Apache Kafka. Watch Redis cache-aside stock validation and MySQL sync happen in real-time!
                </p>
              </div>
            </div>

            {/* Products Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(340px, 1fr))', gap: '28px' }}>
              {INITIAL_PRODUCTS.map((prod) => {
                const currentStock = stocks[prod.id];
                const isOutOfStock = currentStock <= 0;

                return (
                  <div key={prod.id} className="glass-panel" style={{ overflow: 'hidden', display: 'flex', flexDirection: 'column', height: '100%' }}>
                    
                    {/* Product Image */}
                    <div style={{ height: '220px', background: 'rgba(0,0,0,0.4)', position: 'relative', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: '20px' }}>
                      <img 
                        src={prod.image} 
                        alt={prod.name} 
                        style={{ maxHeight: '180px', maxWidth: '100%', objectFit: 'contain', filter: isOutOfStock ? 'grayscale(80%)' : 'none' }} 
                      />

                      {/* Stock Badge */}
                      <div 
                        style={{ 
                          position: 'absolute', 
                          top: '16px', 
                          right: '16px', 
                          padding: '6px 12px', 
                          borderRadius: '20px', 
                          fontSize: '12px', 
                          fontWeight: 700,
                          background: isOutOfStock ? 'rgba(244, 63, 94, 0.2)' : 'rgba(16, 185, 129, 0.2)',
                          color: isOutOfStock ? '#f43f5e' : '#10b981',
                          border: `1px solid ${isOutOfStock ? 'rgba(244, 63, 94, 0.4)' : 'rgba(16, 185, 129, 0.4)'}`,
                          display: 'flex',
                          alignItems: 'center',
                          gap: '6px'
                        }}
                      >
                        {isOutOfStock ? <XCircle size={14} /> : <CheckCircle2 size={14} />}
                        <span>{isOutOfStock ? 'Out of Stock (0)' : `In Stock: ${currentStock}`}</span>
                      </div>
                    </div>

                    {/* Content */}
                    <div style={{ padding: '24px', flex: 1, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                      <div>
                        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: '8px' }}>
                          <h3 style={{ fontSize: '18px', fontWeight: 700 }}>{prod.name}</h3>
                          <span style={{ fontSize: '20px', fontWeight: 800, color: '#38bdf8' }}>${prod.price.toFixed(2)}</span>
                        </div>
                        <p style={{ color: 'var(--text-muted)', fontSize: '13px', lineHeight: '1.5', marginBottom: '20px' }}>
                          {prod.description}
                        </p>
                      </div>

                      {/* Buttons */}
                      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                        <button
                          onClick={() => addToCart(prod.id)}
                          disabled={isOutOfStock}
                          style={{
                            padding: '12px',
                            borderRadius: '10px',
                            border: '1px solid var(--border-color)',
                            background: 'rgba(255,255,255,0.05)',
                            color: isOutOfStock ? 'var(--text-muted)' : '#fff',
                            fontWeight: 600,
                            fontSize: '13px',
                            cursor: isOutOfStock ? 'not-allowed' : 'pointer',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                          }}
                        >
                          <ShoppingCart size={15} />
                          <span>Add to Cart</span>
                        </button>

                        <button
                          onClick={() => handleQuickBuy(prod.id, 1)}
                          disabled={isSubmitting}
                          style={{
                            padding: '12px',
                            borderRadius: '10px',
                            border: 'none',
                            background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
                            color: '#fff',
                            fontWeight: 700,
                            fontSize: '13px',
                            cursor: isSubmitting ? 'not-allowed' : 'pointer',
                            boxShadow: '0 4px 14px rgba(139, 92, 246, 0.35)',
                            display: 'flex',
                            alignItems: 'center',
                            justifyContent: 'center',
                            gap: '6px'
                          }}
                        >
                          {isSubmitting ? <RefreshCw className="spin" size={15} /> : <Zap size={15} />}
                          <span>Instant Buy (Kafka)</span>
                        </button>
                      </div>
                    </div>

                  </div>
                );
              })}
            </div>
          </div>
        )}

        {/* TAB 2: KAFKA EVENT STREAM & METRICS */}
        {activeTab === 'stream' && (
          <div>
            {/* Metrics */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))', gap: '20px', marginBottom: '32px' }}>
              <div className="glass-panel" style={{ padding: '24px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase' }}>Kafka Events Streamed</span>
                <div style={{ fontSize: '36px', fontWeight: 800, marginTop: '8px' }}>{orders.length}</div>
              </div>

              <div className="glass-panel" style={{ padding: '24px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase' }}>Successful (Confirmed)</span>
                <div style={{ fontSize: '36px', fontWeight: 800, color: '#10b981', marginTop: '8px' }}>{confirmedCount}</div>
              </div>

              <div className="glass-panel" style={{ padding: '24px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase' }}>Failed (Out of Stock)</span>
                <div style={{ fontSize: '36px', fontWeight: 800, color: '#f43f5e', marginTop: '8px' }}>{failedCount}</div>
              </div>

              <div className="glass-panel" style={{ padding: '24px' }}>
                <span style={{ color: 'var(--text-muted)', fontSize: '13px', fontWeight: 600, textTransform: 'uppercase' }}>Consumer Group Status</span>
                <div style={{ fontSize: '16px', fontWeight: 700, color: '#38bdf8', marginTop: '14px', display: 'flex', alignItems: 'center', gap: '8px' }}>
                  <CheckCircle2 size={18} color="#10b981" />
                  <span>inventory-group (1 Leader)</span>
                </div>
              </div>
            </div>

            {/* Live Event Cards Feed */}
            <div className="glass-panel" style={{ padding: '28px' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <div>
                  <h2 style={{ fontSize: '20px', fontWeight: 700 }}>Real-Time Kafka Event Feed</h2>
                  <p style={{ color: 'var(--text-muted)', fontSize: '13px', marginTop: '4px' }}>
                    Listening to topic: <code style={{ color: '#38bdf8', fontFamily: 'var(--font-mono)' }}>inventory.updated</code>
                  </p>
                </div>
              </div>

              {orders.length === 0 ? (
                <div style={{ textAlign: 'center', padding: '80px 20px', color: 'var(--text-muted)' }}>
                  <Server size={48} strokeWidth={1} style={{ marginBottom: '16px', opacity: 0.4 }} />
                  <p style={{ fontSize: '16px', fontWeight: 600 }}>No events captured in this session yet</p>
                  <p style={{ fontSize: '13px', marginTop: '6px' }}>Go to Customer Store and click "Instant Buy" to produce events to Kafka!</p>
                </div>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '14px' }}>
                  {orders.map((ev, idx) => {
                    const isConfirmed = ev.status === 'confirmed';
                    const prod = INITIAL_PRODUCTS.find((p) => p.id === ev.productId) || { name: ev.productId };

                    return (
                      <div
                        key={ev.orderId || idx}
                        className="event-card-enter glass-panel"
                        style={{
                          padding: '20px 24px',
                          borderLeft: `5px solid ${isConfirmed ? '#10b981' : '#f43f5e'}`,
                          background: 'rgba(18, 24, 38, 0.95)',
                          display: 'flex',
                          justifyContent: 'space-between',
                          alignItems: 'center'
                        }}
                      >
                        <div>
                          <div style={{ display: 'flex', alignItems: 'center', gap: '12px', marginBottom: '8px' }}>
                            <span style={{ fontSize: '18px', fontWeight: 800 }}>{prod.name}</span>
                            <span style={{ background: 'rgba(255,255,255,0.06)', padding: '2px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
                              Qty: {ev.quantity}
                            </span>
                            <span style={{ background: 'rgba(139, 92, 246, 0.15)', color: '#c084fc', padding: '2px 10px', borderRadius: '6px', fontSize: '12px', fontWeight: 600 }}>
                              Partition Key: {ev.productId}
                            </span>
                          </div>

                          <div style={{ display: 'flex', gap: '16px', fontSize: '12px', color: 'var(--text-muted)', fontFamily: 'var(--font-mono)' }}>
                            <span>Order UUID: {ev.orderId}</span>
                            <span>•</span>
                            <span>Timestamp: {new Date(ev.timestamp || Date.now()).toLocaleTimeString()}</span>
                          </div>
                        </div>

                        <div
                          style={{
                            padding: '8px 16px',
                            borderRadius: '30px',
                            fontSize: '13px',
                            fontWeight: 700,
                            display: 'flex',
                            alignItems: 'center',
                            gap: '8px',
                            background: isConfirmed ? 'rgba(16, 185, 129, 0.15)' : 'rgba(244, 63, 94, 0.15)',
                            color: isConfirmed ? '#34d399' : '#fb7185',
                            border: `1px solid ${isConfirmed ? 'rgba(16, 185, 129, 0.3)' : 'rgba(244, 63, 94, 0.3)'}`
                          }}
                        >
                          {isConfirmed ? <CheckCircle2 size={16} /> : <XCircle size={16} />}
                          <span>{isConfirmed ? 'CONFIRMED' : 'FAILED (OUT OF STOCK)'}</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}

        {/* TAB 3: ARCHITECTURE & TOPOLOGY VISUALIZER */}
        {activeTab === 'architecture' && (
          <div className="glass-panel" style={{ padding: '36px' }}>
            <h2 style={{ fontSize: '24px', fontWeight: 800, marginBottom: '8px' }}>
              Microservices & Event Streaming Topology
            </h2>
            <p style={{ color: 'var(--text-secondary)', fontSize: '14px', marginBottom: '32px' }}>
              Detailed breakdown of how messages flow asynchronously across decoupled services via Apache Kafka, Redis, and MySQL.
            </p>

            {/* Pipeline Flow Grid */}
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))', gap: '16px', position: 'relative' }}>
              
              <div className="glass-panel" style={{ padding: '20px', borderTop: '4px solid #8b5cf6' }}>
                <span style={{ fontSize: '11px', color: '#c084fc', fontWeight: 700, textTransform: 'uppercase' }}>Step 1: REST Producer</span>
                <h4 style={{ fontSize: '16px', fontWeight: 700, margin: '8px 0 4px' }}>Order Service</h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Express API on Port 4000. Receives POST request & publishes to Kafka.</p>
              </div>

              <div className="glass-panel" style={{ padding: '20px', borderTop: '4px solid #3b82f6' }}>
                <span style={{ fontSize: '11px', color: '#60a5fa', fontWeight: 700, textTransform: 'uppercase' }}>Step 2: Event Broker</span>
                <h4 style={{ fontSize: '16px', fontWeight: 700, margin: '8px 0 4px' }}>Kafka Broker</h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Topic: <code style={{ color: '#38bdf8' }}>order.created</code>. Holds events in log order.</p>
              </div>

              <div className="glass-panel" style={{ padding: '20px', borderTop: '4px solid #10b981' }}>
                <span style={{ fontSize: '11px', color: '#34d399', fontWeight: 700, textTransform: 'uppercase' }}>Step 3: Consumer</span>
                <h4 style={{ fontSize: '16px', fontWeight: 700, margin: '8px 0 4px' }}>Inventory Consumer</h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Checks Redis Cache-Aside → updates MySQL DB → publishes to <code style={{ color: '#38bdf8' }}>inventory.updated</code>.</p>
              </div>

              <div className="glass-panel" style={{ padding: '20px', borderTop: '4px solid #f59e0b' }}>
                <span style={{ fontSize: '11px', color: '#fbbf24', fontWeight: 700, textTransform: 'uppercase' }}>Step 4: WebSockets</span>
                <h4 style={{ fontSize: '16px', fontWeight: 700, margin: '8px 0 4px' }}>Notification Service</h4>
                <p style={{ fontSize: '12px', color: 'var(--text-muted)' }}>Socket.IO server on Port 5000. Broadcasts live events to React UI.</p>
              </div>

            </div>
          </div>
        )}

      </main>

      {/* Cart Drawer */}
      {isCartOpen && (
        <div style={{ position: 'fixed', top: 0, left: 0, right: 0, bottom: 0, background: 'rgba(0,0,0,0.7)', zIndex: 3000, display: 'flex', justifyContent: 'flex-end' }}>
          <div className="glass-panel" style={{ width: '420px', height: '100%', borderRadius: 0, padding: '32px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between', background: '#0f172a' }}>
            <div>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '24px' }}>
                <h3 style={{ fontSize: '20px', fontWeight: 800 }}>Shopping Cart</h3>
                <button onClick={() => setIsCartOpen(false)} style={{ background: 'none', border: 'none', color: '#fff', fontSize: '20px', cursor: 'pointer' }}>✕</button>
              </div>

              {Object.keys(cart).length === 0 ? (
                <p style={{ color: 'var(--text-muted)', fontSize: '14px', textAlign: 'center', marginTop: '40px' }}>Your cart is empty.</p>
              ) : (
                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  {Object.entries(cart).map(([id, qty]) => {
                    const prod = INITIAL_PRODUCTS.find((p) => p.id === id);
                    if (!prod) return null;
                    return (
                      <div key={id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '12px', background: 'rgba(255,255,255,0.03)', borderRadius: '10px' }}>
                        <div>
                          <div style={{ fontWeight: 700, fontSize: '14px' }}>{prod.name}</div>
                          <div style={{ fontSize: '12px', color: '#38bdf8' }}>${prod.price} x {qty}</div>
                        </div>
                        <div style={{ display: 'flex', gap: '8px', alignItems: 'center' }}>
                          <button onClick={() => removeFromCart(id)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>-</button>
                          <span style={{ fontWeight: 700 }}>{qty}</span>
                          <button onClick={() => addToCart(id)} style={{ background: 'rgba(255,255,255,0.1)', border: 'none', color: '#fff', borderRadius: '4px', padding: '4px 8px', cursor: 'pointer' }}>+</button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>

            {Object.keys(cart).length > 0 && (
              <div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '18px', fontWeight: 800, marginBottom: '20px' }}>
                  <span>Total:</span>
                  <span style={{ color: '#38bdf8' }}>${totalCartPrice.toFixed(2)}</span>
                </div>
                <button
                  onClick={handleCartCheckout}
                  disabled={isSubmitting}
                  style={{
                    width: '100%',
                    padding: '16px',
                    borderRadius: '12px',
                    border: 'none',
                    background: 'linear-gradient(135deg, #8b5cf6, #3b82f6)',
                    color: '#fff',
                    fontWeight: 700,
                    fontSize: '15px',
                    cursor: 'pointer'
                  }}
                >
                  Checkout (Produce Events to Kafka)
                </button>
              </div>
            )}
          </div>
        </div>
      )}

    </div>
  );
}
