const cartModel = require('../models/cartModel');
const menuModel = require('../models/menuModel');

const cartController = {
    async view(req, res) {
        try {
            const userId = req.session.user.id;
            const items = await cartModel.getByUserId(userId);
            const totalItems = await cartModel.getTotalItems(userId);
            const totalPrice = await cartModel.getTotalPrice(userId);

            res.render('pages/cart', {
                title: 'Your Cart - BiteHub',
                items,
                totalItems,
                totalPrice,
                user: req.session.user
            });
        } catch (err) {
            console.error('Cart view error:', err);
            res.status(500).render('pages/error', {
                message: 'Unable to load cart',
                status: 500
            });
        }
    },

    async add(req, res) {
        try {
            const userId = req.session.user.id;
            const { foodId, quantity = 1 } = req.body;

            const item = await menuModel.findById(foodId);
            if (!item) {
                return res.status(404).json({ success: false, message: 'Item not found' });
            }

            await cartModel.addOrIncrement(userId, foodId, item.category);

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                const totalItems = await cartModel.getTotalItems(userId);
                return res.json({ success: true, totalItems, message: 'Added to cart' });
            }

            res.redirect(req.get('referer') || '/home');
        } catch (err) {
            console.error('Add to cart error:', err);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(500).json({ success: false, message: 'Failed to add item' });
            }
            res.status(500).render('pages/error', { message: 'Failed to add item', status: 500 });
        }
    },

    async update(req, res) {
        try {
            const userId = req.session.user.id;
            const { itemId } = req.params;
            const { quantity } = req.body;

            await cartModel.updateQuantity(itemId, userId, quantity);

            const totalItems = await cartModel.getTotalItems(userId);
            const totalPrice = await cartModel.getTotalPrice(userId);

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.json({ success: true, totalItems, totalPrice });
            }

            res.redirect('/cart');
        } catch (err) {
            console.error('Cart update error:', err);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(500).json({ success: false, message: 'Failed to update' });
            }
            res.status(500).render('pages/error', { message: 'Failed to update cart', status: 500 });
        }
    },

    async remove(req, res) {
        try {
            const userId = req.session.user.id;
            const { itemId } = req.params;

            await cartModel.removeItem(itemId, userId);

            if (req.xhr || req.headers.accept?.includes('application/json')) {
                const totalItems = await cartModel.getTotalItems(userId);
                const totalPrice = await cartModel.getTotalPrice(userId);
                return res.json({ success: true, totalItems, totalPrice });
            }

            res.redirect('/cart');
        } catch (err) {
            console.error('Cart remove error:', err);
            if (req.xhr || req.headers.accept?.includes('application/json')) {
                return res.status(500).json({ success: false, message: 'Failed to remove' });
            }
            res.status(500).render('pages/error', { message: 'Failed to remove item', status: 500 });
        }
    }
};

module.exports = cartController;