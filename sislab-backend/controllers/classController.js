const pool = require('../config/database');

const getClasses = async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT 
        c.id_clase,
        m.nombre as materia,
        d.nombre as docente,
        l.nombre as laboratorio,
        g.nombre as grupo,
        c.fecha,
        c.hora_inicio,
        c.hora_fin
      FROM clases c
      JOIN materias_docentes_grupos mdg ON c.id_mdg = mdg.id_mdg
      JOIN materias m ON mdg.id_materia = m.id_materia
      JOIN docentes d ON mdg.id_docente = d.id_docente
      JOIN laboratorios l ON c.id_laboratorio = l.id_laboratorio
      JOIN grupos g ON mdg.id_grupo = g.id_grupo
      ORDER BY c.fecha, c.hora_inicio
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo clases:', error);
    res.status(500).json([]);
  }
};

const getTodayAttendances = async (req, res) => {
  try {
    const client = await pool.connect();
    const today = new Date().toISOString().split('T')[0];
    const result = await client.query(`
      SELECT COUNT(*) as count 
      FROM asistencias a 
      JOIN clases c ON a.id_clase = c.id_clase 
      WHERE c.fecha = $1
    `, [today]);
    client.release();
    res.json(result.rows[0]);
  } catch (error) {
    console.error('Error obteniendo asistencias de hoy:', error);
    res.status(500).json({ count: 0 });
  }
};

module.exports = {
  getClasses,
  getTodayAttendances
};