const pool = require('../config/mysqlDB');

// GET /api/analytics/summary (admin)
async function getSummary(req, res) {
  try {
    const [[totals]] = await pool.query(
      `SELECT COUNT(*) AS totalOrders, COALESCE(SUM(total_amount), 0) AS totalRevenue
       FROM orders WHERE payment_status = 'paid'`
    );

    const [dailySales] = await pool.query(
      `SELECT DATE(created_at) AS date, SUM(total_amount) AS revenue, COUNT(*) AS orders
       FROM orders
       WHERE payment_status = 'paid' AND created_at >= DATE_SUB(NOW(), INTERVAL 7 DAY)
       GROUP BY DATE(created_at)
       ORDER BY date ASC`
    );

    res.json({ ...totals, dailySales });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to fetch analytics' });
  }
}

module.exports = { getSummary };
