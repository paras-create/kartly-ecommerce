import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

// Loads the Razorpay checkout script once, on demand
function loadRazorpayScript() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement('script');
    script.src = 'https://checkout.razorpay.com/v1/checkout.js';
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

export default function Checkout() {
  const { items, total, clearCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  const [addresses, setAddresses] = useState([]);
  const [selectedAddress, setSelectedAddress] = useState('');
  const [showNewAddress, setShowNewAddress] = useState(false);
  const [newAddress, setNewAddress] = useState({ full_name: '', phone: '', line1: '', city: '', state: '', pincode: '' });
  const [processing, setProcessing] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    api.get('/addresses').then((res) => {
      setAddresses(res.data);
      if (res.data.length > 0) setSelectedAddress(res.data[0].id);
      else setShowNewAddress(true);
    });
  }, []);

  async function handleAddAddress(e) {
    e.preventDefault();
    const res = await api.post('/addresses', newAddress);
    const updated = await api.get('/addresses');
    setAddresses(updated.data);
    setSelectedAddress(res.data.id);
    setShowNewAddress(false);
  }

  async function handlePayment() {
    if (!selectedAddress) {
      setError('Please select or add a shipping address.');
      return;
    }

    setError('');
    setProcessing(true);

    try {
      const scriptLoaded = await loadRazorpayScript();
      if (!scriptLoaded) {
        setError('Could not load payment gateway. Check your internet connection.');
        setProcessing(false);
        return;
      }

      // Step 1: ask our backend to create a Razorpay order for this amount
      const { data } = await api.post('/payments/create-order', { amount: total });

      // Step 2: open the Razorpay checkout popup
      const options = {
        key: data.keyId,
        amount: data.amount,
        currency: data.currency,
        name: 'Kartly',
        description: 'Order payment',
        order_id: data.orderId,
        handler: async function (response) {
          // Step 3: payment succeeded in the popup — now confirm it with
          // our backend, which verifies the signature and saves the order
          try {
            await api.post('/orders', {
              address_id: selectedAddress,
              items: items.map((i) => ({
                product_id: i.productId,
                product_name: i.name,
                price: i.price,
                quantity: i.quantity,
              })),
              razorpay_order_id: response.razorpay_order_id,
              razorpay_payment_id: response.razorpay_payment_id,
              razorpay_signature: response.razorpay_signature,
            });
            clearCart();
            navigate('/orders');
          } catch (err) {
            setError('Payment succeeded but saving the order failed. Contact support.');
          }
        },
        prefill: { name: user?.name, email: user?.email },
        theme: { color: '#0f5c53' },
      };

      const razorpayInstance = new window.Razorpay(options);
      razorpayInstance.open();
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to start payment.');
    } finally {
      setProcessing(false);
    }
  }

  return (
    <div className="checkout-page">
      <h1>Checkout</h1>

      <div className="checkout-section">
        <h2>Shipping address</h2>

        {addresses.map((a) => (
          <label key={a.id} className="address-option">
            <input
              type="radio"
              name="address"
              checked={selectedAddress === a.id}
              onChange={() => setSelectedAddress(a.id)}
            />
            <span>{a.full_name}, {a.line1}, {a.city}, {a.state} - {a.pincode} ({a.phone})</span>
          </label>
        ))}

        {!showNewAddress && (
          <button className="btn-ghost" onClick={() => setShowNewAddress(true)}>+ Add new address</button>
        )}

        {showNewAddress && (
          <form className="address-form" onSubmit={handleAddAddress}>
            <input placeholder="Full name" required value={newAddress.full_name} onChange={(e) => setNewAddress({ ...newAddress, full_name: e.target.value })} />
            <input placeholder="Phone" required value={newAddress.phone} onChange={(e) => setNewAddress({ ...newAddress, phone: e.target.value })} />
            <input placeholder="Address line" required value={newAddress.line1} onChange={(e) => setNewAddress({ ...newAddress, line1: e.target.value })} />
            <input placeholder="City" required value={newAddress.city} onChange={(e) => setNewAddress({ ...newAddress, city: e.target.value })} />
            <input placeholder="State" required value={newAddress.state} onChange={(e) => setNewAddress({ ...newAddress, state: e.target.value })} />
            <input placeholder="Pincode" required value={newAddress.pincode} onChange={(e) => setNewAddress({ ...newAddress, pincode: e.target.value })} />
            <button className="btn-primary">Save address</button>
          </form>
        )}
      </div>

      <div className="checkout-section">
        <h2>Order summary</h2>
        {items.map((i) => (
          <div key={i.productId} className="summary-row">
            <span>{i.name} × {i.quantity}</span>
            <span>₹{i.price * i.quantity}</span>
          </div>
        ))}
        <div className="summary-row total">
          <span>Total</span>
          <span>₹{total}</span>
        </div>
      </div>

      {error && <div className="alert">{error}</div>}

      <button className="btn-primary btn-block" onClick={handlePayment} disabled={processing}>
        {processing ? 'Processing…' : `Pay ₹${total}`}
      </button>
    </div>
  );
}
