const { body, param, query, validationResult } = require('express-validator');

const handleValidation = (req, res, next) => {
    const errors = validationResult(req);
    if (!errors.isEmpty()) {
        return res.status(400).json({
            success: false,
            errors: errors.array().map(e => ({ field: e.path, message: e.msg }))
        });
    }
    next();
};

const userRegisterValidation = [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
    body('mobile').trim().notEmpty().withMessage('Mobile is required').isLength({ max: 20 }),
    body('address').trim().notEmpty().withMessage('Address is required').isLength({ max: 500 }),
    body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be 8-128 characters'),
    body('confirmPassword').custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error('Passwords do not match');
        }
        return true;
    }),
    handleValidation
];

const userLoginValidation = [
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidation
];

const adminLoginValidation = [
    body('mobile').trim().notEmpty().withMessage('Mobile is required'),
    body('password').notEmpty().withMessage('Password is required'),
    handleValidation
];

const adminRegisterValidation = [
    body('name').trim().notEmpty().withMessage('Name is required').isLength({ max: 100 }),
    body('email').trim().isEmail().withMessage('Valid email required').normalizeEmail(),
    body('mobile').trim().notEmpty().withMessage('Mobile is required').isLength({ max: 20 }),
    body('password').isLength({ min: 8, max: 128 }).withMessage('Password must be 8-128 characters'),
    body('confirmPassword').custom((value, { req }) => {
        if (value !== req.body.password) {
            throw new Error('Passwords do not match');
        }
        return true;
    }),
    handleValidation
];

const orderValidation = [
    body('instruction').optional().trim().isLength({ max: 500 }),
    handleValidation
];

const cartAddValidation = [
    param('id').isUUID().withMessage('Invalid user ID'),
    body('foodId').isUUID().withMessage('Invalid food ID'),
    body('quantity').optional().isInt({ min: 1, max: 99 }),
    handleValidation
];

const cartUpdateValidation = [
    param('id').isUUID().withMessage('Invalid user ID'),
    param('itemId').isUUID().withMessage('Invalid item ID'),
    body('quantity').isInt({ min: 0, max: 99 }).withMessage('Quantity must be 0-99'),
    handleValidation
];

const idParamValidation = [
    param('id').isUUID().withMessage('Invalid ID format'),
    handleValidation
];

const searchValidation = [
    query('q').optional().trim().isLength({ min: 1, max: 100 }),
    handleValidation
];

module.exports = {
    userRegisterValidation,
    userLoginValidation,
    adminLoginValidation,
    adminRegisterValidation,
    orderValidation,
    cartAddValidation,
    cartUpdateValidation,
    idParamValidation,
    searchValidation,
    handleValidation
};