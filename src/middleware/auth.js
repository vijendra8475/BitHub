const pool = require('../config/db');

const requireAuth = async (req, res, next) => {
    if (!req.session.user) {
        return res.redirect('/user-login');
    }
    next();
};

const requireAdmin = async (req, res, next) => {
    if (!req.session.user || req.session.user.role !== 'admin') {
        return res.status(403).render('pages/error', {
            message: 'Admin access required',
            status: 403
        });
    }
    next();
};

const requireOwnership = (paramName = 'id') => {
    return (req, res, next) => {
        if (!req.session.user) {
            return res.redirect('/user-login');
        }
        const requestedId = req.params[paramName];
        const userId = req.session.user.id;

        if (req.session.user.role === 'admin') {
            return next();
        }

        if (requestedId !== userId) {
            return res.status(403).render('pages/error', {
                message: 'Access denied: You can only access your own resources',
                status: 403
            });
        }
        next();
    };
};

const attachUser = async (req, res, next) => {
    res.locals.currentUser = req.session.user || null;
    next();
};

module.exports = {
    requireAuth,
    requireAdmin,
    requireOwnership,
    attachUser
};