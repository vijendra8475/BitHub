const orderModel = require('../models/orderModel');

const adminController = {
    async dashboard(req, res) {
        try {
            const stats = await orderModel.getStats();
            const recentOrders = await orderModel.getAll({ limit: 10 });

            res.render('pages/admin/dashboard', {
                title: 'Admin Dashboard - BiteHub',
                stats,
                recentOrders,
                user: req.session.user
            });
        } catch (err) {
            console.error('Admin dashboard error:', err);
            res.status(500).render('pages/error', { message: 'Unable to load dashboard', status: 500 });
        }
    },

    async orders(req, res) {
        try {
            const { status, page = 1, limit = 20 } = req.query;
            const offset = (page - 1) * limit;

            const orders = await orderModel.getAll({
                limit: Number(limit),
                offset,
                status
            });

            res.render('pages/admin/orders', {
                title: 'Manage Orders - BiteHub',
                orders,
                currentPage: Number(page),
                statusFilter: status,
                user: req.session.user
            });
        } catch (err) {
            console.error('Admin orders error:', err);
            res.status(500).render('pages/error', { message: 'Unable to load orders', status: 500 });
        }
    },

    async orderDetail(req, res) {
        try {
            const { orderId } = req.params;
            const order = await orderModel.findWithItems(orderId);

            if (!order) {
                return res.status(404).render('pages/error', { message: 'Order not found', status: 404 });
            }

            res.render('pages/admin/order-detail', {
                title: `Order ${orderId} - BiteHub`,
                order,
                user: req.session.user
            });
        } catch (err) {
            console.error('Admin order detail error:', err);
            res.status(500).render('pages/error', { message: 'Unable to load order', status: 500 });
        }
    },

    async updateStatus(req, res) {
        try {
            const { orderId } = req.params;
            const { status } = req.body;

            const validStatuses = ['pending', 'accepted', 'rejected', 'cancelled'];
            if (!validStatuses.includes(status)) {
                return res.status(400).json({ success: false, message: 'Invalid status' });
            }

            await orderModel.updateStatus(orderId, status);

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.json({ success: true, message: `Order ${status}` });
            }

            res.redirect(`/admin/orders/${orderId}`);
        } catch (err) {
            console.error('Update order status error:', err);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(500).json({ success: false, message: 'Failed to update status' });
            }
            res.status(500).render('pages/error', { message: 'Failed to update status', status: 500 });
        }
    }
};

module.exports = adminController;