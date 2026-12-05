const pool = require('../config/db');

const VALID_CATEGORIES = ['veg', 'nonveg', 'icecream', 'milkshake', 'juice', 'cake'];

const menuModel = {
    async getByCategory(category, options = {}) {
        if (!VALID_CATEGORIES.includes(category)) {
            return [];
        }

        const { limit = 50, offset = 0, sort = 'name', order = 'ASC' } = options;
        const validSort = ['name', 'price', 'created_at'].includes(sort) ? sort : 'name';
        const validOrder = ['ASC', 'DESC'].includes(order.toUpperCase()) ? order.toUpperCase() : 'ASC';
        const lim = Number(limit);
        const off = Number(offset);

        const [rows] = await pool.execute(
            `SELECT id, name, price, img, des, category, created_at
             FROM menu_items
             WHERE category = ? AND is_active = 1
             ORDER BY \`${validSort}\` ${validOrder}
             LIMIT ${lim} OFFSET ${off}`,
            [category]
        );
        return rows;
    },

    async getAll(options = {}) {
        const { limit = 100, offset = 0, category, search } = options;
        let sql = 'SELECT id, name, price, img, des, category, created_at FROM menu_items WHERE is_active = 1';
        const params = [];

        if (category && VALID_CATEGORIES.includes(category)) {
            sql += ' AND category = ?';
            params.push(category);
        }

        if (search) {
            sql += ' AND (LOWER(name) LIKE LOWER(?) OR LOWER(des) LIKE LOWER(?))';
            const term = `%${search}%`;
            params.push(term, term);
        }

        sql += ' ORDER BY category, name LIMIT ? OFFSET ?';
        params.push(limit, offset);

        const [rows] = await pool.execute(sql, params);
        return rows;
    },

    async search(query, options = {}) {
        const { limit = 50 } = options;
        const term = `%${query}%`;

        const [rows] = await pool.execute(
            `SELECT id, name, price, img, des, category
             FROM menu_items
             WHERE is_active = 1
               AND (LOWER(name) LIKE LOWER(?) OR LOWER(des) LIKE LOWER(?))
             ORDER BY name ASC
             LIMIT ?`,
            [term, term, limit]
        );
        return rows;
    },

    async findById(id) {
        const [rows] = await pool.execute(
            'SELECT id, name, price, img, des, category FROM menu_items WHERE id = ? AND is_active = 1 LIMIT 1',
            [id]
        );
        return rows[0];
    },

    async findByIds(ids) {
        if (!ids.length) return [];
        const placeholders = ids.map(() => '?').join(',');
        const [rows] = await pool.execute(
            `SELECT id, name, price, img, des, category FROM menu_items WHERE id IN (${placeholders}) AND is_active = 1`,
            ids
        );
        return rows;
    },

    async create(data) {
        const { v4: uuidv4 } = require('uuid');
        const id = uuidv4();
        await pool.execute(
            `INSERT INTO menu_items (id, name, category, price, img, des, is_active, sort_order)
             VALUES (?, ?, ?, ?, ?, ?, ?, ?)`,
            [id, data.name, data.category, data.price, data.img || null, data.des || null, data.is_active ?? 1, data.sort_order ?? 0]
        );
        return this.findById(id);
    },

    async update(id, data) {
        const fields = [];
        const params = [];
        const allowed = ['name', 'category', 'price', 'img', 'des', 'is_active', 'sort_order'];

        for (const key of allowed) {
            if (data[key] !== undefined) {
                fields.push(`\`${key}\` = ?`);
                params.push(data[key]);
            }
        }

        if (!fields.length) return null;
        params.push(id);

        await pool.execute(
            `UPDATE menu_items SET ${fields.join(', ')} WHERE id = ?`,
            params
        );
        return this.findById(id);
    },

    async delete(id) {
        await pool.execute('UPDATE menu_items SET is_active = 0 WHERE id = ?', [id]);
        return true;
    },

    async getCategories() {
        const [rows] = await pool.execute(
            'SELECT category, COUNT(*) as count FROM menu_items WHERE is_active = 1 GROUP BY category'
        );
        return rows;
    }
};

module.exports = menuModel;