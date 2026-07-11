import { useEffect, useState } from 'react';
import api from '../api/axios';

export default function Orders() {
  const [orders, setOrders] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/orders/my').then((res) => {
      setOrders(res.data);
      setLoading(false);
    });
  }, []);

  const statusClass = {
    placed: 'badge booked', shipped: 'badge booked',
    delivered: 'badge completed', cancelled: 'badge cancelled',
  };

  return (
    <div className="dashboard">
      <h1>Your orders</h1>

      {loading && <p className="muted">Loading…</p>}
      {!loading && orders.length === 0 && <p className="muted">No orders yet.</p>}

      <div className="appointment-list">
        {orders.map((o) => (
          <div key={o.id} className="order-card">
            <div className="order-header">
              <div>
                <h3>Order #{o.id}</h3>
                <p className="muted">{new Date(o.created_at).toLocaleDateString()}</p>
              </div>
              <span className={statusClass[o.order_status]}>{o.order_status}</span>
            </div>

            <div className="order-items">
              {o.items.map((item) => (
                <div key={item.id} className="summary-row">
                  <span>{item.product_name} × {item.quantity}</span>
                  <span>₹{item.price * item.quantity}</span>
                </div>
              ))}
            </div>

            <p className="muted">Shipping to: {o.full_name}, {o.line1}, {o.city}, {o.state} - {o.pincode}</p>
            <p className="price">Total: ₹{o.total_amount}</p>
          </div>
        ))}
      </div>
    </div>
  );
}
