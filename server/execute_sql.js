const fs = require('fs');
const path = require('path');
const dotenv = require('dotenv');

dotenv.config();

const { pool } = require('./src/config/database');

async function run() {
  try {
    console.log('Starting Database SQL File Execution...');

    let schemaPath = path.join(__dirname, 'schema.sql');
    if (!fs.existsSync(schemaPath)) {
      schemaPath = path.join(__dirname, '../database/schema.sql');
    }
    
    let seedPath = path.join(__dirname, 'seed.sql');
    if (!fs.existsSync(seedPath)) {
      seedPath = path.join(__dirname, '../database/seed.sql');
    }

    const schemaSql = fs.readFileSync(schemaPath, 'utf8');
    const seedSql = fs.readFileSync(seedPath, 'utf8');

    // Run schema
    console.log(`Executing ${path.basename(schemaPath)}...`);
    await pool.query(schemaSql);
    console.log(`Success: ${path.basename(schemaPath)} executed successfully.`);

    // Run seed
    console.log(`Executing ${path.basename(seedPath)}...`);
    await pool.query(seedSql);
    console.log(`Success: ${path.basename(seedPath)} executed successfully.`);

    // Verify
    const verifyRes = await pool.query(`SELECT to_regclass('public.users') as exists;`);
    const exists = verifyRes.rows[0].exists;
    if (exists) {
      console.log('Verification Success: public.users table exists.');
    } else {
      console.log('Verification Error: public.users table does not exist.');
    }

  } catch (err) {
    console.error('Execution Failed.');
    console.error(`PostgreSQL Error: ${err.message}`);
  } finally {
    await pool.end();
  }
}

run();
