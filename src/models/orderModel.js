const pool = require('../config/db');
const cartModel = require('./cartModel');
const { v4: uuidv4 } = require('uuid');

const orderModel = {
    async createFromCart(userId, instruction = '') {
        const conn = await pool.getConnection();
        try {
            await conn.beginTransaction();

            const [userRows] = await conn.execute(
                'SELECT id, name, mobile, email, address FROM users WHERE id = ? LIMIT 1',
                [userId]
            );
            if (!userRows.length) throw new Error('User not found');
            const user = userRows[0];

            const cartItems = await cartModel.getByUserId(userId);
            if (!cartItems.length) throw new Error('Cart is empty');

            const total = cartItems.reduce(
                (sum, item) => sum + Number(item.price) * Number(item.quantity),
                0
            );

            const orderId = uuidv4();

            await conn.execute(
                `INSERT INTO orders
                 (id, user_id, status, total, customer_name, mobile, email, address, instruction, created_at)
                 VALUES (?, ?, 'pending', ?, ?, ?, ?, ?, ?, NOW())`,
                [orderId, userId, total, user.name, user.mobile, user.email, user.address, instruction || null]
            );

            for (const item of cartItems) {
                const itemId = uuidv4();
                await conn.execute(
                    `INSERT INTO order_items (id, order_id, item_name, price, quantity, category)
                     VALUES (?, ?, ?, ?, ?, ?)`,
                    [itemId, orderId, item.item, item.price, item.quantity, item.category]
                );
            }

            await conn.execute('DELETE FROM cart WHERE user_id = ?', [userId]);
            await conn.commit();

            return {
                id: orderId,
                items: cartItems.map(i => `${i.item} (${i.quantity})`).join(', '),
                total,
                instruction: instruction || '',
                status: 'pending'
            };
        } catch (err) {
            await conn.rollback();
            throw err;
        } finally {
            conn.release();
        }
    },

    async findByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT id, items, price as total, status, instruction, created_at
             FROM orders
             WHERE user_id = ?
             ORDER BY created_at DESC`,
            [userId]
        );
        return rows;
    },

    async findById(orderId) {
        const [rows] = await pool.execute(
            `SELECT o.*, u.name as customer_name
             FROM orders o
             JOIN users u ON u.id = o.user_id
             WHERE o.id = ?
             LIMIT 1`,
            [orderId]
        );
        return rows[0];
    },

    async findWithItems(orderId) {
        const order = await this.findById(orderId);
        if (!order) return null;

        const [items] = await pool.execute(
            'SELECT item_name as item, price, quantity, category FROM order_items WHERE order_id = ?',
            [orderId]
        );
        return { ...order, items };
    },

    async getAll(options = {}) {
        const { limit = 50, offset = 0, status } = options;
        let sql = `SELECT o.*, u.name as user_name FROM orders o JOIN users u ON u.id = o.user_id`;
        const params = [];

        if (status) {
            sql += ' WHERE o.status = ?';
            params.push(status);
        }

        sql += ' ORDER BY o.created_at DESC LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [rows] = await pool.execute(sql, params);
        return rows;
    },

    async getStats() {
        const [rows] = await pool.execute(
            `SELECT
                COUNT(*) as total,
                SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) as pending,
                SUM(CASE WHEN status = 'accepted' THEN 1 ELSE 0 END) as accepted,
                SUM(CASE WHEN status = 'rejected' THEN 1 ELSE 0 END) as rejected,
                SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) as cancelled
             FROM orders`
        );
        return rows[0];
    },

    async updateStatus(orderId, status) {
        const validStatuses = ['pending', 'accepted', 'rejected', 'cancelled'];
        if (!validStatuses.includes(status)) {
            throw new Error('Invalid status');
        }
        await pool.execute('UPDATE orders SET status = ? WHERE id = ?', [status, orderId]);
        return { id: orderId, status };
    }
};

module.exports = orderModel;