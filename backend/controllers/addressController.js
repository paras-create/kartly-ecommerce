const pool = require('../config/mysqlDB');

// GET /api/addresses (logged-in customer's own addresses)
async function getMyAddresses(req, res) {
  try {
    const [rows] = await pool.query('SELECT * FROM addresses WHERE user_id = ?', [req.user.id]);
    res.json(rows);
  } catch (err) {
    res.status(500).json({ message: 'Failed to fetch addresses' });
  }
}

// POST /api/addresses
async function addAddress(req, res) {
  try {
    const { full_name, phone, line1, city, state, pincode } = req.body;

    const [result] = await pool.query(
      `INSERT INTO addresses (user_id, full_name, phone, line1, city, state, pincode)
       VALUES (?, ?, ?, ?, ?, ?, ?)`,
      [req.user.id, full_name, phone, line1, city, state, pincode]
    );

    res.status(201).json({ id: result.insertId, message: 'Address added' });
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Failed to add address' });
  }
}

// DELETE /api/addresses/:id
async function deleteAddress(req, res) {
  try {
    await pool.query('DELETE FROM addresses WHERE id = ? AND user_id = ?', [req.params.id, req.user.id]);
    res.json({ message: 'Address deleted' });
  } catch (err) {
    res.status(500).json({ message: 'Failed to delete address' });
  }
}

module.exports = { getMyAddresses, addAddress, deleteAddress };
