const pool = require('../config/database');

const getLabs = async (req, res) => {
  try {
    const client = await pool.connect();
    
    // Solo las columnas que sabemos que existen
    const result = await client.query(`
      SELECT id_laboratorio, nombre, ubicacion, estado
      FROM laboratorios 
      ORDER BY id_laboratorio
    `);
    
    client.release();
    console.log(`✅ Laboratorios encontrados: ${result.rows.length}`);
    res.json(result.rows);
    
  } catch (error) {
    console.error('Error obteniendo laboratorios:', error);
    res.status(500).json([]);
  }
};

const getSubjects = async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT id_materia, nombre, clave
      FROM materias 
      ORDER BY nombre
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo materias:', error);
    res.status(500).json([]);
  }
};

module.exports = {
  getLabs,
  getSubjects
};