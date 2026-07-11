const express = require('express');
const router = express.Router();
const { requireAuth } = require('../middleware/auth');
const { getMyAddresses, addAddress, deleteAddress } = require('../controllers/addressController');

router.get('/', requireAuth, getMyAddresses);
router.post('/', requireAuth, addAddress);
router.delete('/:id', requireAuth, deleteAddress);

module.exports = router;
