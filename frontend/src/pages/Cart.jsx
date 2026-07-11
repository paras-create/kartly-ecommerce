import { Link, useNavigate } from 'react-router-dom';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function Cart() {
  const { items, updateQuantity, removeFromCart, total } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  function handleCheckout() {
    if (!user) {
      navigate('/login');
      return;
    }
    navigate('/checkout');
  }

  if (items.length === 0) {
    return (
      <div className="center-pad">
        <p className="muted">Your cart is empty.</p>
        <Link to="/" className="btn-primary">Browse products</Link>
      </div>
    );
  }

  return (
    <div className="cart-page">
      <h1>Your cart</h1>

      <div className="cart-list">
        {items.map((item) => (
          <div key={item.productId} className="cart-row">
            <div className="cart-image">
              {item.image ? <img src={item.image} alt={item.name} /> : <div className="product-image-placeholder small">{item.name.charAt(0)}</div>}
            </div>
            <div className="cart-info">
              <h3>{item.name}</h3>
              <p className="muted">₹{item.price} each</p>
            </div>
            <div className="cart-qty">
              <button onClick={() => updateQuantity(item.productId, item.quantity - 1)}>−</button>
              <span>{item.quantity}</span>
              <button onClick={() => updateQuantity(item.productId, item.quantity + 1)}>+</button>
            </div>
            <p className="cart-subtotal">₹{item.price * item.quantity}</p>
            <button className="btn-ghost" onClick={() => removeFromCart(item.productId)}>Remove</button>
          </div>
        ))}
      </div>

      <div className="cart-summary">
        <h2>Total: ₹{total}</h2>
        <button className="btn-primary" onClick={handleCheckout}>Proceed to checkout</button>
      </div>
    </div>
  );
}
