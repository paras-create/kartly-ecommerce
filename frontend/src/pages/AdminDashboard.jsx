import { useEffect, useState } from 'react';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer } from 'recharts';
import api from '../api/axios';

export default function AdminDashboard() {
  const [tab, setTab] = useState('products');

  return (
    <div className="dashboard">
      <h1>Admin dashboard</h1>

      <div className="tab-bar">
        <button className={tab === 'products' ? 'chip active' : 'chip'} onClick={() => setTab('products')}>Products</button>
        <button className={tab === 'orders' ? 'chip active' : 'chip'} onClick={() => setTab('orders')}>Orders</button>
        <button className={tab === 'analytics' ? 'chip active' : 'chip'} onClick={() => setTab('analytics')}>Analytics</button>
      </div>

      {tab === 'products' && <ProductsTab />}
      {tab === 'orders' && <OrdersTab />}
      {tab === 'analytics' && <AnalyticsTab />}
    </div>
  );
}

function ProductsTab() {
  const [products, setProducts] = useState([]);
  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState(null);
  const emptyForm = { name: '', description: '', price: '', category: '', stock: '', images: '' };
  const [form, setForm] = useState(emptyForm);

  useEffect(() => { loadProducts(); }, []);

  function loadProducts() {
    api.get('/products', { params: { limit: 100 } }).then((res) => setProducts(res.data.products));
  }

  function openNew() {
    setEditing(null);
    setForm(emptyForm);
    setShowForm(true);
  }

  function openEdit(p) {
    setEditing(p._id);
    setForm({
      name: p.name, description: p.description, price: p.price,
      category: p.category, stock: p.stock, images: p.images?.join(', ') || '',
    });
    setShowForm(true);
  }

  async function handleSave(e) {
    e.preventDefault();
    const payload = {
      name: form.name,
      description: form.description,
      price: Number(form.price),
      category: form.category,
      stock: Number(form.stock),
      images: form.images ? form.images.split(',').map((s) => s.trim()) : [],
    };

    if (editing) {
      await api.put(`/products/${editing}`, payload);
    } else {
      await api.post('/products', payload);
    }
    setShowForm(false);
    loadProducts();
  }

  async function handleDelete(id) {
    if (!confirm('Delete this product?')) return;
    await api.delete(`/products/${id}`);
    loadProducts();
  }

  return (
    <div>
      <button className="btn-primary" onClick={openNew}>+ Add product</button>

      <table className="admin-table">
        <thead>
          <tr><th>Name</th><th>Category</th><th>Price</th><th>Stock</th><th>Actions</th></tr>
        </thead>
        <tbody>
          {products.map((p) => (
            <tr key={p._id}>
              <td>{p.name}</td>
              <td>{p.category}</td>
              <td>₹{p.price}</td>
              <td>{p.stock}</td>
              <td>
                <button className="btn-ghost" onClick={() => openEdit(p)}>Edit</button>
                <button className="btn-ghost" onClick={() => handleDelete(p._id)}>Delete</button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {showForm && (
        <div className="modal-overlay">
          <form className="modal" onSubmit={handleSave}>
            <h2>{editing ? 'Edit product' : 'Add product'}</h2>
            <label>Name</label>
            <input required value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            <label>Description</label>
            <textarea rows={3} required value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            <label>Category</label>
            <input required value={form.category} onChange={(e) => setForm({ ...form, category: e.target.value })} />
            <label>Price (₹)</label>
            <input type="number" required value={form.price} onChange={(e) => setForm({ ...form, price: e.target.value })} />
            <label>Stock</label>
            <input type="number" required value={form.stock} onChange={(e) => setForm({ ...form, stock: e.target.value })} />
            <label>Image URLs (comma separated, optional)</label>
            <input value={form.images} onChange={(e) => setForm({ ...form, images: e.target.value })} placeholder="https://..." />
            <div className="modal-actions">
              <button type="button" className="btn-ghost" onClick={() => setShowForm(false)}>Cancel</button>
              <button className="btn-primary">Save</button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}

function OrdersTab() {
  const [orders, setOrders] = useState([]);

  useEffect(() => { loadOrders(); }, []);

  function loadOrders() {
    api.get('/orders').then((res) => setOrders(res.data));
  }

  async function updateStatus(id, order_status) {
    await api.put(`/orders/${id}/status`, { order_status });
    loadOrders();
  }

  return (
    <table className="admin-table">
      <thead>
        <tr><th>Order</th><th>Customer</th><th>Total</th><th>Status</th><th>Update</th></tr>
      </thead>
      <tbody>
        {orders.map((o) => (
          <tr key={o.id}>
            <td>#{o.id}</td>
            <td>{o.customer_name}<br /><span className="muted">{o.customer_email}</span></td>
            <td>₹{o.total_amount}</td>
            <td>{o.order_status}</td>
            <td>
              <select value={o.order_status} onChange={(e) => updateStatus(o.id, e.target.value)}>
                <option value="placed">Placed</option>
                <option value="shipped">Shipped</option>
                <option value="delivered">Delivered</option>
                <option value="cancelled">Cancelled</option>
              </select>
            </td>
          </tr>
        ))}
      </tbody>
    </table>
  );
}

function AnalyticsTab() {
  const [summary, setSummary] = useState(null);

  useEffect(() => {
    api.get('/analytics/summary').then((res) => setSummary(res.data));
  }, []);

  if (!summary) return <p className="muted">Loading analytics…</p>;

  const chartData = summary.dailySales.map((d) => ({
    date: new Date(d.date).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }),
    revenue: Number(d.revenue),
  }));

  return (
    <div>
      <div className="stat-row">
        <div className="stat-card">
          <span className="stat-number">{summary.totalOrders}</span>
          <span className="muted">Total orders</span>
        </div>
        <div className="stat-card">
          <span className="stat-number">₹{summary.totalRevenue}</span>
          <span className="muted">Total revenue</span>
        </div>
      </div>

      <h2>Revenue - last 7 days</h2>
      <div style={{ width: '100%', height: 280 }}>
        <ResponsiveContainer>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" stroke="#d8e6e1" />
            <XAxis dataKey="date" stroke="#0f5c53" />
            <YAxis stroke="#0f5c53" />
            <Tooltip />
            <Line type="monotone" dataKey="revenue" stroke="#1a8a7a" strokeWidth={2} />
          </LineChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
