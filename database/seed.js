/**
 * Data Migration Script for BiteHub
 *
 * Migrates data from old separate food tables to new unified menu_items table.
 * Also creates default admin and test user accounts.
 *
 * Run AFTER migrate.js: node database/seed.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');
const bcrypt = require('bcrypt');
const { v4: uuidv4 } = require('uuid');

const pool = mysql.createPool({
    host: process.env.DB_HOST,
    port: Number(process.env.DB_PORT || 4000),
    user: process.env.DB_USER,
    password: process.env.DB_PASSWORD,
    database: process.env.DB_NAME || 'rest',
    ssl: { minVersion: 'TLSv1.2' },
    waitForConnections: true,
    connectionLimit: 5,
    queueLimit: 0
});

async function seed() {
    const conn = await pool.getConnection();
    try {
        console.log('🌱 Starting data migration...\n');

        // 1. Check if menu_items already has data
        const [existing] = await conn.execute('SELECT COUNT(*) as count FROM menu_items');
        if (existing[0].count > 0) {
            console.log('  ℹ️  menu_items already has data, skipping food migration');
        } else {
            // 2. Migrate data from old tables
            console.log('  📦 Migrating food data from old tables...');

            const categoryMap = {
                vegfood: 'veg',
                nonvegfood: 'nonveg',
                icecream: 'icecream',
                milkshakes: 'milkshake',
                juices: 'juice',
                cakes: 'cake'
            };

            let totalMigrated = 0;
            let sortOrder = 0;

            for (const [oldTable, category] of Object.entries(categoryMap)) {
                try {
                    const [rows] = await conn.execute(`SELECT * FROM \`${oldTable}\``);
                    if (!rows.length) {
                        console.log(`    ⚠️  ${oldTable} is empty or doesn't exist`);
                        continue;
                    }

                    for (const row of rows) {
                        const id = uuidv4();
                        const name = row.name || row.flavor;
                        const price = Number(row.price) || 0;
                        const img = row.img || null;
                        const des = row.des || `Delicious ${name} prepared with fresh ingredients.`;

                        await conn.execute(
                            `INSERT INTO menu_items (id, name, category, price, img, des, is_active, sort_order)
                             VALUES (?, ?, ?, ?, ?, ?, 1, ?)`,
                            [id, name, category, price, img, des, sortOrder++]
                        );
                        totalMigrated++;
                    }
                    console.log(`    ✅ Migrated ${rows.length} items from ${oldTable}`);
                } catch (err) {
                    console.log(`    ⚠️  Could not migrate ${oldTable}: ${err.message}`);
                }
            }

            console.log(`\n  🎉 Total items migrated: ${totalMigrated}\n`);
        }

        // 3. Create default admin if not exists
        const [admins] = await conn.execute('SELECT COUNT(*) as count FROM admins');
        if (admins[0].count === 0) {
            const adminId = uuidv4();
            const adminHash = await bcrypt.hash('admin123', 12);
            await conn.execute(
                `INSERT INTO admins (id, name, email, mobile, password, created_at)
                 VALUES (?, 'Admin User', 'admin@bitehub.com', '9876543210', ?, NOW())`,
                [adminId, adminHash]
            );
            console.log('  👑 Created default admin: mobile=9876543210, password=admin123');
        }

        // 4. Create test user if not exists
        const [users] = await conn.execute('SELECT COUNT(*) as count FROM users');
        if (users[0].count === 0) {
            const userId = uuidv4();
            const userHash = await bcrypt.hash('user123', 12);
            await conn.execute(
                `INSERT INTO users (id, name, email, mobile, address, password, created_at)
                 VALUES (?, 'Test User', 'user@test.com', '9876543211', '123 Test Street, City', ?, NOW())`,
                [userId, userHash]
            );
            console.log('  👤 Created test user: email=user@test.com, password=user123');
        }

        // 5. Migrate cart data to use menu_items FK (optional - for existing carts)
        try {
            await conn.execute(`
                UPDATE cart c
                JOIN menu_items m ON LOWER(REPLACE(c.category, '-', '')) = m.category
                    AND (
                        (m.category = 'veg' AND m.name = c.item) OR
                        (m.category = 'nonveg' AND m.name = c.item) OR
                        (m.category = 'milkshake' AND m.name = c.item) OR
                        (m.category = 'juice' AND m.name = c.item) OR
                        (m.category = 'cake' AND m.name = c.item) OR
                        (m.category = 'icecream' AND m.name = c.item)
                    )
                SET c.item_id = m.id
                WHERE c.item_id IS NULL OR c.item_id = ''
            `);
            console.log('  🔗 Linked existing cart items to menu_items');
        } catch (err) {
            console.log('  ℹ️  Cart linking skipped:', err.message);
        }

        console.log('\n🎉 Data migration completed successfully!');
        console.log('\n📋 Login credentials:');
        console.log('   Admin:  mobile=9876543210  password=admin123');
        console.log('   User:   email=user@test.com  password=user123');

    } catch (err) {
        console.error('❌ Seed failed:', err.message);
        console.error(err);
        throw err;
    } finally {
        conn.release();
        await pool.end();
    }
}

if (require.main === module) {
    seed().catch(() => process.exit(1));
}

module.exports = { seed };