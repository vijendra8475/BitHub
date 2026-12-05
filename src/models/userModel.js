const pool = require('../config/db');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const userModel = {
    async findByEmail(email) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE email = ? LIMIT 1',
            [email]
        );
        return rows[0];
    },

    async findById(id) {
        const [rows] = await pool.execute(
            'SELECT id, name, email, mobile, address, created_at FROM users WHERE id = ? LIMIT 1',
            [id]
        );
        return rows[0];
    },

    async findByMobile(mobile) {
        const [rows] = await pool.execute(
            'SELECT * FROM users WHERE mobile = ? LIMIT 1',
            [mobile]
        );
        return rows[0];
    },

    async create({ name, email, mobile, address, password }) {
        const id = uuidv4();
        const hash = await bcrypt.hash(password, 12);
        await pool.execute(
            `INSERT INTO users (id, name, email, mobile, address, password, created_at)
             VALUES (?, ?, ?, ?, ?, ?, NOW())`,
            [id, name, email, mobile, address, hash]
        );
        return this.findById(id);
    },

    async updatePassword(userId, newPassword) {
        const hash = await bcrypt.hash(newPassword, 12);
        await pool.execute(
            'UPDATE users SET password = ? WHERE id = ?',
            [hash, userId]
        );
    },

    async verifyPassword(plainPassword, hashedPassword) {
        if (!hashedPassword) return false;
        if (/^\$2[aby]\$/.test(hashedPassword)) {
            return bcrypt.compare(plainPassword, hashedPassword);
        }
        // Legacy plaintext password - migrate if match
        const match = plainPassword === hashedPassword;
        if (match) {
            // Migration will be handled by caller
        }
        return match;
    },

    async migratePassword(userId, plainPassword) {
        const hash = await bcrypt.hash(plainPassword, 12);
        await pool.execute(
            'UPDATE users SET password = ? WHERE id = ?',
            [hash, userId]
        );
    }
};

module.exports = userModel;