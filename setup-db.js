// Quick database setup script
const mysql = require('mysql2/promise');
const fs = require('fs');
const path = require('path');

async function setupDatabase() {
  let connection;
  try {
    // Get password from environment or prompt
    const password = process.env.DB_PASSWORD || '';
    
    if (!password) {
      console.log('⚠️  No DB_PASSWORD set. Trying with empty password...');
      console.log('If this fails, set DB_PASSWORD environment variable:');
      console.log('  export DB_PASSWORD=yourpassword');
      console.log('  node setup-db.js\n');
    }

    // Connect without specifying database first
    connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: password
    });

    console.log('Connected to MySQL server');

    // Create database if it doesn't exist
    await connection.query('CREATE DATABASE IF NOT EXISTS fitplate');
    console.log('Database "fitplate" ready');

    // Switch to the database
    await connection.query('USE fitplate');
    console.log('Using fitplate database');

    // Read and execute schema
    const schemaPath = path.join(__dirname, 'sql', 'schema.sql');
    const schema = fs.readFileSync(schemaPath, 'utf8');
    const statements = schema.split(';').filter(s => s.trim().length > 0);
    
    for (const statement of statements) {
      if (statement.trim()) {
        await connection.query(statement);
      }
    }
    console.log('Schema imported successfully');

    // Read and execute seed data
    const seedPath = path.join(__dirname, 'sql', 'seed_meals.sql');
    const seed = fs.readFileSync(seedPath, 'utf8');
    const seedStatements = seed.split(';').filter(s => s.trim().length > 0);
    
    for (const statement of seedStatements) {
      if (statement.trim()) {
        await connection.query(statement);
      }
    }
    console.log('Seed data imported successfully');

    console.log('\n✅ Database setup complete!');
    console.log('You can now start the server with: cd server && npm start');

  } catch (error) {
    console.error('❌ Error setting up database:', error.message);
    process.exit(1);
  } finally {
    if (connection) {
      await connection.end();
    }
  }
}

setupDatabase();

