const pool = require('../config/db');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const adminModel = {
    async findByMobile(mobile) {
        const [rows] = await pool.execute(
            'SELECT * FROM admins WHERE mobile = ? LIMIT 1',
            [mobile]
        );
        return rows[0];
    },

    async findById(id) {
        const [rows] = await pool.execute(
            'SELECT id, name, email, mobile, created_at FROM admins WHERE id = ? LIMIT 1',
            [id]
        );
        return rows[0];
    },

    async create({ name, email, mobile, password }) {
        const id = uuidv4();
        const hash = await bcrypt.hash(password, 12);
        await pool.execute(
            `INSERT INTO admins (id, name, email, mobile, password, created_at)
             VALUES (?, ?, ?, ?, ?, NOW())`,
            [id, name, email, mobile, hash]
        );
        return this.findById(id);
    },

    async verifyPassword(plainPassword, hashedPassword) {
        if (!hashedPassword) return false;
        if (/^\$2[aby]\$/.test(hashedPassword)) {
            return bcrypt.compare(plainPassword, hashedPassword);
        }
        const match = plainPassword === hashedPassword;
        return match;
    },

    async migratePassword(adminId, plainPassword) {
        const hash = await bcrypt.hash(plainPassword, 12);
        await pool.execute(
            'UPDATE admins SET password = ? WHERE id = ?',
            [hash, adminId]
        );
    }
};

module.exports = adminModel;