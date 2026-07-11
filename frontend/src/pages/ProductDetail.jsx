import { useEffect, useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';
import { useAuth } from '../context/AuthContext';

export default function ProductDetail() {
  const { id } = useParams();
  const [product, setProduct] = useState(null);
  const [quantity, setQuantity] = useState(1);
  const [reviewForm, setReviewForm] = useState({ rating: 5, comment: '' });
  const [submitting, setSubmitting] = useState(false);
  const { addToCart } = useCart();
  const { user } = useAuth();
  const navigate = useNavigate();

  useEffect(() => {
    loadProduct();
  }, [id]);

  function loadProduct() {
    api.get(`/products/${id}`).then((res) => setProduct(res.data));
  }

  async function handleReviewSubmit(e) {
    e.preventDefault();
    if (!user) {
      navigate('/login');
      return;
    }
    setSubmitting(true);
    try {
      await api.post(`/products/${id}/reviews`, reviewForm);
      setReviewForm({ rating: 5, comment: '' });
      loadProduct();
    } finally {
      setSubmitting(false);
    }
  }

  if (!product) return <p className="muted center-pad">Loading product…</p>;

  return (
    <div className="product-detail">
      <div className="product-detail-image">
        {product.images?.[0] ? <img src={product.images[0]} alt={product.name} /> : <div className="product-image-placeholder large">{product.name.charAt(0)}</div>}
      </div>

      <div className="product-detail-info">
        <h1>{product.name}</h1>
        <p className="muted">{product.category}</p>
        {product.averageRating > 0 && (
          <p className="rating">★ {product.averageRating} ({product.reviews.length} reviews)</p>
        )}
        <p className="price-large">₹{product.price}</p>
        <p>{product.description}</p>

        {product.attributes && Object.keys(product.attributes).length > 0 && (
          <div className="attributes">
            {Object.entries(product.attributes).map(([key, value]) => (
              <span key={key} className="attribute-chip">{key}: {value}</span>
            ))}
          </div>
        )}

        <p className="muted">{product.stock > 0 ? `${product.stock} in stock` : 'Out of stock'}</p>

        <div className="quantity-row">
          <label>Quantity</label>
          <input
            type="number"
            min="1"
            max={product.stock}
            value={quantity}
            onChange={(e) => setQuantity(Number(e.target.value))}
          />
        </div>

        <button
          className="btn-primary btn-block"
          disabled={product.stock === 0}
          onClick={() => addToCart(product, quantity)}
        >
          {product.stock === 0 ? 'Out of stock' : 'Add to cart'}
        </button>
      </div>

      <div className="reviews-section">
        <h2>Reviews</h2>

        <form className="review-form" onSubmit={handleReviewSubmit}>
          <label>Your rating</label>
          <select value={reviewForm.rating} onChange={(e) => setReviewForm({ ...reviewForm, rating: Number(e.target.value) })}>
            {[5, 4, 3, 2, 1].map((n) => <option key={n} value={n}>{n} stars</option>)}
          </select>
          <label>Comment</label>
          <textarea rows={2} value={reviewForm.comment} onChange={(e) => setReviewForm({ ...reviewForm, comment: e.target.value })} />
          <button className="btn-ghost" disabled={submitting}>{submitting ? 'Posting…' : 'Post review'}</button>
        </form>

        {product.reviews.length === 0 && <p className="muted">No reviews yet — be the first.</p>}
        {product.reviews.slice().reverse().map((r, i) => (
          <div key={i} className="review-row">
            <strong>{r.userName}</strong> <span className="rating">★ {r.rating}</span>
            {r.comment && <p>{r.comment}</p>}
          </div>
        ))}
      </div>
    </div>
  );
}
