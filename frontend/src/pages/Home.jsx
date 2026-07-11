import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import api from '../api/axios';
import { useCart } from '../context/CartContext';

export default function Home() {
  const [products, setProducts] = useState([]);
  const [categories, setCategories] = useState([]);
  const [category, setCategory] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [loading, setLoading] = useState(true);
  const { addToCart } = useCart();

  useEffect(() => {
    api.get('/products/categories/list').then((res) => setCategories(res.data));
  }, []);

  useEffect(() => {
    setLoading(true);
    const timeout = setTimeout(() => {
      api.get('/products', { params: { category, search, page } })
        .then((res) => {
          setProducts(res.data.products);
          setTotalPages(res.data.totalPages);
        })
        .finally(() => setLoading(false));
    }, 300); // debounce search typing

    return () => clearTimeout(timeout);
  }, [category, search, page]);

  return (
    <div className="home">
      <section className="hero">
        <h1>Shop everything you need.<br />Delivered fast.</h1>
      </section>

      <div className="search-bar">
        <input
          placeholder="Search products…"
          value={search}
          onChange={(e) => { setSearch(e.target.value); setPage(1); }}
        />
      </div>

      <section className="filter-bar">
        <button className={!category ? 'chip active' : 'chip'} onClick={() => { setCategory(''); setPage(1); }}>All</button>
        {categories.map((c) => (
          <button key={c} className={category === c ? 'chip active' : 'chip'} onClick={() => { setCategory(c); setPage(1); }}>
            {c}
          </button>
        ))}
      </section>

      {loading && <p className="muted">Loading products…</p>}
      {!loading && products.length === 0 && <p className="muted">No products found.</p>}

      <section className="product-grid">
        {products.map((p) => (
          <div key={p._id} className="product-card">
            <Link to={`/product/${p._id}`}>
              <div className="product-image">
                {p.images?.[0] ? <img src={p.images[0]} alt={p.name} /> : <div className="product-image-placeholder">{p.name.charAt(0)}</div>}
              </div>
              <h3>{p.name}</h3>
            </Link>
            <p className="muted">{p.category}</p>
            <p className="price">₹{p.price}</p>
            <button
              className="btn-primary btn-block"
              disabled={p.stock === 0}
              onClick={() => addToCart(p)}
            >
              {p.stock === 0 ? 'Out of stock' : 'Add to cart'}
            </button>
          </div>
        ))}
      </section>

      {totalPages > 1 && (
        <div className="pagination">
          <button disabled={page <= 1} onClick={() => setPage((p) => p - 1)}>Previous</button>
          <span>Page {page} of {totalPages}</span>
          <button disabled={page >= totalPages} onClick={() => setPage((p) => p + 1)}>Next</button>
        </div>
      )}
    </div>
  );
}
