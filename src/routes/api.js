const express = require('express');
const router = express.Router();

const { requireAuth, requireAdmin } = require('../middleware/auth');
const cartController = require('../controllers/cartController');
const orderController = require('../controllers/orderController');
const adminController = require('../controllers/adminController');

router.use(requireAuth);

router.get('/cart/count', async (req, res) => {
    try {
        const cartModel = require('../models/cartModel');
        const count = await cartModel.getTotalItems(req.session.user.id);
        res.json({ success: true, count });
    } catch (err) {
        res.status(500).json({ success: false, message: 'Failed to get cart count' });
    }
});

router.post('/orders/:orderId/cancel', orderController.cancel);

router.use(requireAdmin);
router.post('/admin/orders/:orderId/status', adminController.updateStatus);

module.exports = router;