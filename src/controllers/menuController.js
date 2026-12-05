const menuModel = require('../models/menuModel');

const menuController = {
    async category(req, res) {
        try {
            const { category } = req.params;
            const VALID_CATEGORIES = ['veg', 'nonveg', 'icecream', 'milkshake', 'juice', 'cake'];

            if (!VALID_CATEGORIES.includes(category)) {
                return res.status(404).render('pages/error', {
                    message: 'Category not found',
                    status: 404
                });
            }

            const items = await menuModel.getByCategory(category, { limit: 100 });

            res.render('pages/menu', {
                title: `${category.charAt(0).toUpperCase() + category.slice(1)} Menu - BiteHub`,
                category,
                items,
                user: req.session.user || null
            });
        } catch (err) {
            console.error('Menu category error:', err);
            res.status(500).render('pages/error', {
                message: 'Unable to load menu',
                status: 500
            });
        }
    },

    async search(req, res) {
        try {
            const { q } = req.query;
            if (!q || !q.trim()) {
                return res.redirect('/home');
            }

            const items = await menuModel.search(q.trim(), { limit: 100 });

            res.render('pages/search', {
                title: `Search: ${q} - BiteHub`,
                query: q,
                items,
                user: req.session.user || null
            });
        } catch (err) {
            console.error('Search error:', err);
            res.status(500).render('pages/error', {
                message: 'Search failed',
                status: 500
            });
        }
    }
};

module.exports = menuController;