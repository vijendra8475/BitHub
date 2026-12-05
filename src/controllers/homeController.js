const menuModel = require('../models/menuModel');

const homeController = {
    async index(req, res) {
        try {
            // Get featured items from each category
            const categories = ['veg', 'nonveg', 'milkshake', 'juice', 'cake', 'icecream'];
            const featured = {};

            for (const cat of categories) {
                const items = await menuModel.getByCategory(cat, { limit: 4 });
                featured[cat] = items;
            }

            // Get category counts
            const categoryStats = await menuModel.getCategories();

            res.render('pages/home', {
                title: 'BiteHub - Good Food Delivered Fast',
                featured,
                categoryStats,
                user: req.session.user || null
            });
        } catch (err) {
            console.error('Home page error:', err);
            res.status(500).render('pages/error', {
                message: 'Unable to load homepage',
                status: 500
            });
        }
    }
};

module.exports = homeController;