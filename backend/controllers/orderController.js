const pool = require('../config/mysqlDB');
const Product = require('../models/Product');
const { verifyPaymentSignature } = require('./paymentController');

// POST /api/orders
// Called after the Razorpay checkout popup succeeds on the frontend.
// This is the step where money having actually moved gets recorded:
// 1. Verify the payment signature (proves it's a real, untampered payment)
// 2. Write the order + order_items in one SQL transaction — either both
//    succeed or neither does, so we never end up with a half-saved order
// 3. Decrement stock for each product in MongoDB
async function placeOrder(req, res) {
  const connection = await pool.getConnection();
  try {
    const {
      address_id, items, // items: [{ product_id, product_name, price, quantity }]
      razorpay_order_id, razorpay_payment_id, razorpay_signature,
    } = req.body;

    if (!items || items.length === 0) {
      return res.status(400).json({ message: 'No items in order' });
    }

    const isValidPayment = verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature);
    if (!isValidPayment) {
      return res.status(400).json({ message: 'Payment verification failed' });
    }

    const totalAmount = items.reduce((sum, item) => sum + item.price * item.quantity, 0);

    await connection.beginTransaction();

    const [orderResult] = await connection.query(
      `INSERT INTO orders (user_id, address_id, total_amount, payment_status, razorpay_order_id, razorpay_payment_id)
       VALUES (?, ?, ?, 'paid', ?, ?)`,
      [req.user.id, address_id, totalAmount, razorpay_order_id, razorpay_payment_id]
    );
    const orderId = orderResult.insertId;

    for (const item of items) {
      await connection.query(
        `INSERT INTO order_items (order_id, product_id, product_name, price, quantity)
         VALUES (?, ?, ?, ?, ?)`,
        [orderId, item.product_id, item.product_name, item.price, item.quantity]
      );
    }

    await connection.commit();

    // stock decrement happens after the SQL transaction is safely committed
    for (const item of items) {
      await Product.findByIdAndUpdate(item.product_id, { $inc: { stock: -item.quantity } });
    }

    res.status(201).json({ message: 'Order placed successfully', orderId });
  } catch (err) {
    await connection.rollback();
    console.error(err);
    res.status(500).json({ message: 'Failed to place order' });
  } finally {
    connection.release();
  }
}

// GET /api/orders/my
async function getMyOrders(req, res) {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, a.full_name, a.line1, a.city, a.state, a.pincode
       FROM orders o JOIN addresses a ON o.address_id = a.id
       WHERE o.user_id = ? ORDER BY o.created_at DESC`,
      [req.user.id]
    );

    // attach items to each order
    for (const order of orders) {
      const [items] = await pool.query('SELECT * FROM order_items WHERE order_id = ?', [order.id]);
      order.items = items;
    }

    res.json(orders);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
}

// GET /api/orders (admin - view all orders)
async function getAllOrders(req, res) {
  try {
    const [orders] = await pool.query(
      `SELECT o.*, u.name AS customer_name, u.email AS customer_email
       FROM orders o JOIN users u ON o.user_id = u.id
       ORDER BY o.created_at DESC`
    );
    res.json(orders);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch orders' });
  }
}

// PUT /api/orders/:id/status (admin)
async function updateOrderStatus(req, res) {
  try {
    const { order_status } = req.body;
    await pool.query('UPDATE orders SET order_status = ? WHERE id = ?', [order_status, req.params.id]);
    res.json({ message: 'Order status updated' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to update order status' });
  }
}

module.exports = { placeOrder, getMyOrders, getAllOrders, updateOrderStatus };
