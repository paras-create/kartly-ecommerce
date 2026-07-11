const Razorpay = require('razorpay');
const crypto = require('crypto');
require('dotenv').config();

const razorpay = new Razorpay({
  key_id: process.env.RAZORPAY_KEY_ID,
  key_secret: process.env.RAZORPAY_KEY_SECRET,
});

// POST /api/payments/create-order
// Step 1 of checkout: ask Razorpay to create an order on their side.
// This does NOT charge anything yet — it just registers the amount
// so the frontend checkout popup knows what to charge.
async function createRazorpayOrder(req, res) {
  try {
    const { amount } = req.body; // amount in rupees

    if (!amount || amount <= 0) {
      return res.status(400).json({ message: 'A valid amount is required' });
    }

    const order = await razorpay.orders.create({
      amount: Math.round(amount * 100), // Razorpay expects paise, not rupees
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
    });

    res.json({ orderId: order.id, amount: order.amount, currency: order.currency, keyId: process.env.RAZORPAY_KEY_ID });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to create payment order' });
  }
}

// POST /api/payments/verify
// Step 2: after the user pays in the Razorpay popup, it returns a
// signature. We recompute that signature ourselves using our secret key
// and compare — if they match, we know the payment is genuine and
// wasn't tampered with by someone faking a success response.
function verifyPaymentSignature(razorpay_order_id, razorpay_payment_id, razorpay_signature) {
  const body = `${razorpay_order_id}|${razorpay_payment_id}`;
  const expectedSignature = crypto
    .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
    .update(body)
    .digest('hex');

  return expectedSignature === razorpay_signature;
}

module.exports = { createRazorpayOrder, verifyPaymentSignature };
