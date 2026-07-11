import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { useCart } from '../context/CartContext';

export default function Navbar() {
  const { user, logout } = useAuth();
  const { itemCount } = useCart();
  const navigate = useNavigate();

  function handleLogout() {
    logout();
    navigate('/login');
  }

  return (
    <nav className="navbar">
      <Link to="/" className="brand">
        <span className="brand-mark">◆</span> Kartly
      </Link>

      <div className="nav-links">
        <Link to="/cart" className="cart-link">
          Cart {itemCount > 0 && <span className="cart-badge">{itemCount}</span>}
        </Link>

        {!user && (
          <>
            <Link to="/login">Log in</Link>
            <Link to="/register" className="btn-pill">Sign up</Link>
          </>
        )}

        {user && user.role === 'customer' && (
          <Link to="/orders">My orders</Link>
        )}
        {user && user.role === 'admin' && (
          <Link to="/admin/dashboard">Admin panel</Link>
        )}

        {user && (
          <>
            <span className="user-chip">{user.name}</span>
            <button className="btn-ghost" onClick={handleLogout}>Log out</button>
          </>
        )}
      </div>
    </nav>
  );
}
