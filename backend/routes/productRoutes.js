const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  getAllProducts, getProductById, getCategories,
  createProduct, updateProduct, deleteProduct, addReview,
} = require('../controllers/productController');

router.get('/categories/list', getCategories);
router.get('/', getAllProducts);
router.get('/:id', getProductById);

router.post('/', requireAuth, requireRole('admin'), createProduct);
router.put('/:id', requireAuth, requireRole('admin'), updateProduct);
router.delete('/:id', requireAuth, requireRole('admin'), deleteProduct);

router.post('/:id/reviews', requireAuth, addReview);

module.exports = router;
