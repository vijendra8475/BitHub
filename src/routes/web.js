const express = require('express');
const router = express.Router();

const authController = require('../controllers/authController');
const homeController = require('../controllers/homeController');
const menuController = require('../controllers/menuController');
const cartController = require('../controllers/cartController');
const orderController = require('../controllers/orderController');
const adminController = require('../controllers/adminController');

const { requireAuth, requireAdmin, requireOwnership, attachUser } = require('../middleware/auth');
const { userRegisterValidation, userLoginValidation, adminLoginValidation, adminRegisterValidation, orderValidation, cartAddValidation, cartUpdateValidation, idParamValidation, searchValidation } = require('../middleware/validation');

router.use(attachUser);

router.get('/', (req, res) => res.redirect('/home'));
router.get('/home', homeController.index);

router.get('/menu/:category', menuController.category);
router.get('/search', searchValidation, menuController.search);

router.get('/user-login', authController.showUserLogin);
router.post('/user-login', userLoginValidation, authController.userLogin);
router.get('/user-register', authController.showUserRegister);
router.post('/user-register', userRegisterValidation, authController.userRegister);

router.get('/admin-login', authController.showAdminLogin);
router.post('/admin-login', adminLoginValidation, authController.adminLogin);
router.get('/admin-register', (req, res) => res.render('pages/admin-register', { title: 'Admin Register - BiteHub' }));
router.post('/admin-register', adminRegisterValidation, authController.adminRegister);

router.get('/logout', authController.logout);

router.get('/cart', requireAuth, cartController.view);
router.post('/cart/add', requireAuth, cartAddValidation, cartController.add);
router.post('/cart/update/:itemId', requireAuth, cartUpdateValidation, cartController.update);
router.post('/cart/remove/:itemId', requireAuth, idParamValidation, cartController.remove);

router.post('/orders', requireAuth, orderValidation, orderController.place);
router.get('/orders', requireAuth, orderController.myOrders);
router.get('/orders/:orderId', requireAuth, orderController.orderDetail);
router.post('/orders/:orderId/cancel', requireAuth, idParamValidation, orderController.cancel);

router.get('/admin', requireAdmin, adminController.dashboard);
router.get('/admin/orders', requireAdmin, adminController.orders);
router.get('/admin/orders/:orderId', requireAdmin, adminController.orderDetail);
router.post('/admin/orders/:orderId/status', requireAdmin, adminController.updateStatus);

module.exports = router;