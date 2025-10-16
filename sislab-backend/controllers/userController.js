const pool = require('../config/database');

const getUsers = async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT 
        u.id_usuario,
        u.username,
        u.rol,
        COALESCE(d.nombre, a.nombre, 'Administrador') as nombre,
        d.no_empleado,
        a.matricula,
        g.nombre as grupo
      FROM usuarios u
      LEFT JOIN docentes d ON u.id_usuario = d.id_usuario
      LEFT JOIN alumnos a ON u.id_usuario = a.id_usuario
      LEFT JOIN grupos g ON a.id_grupo = g.id_grupo
      ORDER BY u.id_usuario
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo usuarios:', error);
    res.status(500).json([]);
  }
};

const getTeachers = async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT d.id_docente, d.nombre, d.no_empleado, u.username
      FROM docentes d
      JOIN usuarios u ON d.id_usuario = u.id_usuario
      ORDER BY d.nombre
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo docentes:', error);
    res.status(500).json([]);
  }
};

const getGroups = async (req, res) => {
  try {
    const client = await pool.connect();
    const result = await client.query(`
      SELECT id_grupo, nombre 
      FROM grupos 
      ORDER BY nombre
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo grupos:', error);
    res.status(500).json([]);
  }
};

const getTeacherSchedules = async (req, res) => {
  try {
    const { idDocente } = req.params;
    const client = await pool.connect();
    const result = await client.query(`
      SELECT 
        c.id_clase,
        m.nombre as materia,
        l.nombre as laboratorio,
        g.nombre as grupo,
        c.fecha,
        c.hora_inicio,
        c.hora_fin
      FROM clases c
      JOIN materias_docentes_grupos mdg ON c.id_mdg = mdg.id_mdg
      JOIN materias m ON mdg.id_materia = m.id_materia
      JOIN laboratorios l ON c.id_laboratorio = l.id_laboratorio
      JOIN grupos g ON mdg.id_grupo = g.id_grupo
      WHERE mdg.id_docente = $1
      ORDER BY c.fecha, c.hora_inicio
    `, [idDocente]);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo horarios docente:', error);
    res.status(500).json([]);
  }
};

const getStudentSchedules = async (req, res) => {
  try {
    const { idAlumno } = req.params;
    const client = await pool.connect();
    const result = await client.query(`
      SELECT 
        c.id_clase,
        m.nombre as materia,
        d.nombre as docente,
        l.nombre as laboratorio,
        c.fecha,
        c.hora_inicio,
        c.hora_fin
      FROM clases c
      JOIN materias_docentes_grupos mdg ON c.id_mdg = mdg.id_mdg
      JOIN materias m ON mdg.id_materia = m.id_materia
      JOIN docentes d ON mdg.id_docente = d.id_docente
      JOIN laboratorios l ON c.id_laboratorio = l.id_laboratorio
      JOIN alumnos a ON mdg.id_grupo = a.id_grupo
      WHERE a.id_alumno = $1
      ORDER BY c.fecha, c.hora_inicio
    `, [idAlumno]);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo horarios alumno:', error);
    res.status(500).json([]);
  }
};

module.exports = {
  getUsers,
  getTeachers,
  getGroups,
  getTeacherSchedules,
  getStudentSchedules
};