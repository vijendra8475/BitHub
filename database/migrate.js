/**
 * Database Migration Script for BiteHub Restructure
 *
 * This script creates the new normalized schema:
 * - menu_items (unified table for all food categories)
 * - order_items (normalized order line items)
 * - sessions (for express-mysql-session)
 * - Adds created_at to users, admins, orders
 * - Updates password columns to VARCHAR(255)
 *
 * Run with: node database/migrate.js
 */

require('dotenv').config();
const mysql = require('mysql2/promise');

const MIGRATIONS = [
    // 1. Create sessions table for express-mysql-session
    `CREATE TABLE IF NOT EXISTS \`sessions\` (
        \`session_id\` VARCHAR(128) NOT NULL,
        \`expires\` INT(11) UNSIGNED NOT NULL,
        \`data\` MEDIUMTEXT,
        PRIMARY KEY (\`session_id\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

    // 2. Create unified menu_items table
    `CREATE TABLE IF NOT EXISTS \`menu_items\` (
        \`id\` CHAR(36) NOT NULL,
        \`name\` VARCHAR(100) NOT NULL,
        \`category\` ENUM('veg','nonveg','icecream','milkshake','juice','cake') NOT NULL,
        \`price\` INT NOT NULL,
        \`img\` VARCHAR(500) DEFAULT NULL,
        \`des\` VARCHAR(500) DEFAULT NULL,
        \`is_active\` TINYINT(1) NOT NULL DEFAULT 1,
        \`sort_order\` INT NOT NULL DEFAULT 0,
        \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
        PRIMARY KEY (\`id\`),
        KEY \`idx_menu_category\` (\`category\`, \`is_active\`, \`sort_order\`)
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

    // 3. Add index on orders.id for FK, then create order_items table
    `CREATE INDEX IF NOT EXISTS \`idx_orders_id\` ON \`orders\` (\`id\`);`,

    // 3b. Create order_items table for normalized order lines
    `CREATE TABLE IF NOT EXISTS \`order_items\` (
        \`id\` CHAR(36) NOT NULL,
        \`order_id\` VARCHAR(50) NOT NULL,
        \`item_name\` VARCHAR(100) NOT NULL,
        \`price\` INT NOT NULL,
        \`quantity\` INT NOT NULL,
        \`category\` VARCHAR(20) NOT NULL,
        PRIMARY KEY (\`id\`),
        KEY \`idx_order_items_order\` (\`order_id\`),
        CONSTRAINT \`fk_order_item_order\` FOREIGN KEY (\`order_id\`) REFERENCES \`orders\` (\`id\`) ON DELETE CASCADE
    ) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4;`,

    // 4. Add created_at to users if not exists
    `ALTER TABLE \`users\`
     ADD COLUMN IF NOT EXISTS \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;`,

    // 5. Add created_at to admins if not exists
    `ALTER TABLE \`admins\`
     ADD COLUMN IF NOT EXISTS \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;`,

    // 6. Add created_at to orders if not exists (some rows may not have it)
    `ALTER TABLE \`orders\`
     ADD COLUMN IF NOT EXISTS \`created_at\` TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP;`,

    // 7. Ensure password columns are VARCHAR(255) for bcrypt
    `ALTER TABLE \`users\` MODIFY COLUMN \`password\` VARCHAR(255) NOT NULL;`,

    // 8. Ensure admins password column is VARCHAR(255)
    `ALTER TABLE \`admins\` MODIFY COLUMN \`password\` VARCHAR(255) NOT NULL;`,

    // 9. Add id column to admins if not exists (for UUID)
    `ALTER TABLE \`admins\` ADD COLUMN IF NOT EXISTS \`id\` CHAR(36) NOT NULL FIRST;`,

    // 9b. Add PRIMARY KEY to admins
    `ALTER TABLE \`admins\` ADD PRIMARY KEY (\`id\`);`,

    // 9c. Add UNIQUE constraints to admins (will fail silently if exists due to catch handling)
    `ALTER TABLE \`admins\` ADD UNIQUE INDEX \`uq_admins_email\` (\`email\`);`,

    `ALTER TABLE \`admins\` ADD UNIQUE INDEX \`uq_admins_mobile\` (\`mobile\`);`,

    // 10. Add id column to users if not exists (for UUID)
    `ALTER TABLE \`users\` ADD COLUMN IF NOT EXISTS \`id\` CHAR(36);`,

    // 10b. Populate NULL ids in users with UUIDs
    `UPDATE \`users\` SET \`id\` = UUID() WHERE \`id\` IS NULL OR \`id\` = '';`,

    // 10c. Make id NOT NULL
    `ALTER TABLE \`users\` MODIFY COLUMN \`id\` CHAR(36) NOT NULL;`,

    // 10d. Add PRIMARY KEY to users
    `ALTER TABLE \`users\` ADD PRIMARY KEY (\`id\`);`,

    // 10c. Add UNIQUE constraints to users
    `ALTER TABLE \`users\` ADD UNIQUE INDEX \`uq_users_email\` (\`email\`);`,

    `ALTER TABLE \`users\` ADD UNIQUE INDEX \`uq_users_mobile\` (\`mobile\`);`,

    // 11. Add FK from cart to menu_items (will be added after data migration)
    // 12. Add FK from orders to users (will be added after data migration)
];

async function migrate() {
    const pool = mysql.createPool({
        host: process.env.DB_HOST,
        port: Number(process.env.DB_PORT || 4000),
        user: process.env.DB_USER,
        password: process.env.DB_PASSWORD,
        database: process.env.DB_NAME || 'rest',
        ssl: { minVersion: 'TLSv1.2' },
        multipleStatements: true
    });

    console.log('🔄 Starting database migration...\n');

    let successCount = 0;
    let skipCount = 0;

    for (let i = 0; i < MIGRATIONS.length; i++) {
        const sql = MIGRATIONS[i];
        console.log(`Running migration ${i + 1}/${MIGRATIONS.length}...`);

        try {
            await pool.query(sql);
            console.log('  ✅ Done\n');
            successCount++;
        } catch (err) {
            // Check if error is "already exists" type
            const message = err.message || '';
            if (
                message.includes('already exists') ||
                message.includes('Duplicate key') ||
                message.includes('Duplicate entry') ||
                message.includes('Multiple primary key') ||
                message.includes('Duplicate column') ||
                (err.code === 'ER_DUP_KEY') ||
                (err.code === 'ER_MULTIPLE_PRI_KEY') ||
                (err.code === 'ER_DUP_ENTRY') ||
                (err.code === 'ER_DUP_FIELDNAME')
            ) {
                console.log('  ⚠️  Skipped (already exists)\n');
                skipCount++;
            } else {
                console.error('  ❌ Failed:', err.message);
                console.error(err);
                process.exit(1);
            }
        }
    }

    console.log(`\n🎉 Migration completed!`);
    console.log(`   ✅ Successful: ${successCount}`);
    console.log(`   ⚠️  Skipped: ${skipCount}`);
    console.log(`   📊 Total: ${MIGRATIONS.length}`);

    await pool.end();
}

if (require.main === module) {
    migrate();
}

module.exports = { migrate };