const { Pool } = require('pg');

const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'SISLAB',
  password: 'Camila12!',
  port: 5432,
});

pool.on('connect', () => {
  console.log('💤 Conectado a la base de datos PostgreSQL');
});

pool.on('error', (err) => {
  console.error('✗ Error de conexión a la base de datos:', err);
});

module.exports = { pool };