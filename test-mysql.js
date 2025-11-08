// Quick MySQL connection test
const mysql = require('mysql2/promise');

async function testConnection() {
  const password = process.env.DB_PASSWORD || '';
  try {
    const connection = await mysql.createConnection({
      host: process.env.DB_HOST || 'localhost',
      user: process.env.DB_USER || 'root',
      password: password
    });
    console.log('✅ MySQL connection successful!');
    await connection.end();
    return true;
  } catch (error) {
    console.log('❌ Connection failed:', error.message);
    console.log('\nPlease provide your MySQL root password:');
    console.log('  export DB_PASSWORD=yourpassword');
    return false;
  }
}

testConnection();

