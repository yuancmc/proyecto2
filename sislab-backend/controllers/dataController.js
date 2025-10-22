const { pool } = require('../config/database');

const dataController = {
  getGrupos: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        SELECT id_grupo, nombre 
        FROM grupos 
        ORDER BY nombre
      `);
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo grupos:', error);
      res.json([]);
    } finally {
      if (client) client.release();
    }
  },

  getLaboratorios: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        SELECT id_laboratorio, nombre, ubicacion, estado 
        FROM laboratorios 
        ORDER BY id_laboratorio
      `);
      console.log('Laboratorios encontrados:', result.rows.length);
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo laboratorios:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  },

  actualizarLaboratorio: async (req, res) => {
    let client;
    try {
      const { id_laboratorio, nombre, ubicacion, estado } = req.body;

      if (!id_laboratorio) {
        return res.status(400).json({
          success: false,
          message: 'ID de laboratorio es requerido'
        });
      }

      client = await pool.connect();
      const updateQuery = `
        UPDATE laboratorios 
        SET nombre = $1, ubicacion = $2, estado = $3 
        WHERE id_laboratorio = $4 
        RETURNING *
      `;
      const result = await client.query(updateQuery, [nombre, ubicacion, estado, id_laboratorio]);

      if (result.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Laboratorio no encontrado'
        });
      }

      res.json({
        success: true,
        message: 'Laboratorio actualizado exitosamente',
        laboratorio: result.rows[0]
      });

    } catch (error) {
      console.error('Error actualizando laboratorio:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor: ' + error.message
      });
    } finally {
      if (client) client.release();
    }
  },

  getDocentes: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        SELECT d.id_docente, d.nombre, d.no_empleado, u.email
        FROM docentes d
        JOIN usuarios u ON d.id_usuario = u.id_usuario
        ORDER BY d.nombre
      `);
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo docentes:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  },

  // NUEVO: Obtener información específica del docente
  getDocenteInfo: async (req, res) => {
    let client;
    try {
      const { id_docente } = req.params;
      client = await pool.connect();
      const result = await client.query(`
        SELECT d.id_docente, d.nombre, d.no_empleado, d.id_usuario, u.email
        FROM docentes d
        INNER JOIN usuarios u ON d.id_usuario = u.id_usuario
        WHERE d.id_docente = $1
      `, [id_docente]);
      
      if (result.rows.length === 0) {
        return res.status(404).json({ error: 'Docente no encontrado' });
      }
      
      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error obteniendo datos del docente:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    } finally {
      if (client) client.release();
    }
  },

  getMaterias: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        SELECT id_materia, nombre, clave 
        FROM materias 
        ORDER BY nombre
      `);
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo materias:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  },

  getClases: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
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
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo clases:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  },

  getAsistenciasHoy: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
      const today = new Date().toISOString().split('T')[0];
      const result = await client.query(`
        SELECT COUNT(*) as count 
        FROM asistencias a 
        JOIN clases c ON a.id_clase = c.id_clase 
        WHERE c.fecha = $1
      `, [today]);
      res.json(result.rows[0]);
    } catch (error) {
      console.error('Error obteniendo asistencias de hoy:', error);
      res.json({ count: 0 });
    } finally {
      if (client) client.release();
    }
  },

  // NUEVO: Obtener asistencias de hoy para admin (alumnos y docentes)
  getAsistenciasHoyAdmin: async (req, res) => {
    let client;
    try {
      const hoy = new Date().toISOString().split('T')[0];
      client = await pool.connect();
      
      const result = await client.query(`
        SELECT 
          a.id_asistencia,
          a.hora_ingreso,
          al.nombre as nombre_persona,
          al.matricula as identificador,
          g.nombre as grupo,
          u.email,
          u.foto_perfil,
          m.nombre as materia,
          l.nombre as laboratorio,
          'alumno' as tipo
        FROM asistencias a
        INNER JOIN alumnos al ON a.id_alumno = al.id_alumno
        INNER JOIN usuarios u ON al.id_usuario = u.id_usuario
        INNER JOIN clases c ON a.id_clase = c.id_clase
        INNER JOIN materias_docentes_grupos mdg ON c.id_mdg = mdg.id_mdg
        INNER JOIN materias m ON mdg.id_materia = m.id_materia
        INNER JOIN laboratorios l ON c.id_laboratorio = l.id_laboratorio
        INNER JOIN grupos g ON al.id_grupo = g.id_grupo
        WHERE DATE(a.hora_ingreso) = $1
        
        UNION ALL
        
        SELECT 
          ad.id_asistencia,
          ad.hora_ingreso,
          d.nombre as nombre_persona,
          d.no_empleado as identificador,
          'Docente' as grupo,
          u.email,
          u.foto_perfil,
          m.nombre as materia,
          l.nombre as laboratorio,
          'docente' as tipo
        FROM asistencias_docentes ad
        INNER JOIN docentes d ON ad.id_docente = d.id_docente
        INNER JOIN usuarios u ON d.id_usuario = u.id_usuario
        INNER JOIN clases c ON ad.id_clase = c.id_clase
        INNER JOIN materias_docentes_grupos mdg ON c.id_mdg = mdg.id_mdg
        INNER JOIN materias m ON mdg.id_materia = m.id_materia
        INNER JOIN laboratorios l ON c.id_laboratorio = l.id_laboratorio
        WHERE DATE(ad.hora_ingreso) = $1
        
        ORDER BY hora_ingreso DESC
      `, [hoy]);
      
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo asistencias de hoy para admin:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    } finally {
      if (client) client.release();
    }
  },

  // NUEVO: Registrar asistencia de alumno
  registrarAsistenciaAlumno: async (req, res) => {
    let client;
    try {
      const { id_clase, id_alumno, hora_ingreso } = req.body;
      
      // Verificar si ya existe una asistencia para este alumno en esta clase hoy
      client = await pool.connect();
      
      const verificarQuery = `
        SELECT id_asistencia 
        FROM asistencias 
        WHERE id_clase = $1 AND id_alumno = $2 AND DATE(hora_ingreso) = DATE($3)
      `;
      
      const verificarResult = await client.query(verificarQuery, [
        id_clase, 
        id_alumno, 
        hora_ingreso || new Date()
      ]);
      
      if (verificarResult.rows.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Ya has registrado asistencia para esta clase hoy' 
        });
      }
      
      const insertQuery = `
        INSERT INTO asistencias (id_clase, id_alumno, hora_ingreso)
        VALUES ($1, $2, $3)
        RETURNING id_asistencia
      `;
      
      const result = await client.query(insertQuery, [
        id_clase, 
        id_alumno, 
        hora_ingreso || new Date()
      ]);
      
      res.json({ 
        success: true, 
        id_asistencia: result.rows[0].id_asistencia,
        message: 'Asistencia registrada exitosamente'
      });
    } catch (error) {
      console.error('Error registrando asistencia:', error);
      res.status(500).json({ 
        success: false,
        error: 'Error interno del servidor' 
      });
    } finally {
      if (client) client.release();
    }
  },

  // NUEVO: Registrar asistencia de docente
  registrarAsistenciaDocente: async (req, res) => {
    let client;
    try {
      const { id_clase, id_docente, hora_ingreso } = req.body;
      
      // Verificar si ya existe una asistencia para este docente en esta clase hoy
      client = await pool.connect();
      
      const verificarQuery = `
        SELECT id_asistencia 
        FROM asistencias_docentes 
        WHERE id_clase = $1 AND id_docente = $2 AND DATE(hora_ingreso) = DATE($3)
      `;
      
      const verificarResult = await client.query(verificarQuery, [
        id_clase, 
        id_docente, 
        hora_ingreso || new Date()
      ]);
      
      if (verificarResult.rows.length > 0) {
        return res.status(400).json({ 
          success: false, 
          message: 'Ya has registrado asistencia para esta clase hoy' 
        });
      }
      
      const insertQuery = `
        INSERT INTO asistencias_docentes (id_clase, id_docente, hora_ingreso)
        VALUES ($1, $2, $3)
        RETURNING id_asistencia
      `;
      
      const result = await client.query(insertQuery, [
        id_clase, 
        id_docente, 
        hora_ingreso || new Date()
      ]);
      
      res.json({ 
        success: true, 
        id_asistencia: result.rows[0].id_asistencia,
        message: 'Asistencia de docente registrada exitosamente'
      });
    } catch (error) {
      console.error('Error registrando asistencia docente:', error);
      res.status(500).json({ 
        success: false,
        error: 'Error interno del servidor' 
      });
    } finally {
      if (client) client.release();
    }
  },

  // NUEVO: Obtener asistencias por clase (para docente)
  getAsistenciasPorClase: async (req, res) => {
    let client;
    try {
      const { id_clase } = req.params;
      client = await pool.connect();
      
      const result = await client.query(`
        SELECT 
          a.id_asistencia,
          a.hora_ingreso,
          al.nombre as nombre_alumno,
          al.matricula,
          g.nombre as grupo,
          u.email,
          u.foto_perfil
        FROM asistencias a
        INNER JOIN alumnos al ON a.id_alumno = al.id_alumno
        INNER JOIN usuarios u ON al.id_usuario = u.id_usuario
        INNER JOIN grupos g ON al.id_grupo = g.id_grupo
        WHERE a.id_clase = $1
        ORDER BY a.hora_ingreso DESC
      `, [id_clase]);
      
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo asistencias por clase:', error);
      res.status(500).json({ error: 'Error interno del servidor' });
    } finally {
      if (client) client.release();
    }
  },

  getUsuariosDetalle: async (req, res) => {
    let client;
    try {
      client = await pool.connect();
      const result = await client.query(`
        SELECT
          u.id_usuario,
          u.email,
          u.rol,
          u.foto_perfil,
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
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo usuarios:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  },

  getHorariosDocente: async (req, res) => {
    let client;
    try {
      const { idDocente } = req.params;
      client = await pool.connect();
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
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo horarios docente:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  },

  getHorariosAlumno: async (req, res) => {
    let client;
    try {
      const { idAlumno } = req.params;
      client = await pool.connect();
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
      res.json(result.rows);
    } catch (error) {
      console.error('Error obteniendo horarios alumno:', error);
      res.status(500).json([]);
    } finally {
      if (client) client.release();
    }
  }
};

module.exports = dataController;