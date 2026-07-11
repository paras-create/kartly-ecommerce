const express = require('express');
const router = express.Router();
const { requireAuth, requireRole } = require('../middleware/auth');
const {
  placeOrder, getMyOrders, getAllOrders, updateOrderStatus,
} = require('../controllers/orderController');

router.post('/', requireAuth, placeOrder);
router.get('/my', requireAuth, getMyOrders);
router.get('/', requireAuth, requireRole('admin'), getAllOrders);
router.put('/:id/status', requireAuth, requireRole('admin'), updateOrderStatus);

module.exports = router;
