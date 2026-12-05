const userModel = require('../models/userModel');
const adminModel = require('../models/adminModel');

const authController = {
    showUserLogin: (req, res) => {
        if (req.session.user?.role === 'user') {
            return res.redirect('/home');
        }
        res.render('pages/user-login', { title: 'Sign In - BiteHub' });
    },

    showUserRegister: (req, res) => {
        if (req.session.user?.role === 'user') {
            return res.redirect('/home');
        }
        res.render('pages/user-register', { title: 'Create Account - BiteHub' });
    },

    async userRegister(req, res) {
        try {
            const { name, email, mobile, address, password } = req.body;

            const existing = await userModel.findByEmail(email);
            if (existing) {
                return res.status(409).render('pages/user-register', {
                    title: 'Create Account - BiteHub',
                    error: 'An account with this email already exists',
                    formData: req.body
                });
            }

            const user = await userModel.create({ name, email, mobile, address, password });

            req.session.regenerate((err) => {
                if (err) {
                    return res.status(500).render('pages/user-register', {
                        title: 'Create Account - BiteHub',
                        error: 'Account created but session failed. Please log in.',
                        formData: req.body
                    });
                }
                req.session.user = { id: user.id, name: user.name, role: 'user' };
                req.session.save(() => res.redirect('/home'));
            });
        } catch (err) {
            console.error('Registration error:', err);
            res.status(500).render('pages/user-register', {
                title: 'Create Account - BiteHub',
                error: 'Registration failed. Please try again.',
                formData: req.body
            });
        }
    },

    async userLogin(req, res) {
        try {
            const { email, password } = req.body;

            const user = await userModel.findByEmail(email);
            if (!user) {
                return res.status(401).render('pages/user-login', {
                    title: 'Sign In - BiteHub',
                    error: 'Invalid email or password',
                    formData: req.body
                });
            }

            const valid = await userModel.verifyPassword(password, user.password);
            if (!valid) {
                return res.status(401).render('pages/user-login', {
                    title: 'Sign In - BiteHub',
                    error: 'Invalid email or password',
                    formData: req.body
                });
            }

            // Migrate legacy password if needed
            if (!/^\$2[aby]\$/.test(user.password)) {
                await userModel.migratePassword(user.id, password);
            }

            req.session.regenerate((err) => {
                if (err) {
                    return res.status(500).render('pages/user-login', {
                        title: 'Sign In - BiteHub',
                        error: 'Login successful but session failed. Please try again.',
                        formData: req.body
                    });
                }
                req.session.user = { id: user.id, name: user.name, role: 'user' };
                req.session.save(() => res.redirect('/home'));
            });
        } catch (err) {
            console.error('Login error:', err);
            res.status(500).render('pages/user-login', {
                title: 'Sign In - BiteHub',
                error: 'Login failed. Please try again.',
                formData: req.body
            });
        }
    },

    showAdminLogin: (req, res) => {
        if (req.session.user?.role === 'admin') {
            return res.redirect('/admin');
        }
        res.render('pages/admin-login', { title: 'Admin Sign In - BiteHub' });
    },

    async adminLogin(req, res) {
        try {
            const { mobile, password } = req.body;

            const admin = await adminModel.findByMobile(mobile);
            if (!admin) {
                return res.status(401).render('pages/admin-login', {
                    title: 'Admin Sign In - BiteHub',
                    error: 'Invalid credentials'
                });
            }

            const valid = await adminModel.verifyPassword(password, admin.password);
            if (!valid) {
                return res.status(401).render('pages/admin-login', {
                    title: 'Admin Sign In - BiteHub',
                    error: 'Invalid credentials'
                });
            }

            // Migrate legacy password if needed
            if (!/^\$2[aby]\$/.test(admin.password)) {
                await adminModel.migratePassword(admin.id, password);
            }

            req.session.regenerate((err) => {
                if (err) {
                    return res.status(500).render('pages/admin-login', {
                        title: 'Admin Sign In - BiteHub',
                        error: 'Login successful but session failed. Please try again.'
                    });
                }
                req.session.user = { id: admin.id, name: admin.name, role: 'admin' };
                req.session.save(() => res.redirect('/admin'));
            });
        } catch (err) {
            console.error('Admin login error:', err);
            res.status(500).render('pages/admin-login', {
                title: 'Admin Sign In - BiteHub',
                error: 'Login failed. Please try again.'
            });
        }
    },

    logout(req, res) {
        req.session.destroy((err) => {
            if (err) {
                console.error('Logout error:', err);
            }
            res.clearCookie('bitehub.sid');
            res.redirect('/home');
        });
    },

    async adminRegister(req, res) {
        try {
            const { name, email, mobile, password } = req.body;

            const existing = await adminModel.findByMobile(mobile);
            if (existing) {
                return res.status(409).render('pages/admin-register', {
                    title: 'Admin Register - BiteHub',
                    error: 'An admin with this mobile already exists',
                    formData: req.body
                });
            }

            const admin = await adminModel.create({ name, email, mobile, password });

            req.session.regenerate((err) => {
                if (err) {
                    return res.status(500).render('pages/admin-register', {
                        title: 'Admin Register - BiteHub',
                        error: 'Account created but session failed. Please log in.',
                        formData: req.body
                    });
                }
                req.session.user = { id: admin.id, name: admin.name, role: 'admin' };
                req.session.save(() => res.redirect('/admin'));
            });
        } catch (err) {
            console.error('Admin registration error:', err);
            res.status(500).render('pages/admin-register', {
                title: 'Admin Register - BiteHub',
                error: 'Registration failed. Please try again.',
                formData: req.body
            });
        }
    }
};

module.exports = authController;