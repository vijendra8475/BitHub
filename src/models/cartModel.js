const pool = require('../config/db');

const cartModel = {
    async getByUserId(userId) {
        const [rows] = await pool.execute(
            `SELECT c.id as cart_id, c.item_id, c.quantity, c.category,
                    m.name as item, m.price, m.img, m.des, m.category as item_category
             FROM cart c
             JOIN menu_items m ON m.id = c.item_id
             WHERE c.user_id = ? AND m.is_active = 1
             ORDER BY c.created_at`,
            [userId]
        );
        return rows;
    },

    async getItem(userId, itemId) {
        const [rows] = await pool.execute(
            'SELECT * FROM cart WHERE user_id = ? AND item_id = ? LIMIT 1',
            [userId, itemId]
        );
        return rows[0];
    },

    async addOrIncrement(userId, itemId, category) {
        const existing = await this.getItem(userId, itemId);
        if (existing) {
            await pool.execute(
                'UPDATE cart SET quantity = quantity + 1 WHERE id = ?',
                [existing.id]
            );
            return { ...existing, quantity: existing.quantity + 1 };
        }

        const { v4: uuidv4 } = require('uuid');
        const id = uuidv4();
        await pool.execute(
            'INSERT INTO cart (id, user_id, item_id, quantity, category) VALUES (?, ?, ?, 1, ?)',
            [id, userId, itemId, category]
        );
        return { id, quantity: 1 };
    },

    async updateQuantity(cartId, userId, quantity) {
        if (quantity <= 0) {
            await pool.execute('DELETE FROM cart WHERE id = ? AND user_id = ?', [cartId, userId]);
            return 0;
        }
        await pool.execute(
            'UPDATE cart SET quantity = ? WHERE id = ? AND user_id = ?',
            [quantity, cartId, userId]
        );
        return quantity;
    },

    async removeItem(cartId, userId) {
        await pool.execute('DELETE FROM cart WHERE id = ? AND user_id = ?', [cartId, userId]);
        return true;
    },

    async clear(userId) {
        await pool.execute('DELETE FROM cart WHERE user_id = ?', [userId]);
        return true;
    },

    async getTotalItems(userId) {
        const [rows] = await pool.execute(
            'SELECT COALESCE(SUM(quantity), 0) as total FROM cart WHERE user_id = ?',
            [userId]
        );
        return rows[0].total;
    },

    async getTotalPrice(userId) {
        const [rows] = await pool.execute(
            `SELECT COALESCE(SUM(c.quantity * m.price), 0) as total
             FROM cart c
             JOIN menu_items m ON m.id = c.item_id
             WHERE c.user_id = ? AND m.is_active = 1`,
            [userId]
        );
        return rows[0].total;
    }
};

module.exports = cartModel;