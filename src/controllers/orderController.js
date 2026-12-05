const orderModel = require('../models/orderModel');
const cartModel = require('../models/cartModel');

const orderController = {
    async place(req, res) {
        try {
            const userId = req.session.user.id;
            const { instruction } = req.body;

            const cartItems = await cartModel.getByUserId(userId);
            if (!cartItems.length) {
                return res.redirect('/cart');
            }

            const order = await orderModel.createFromCart(userId, instruction);

            res.render('pages/order-success', {
                title: 'Order Placed - BiteHub',
                order,
                user: req.session.user
            });
        } catch (err) {
            console.error('Place order error:', err);
            if (err.message === 'Cart is empty') {
                return res.redirect('/cart');
            }
            if (err.message === 'User not found') {
                return res.status(404).render('pages/error', { message: 'User not found', status: 404 });
            }
            res.status(500).render('pages/error', { message: 'Failed to place order', status: 500 });
        }
    },

    async myOrders(req, res) {
        try {
            const userId = req.session.user.id;
            const orders = await orderModel.findByUserId(userId);

            res.render('pages/orders', {
                title: 'My Orders - BiteHub',
                orders,
                user: req.session.user
            });
        } catch (err) {
            console.error('My orders error:', err);
            res.status(500).render('pages/error', { message: 'Unable to load orders', status: 500 });
        }
    },

    async orderDetail(req, res) {
        try {
            const { orderId } = req.params;
            const userId = req.session.user.id;

            const order = await orderModel.findWithItems(orderId);
            if (!order) {
                return res.status(404).render('pages/error', { message: 'Order not found', status: 404 });
            }

            if (req.session.user.role !== 'admin' && order.user_id !== userId) {
                return res.status(403).render('pages/error', { message: 'Access denied', status: 403 });
            }

            res.render('pages/order-detail', {
                title: `Order ${orderId} - BiteHub`,
                order,
                user: req.session.user
            });
        } catch (err) {
            console.error('Order detail error:', err);
            res.status(500).render('pages/error', { message: 'Unable to load order', status: 500 });
        }
    },

    async cancel(req, res) {
        try {
            const { orderId } = req.params;
            const userId = req.session.user.id;

            const order = await orderModel.findById(orderId);
            if (!order) {
                return res.status(404).json({ success: false, message: 'Order not found' });
            }

            if (req.session.user.role !== 'admin' && order.user_id !== userId) {
                return res.status(403).json({ success: false, message: 'Access denied' });
            }

            if (!['pending', 'accepted'].includes(order.status)) {
                return res.status(400).json({ success: false, message: 'Cannot cancel this order' });
            }

            await orderModel.updateStatus(orderId, 'cancelled');

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.json({ success: true, message: 'Order cancelled' });
            }

            res.redirect('/orders');
        } catch (err) {
            console.error('Cancel order error:', err);
            res.status(500).json({ success: false, message: 'Failed to cancel order' });
        }
    }
};

module.exports = orderController;