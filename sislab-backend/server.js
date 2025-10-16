const express = require('express');
const cors = require('cors');
const { Pool } = require('pg');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Configuración de PostgreSQL
const pool = new Pool({
  user: 'postgres',
  host: 'localhost',
  database: 'SISLAB',
  password: 'Camila12!',
  port: 5432,
});

// Verificar conexión a la base de datos
pool.on('connect', () => {
  console.log('✅ Conectado a la base de datos PostgreSQL');
});

pool.on('error', (err) => {
  console.error('❌ Error de conexión a la base de datos:', err);
});

// Ruta raíz
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Backend SISLAB funcionando correctamente',
    version: '1.0.0',
    endpoints: {
      status: 'GET /api/status',
      login: 'POST /api/login',
      registro: 'POST /api/registro/alumno',
      grupos: 'GET /api/grupos',
      laboratorios: 'GET /api/laboratorios',
      docentes: 'GET /api/docentes',
      materias: 'GET /api/materias',
      clases: 'GET /api/clases',
      asistenciasHoy: 'GET /api/asistencias/hoy',
      usuariosDetalle: 'GET /api/admin/usuarios-detalle',
      horariosDocente: 'GET /api/docente/horarios/:id',
      horariosAlumno: 'GET /api/alumno/horarios/:id'
    }
  });
});

// Ruta para verificar estado del servidor y BD
app.get('/api/status', async (req, res) => {
  try {
    const client = await pool.connect();
    const dbResult = await client.query('SELECT NOW() as time, version() as version');
    client.release();
    
    res.json({
      server: '✅ En línea',
      database: '✅ Conectado',
      timestamp: dbResult.rows[0].time,
      version: dbResult.rows[0].version
    });
  } catch (error) {
    res.json({
      server: '✅ En línea',
      database: '❌ Desconectado',
      error: error.message
    });
  }
});

// Ruta de login
app.post('/api/login', async (req, res) => {
  let client;
  try {
    const { username, password } = req.body;

    console.log('🔐 Intento de login para:', username);

    if (!username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Usuario y contraseña son requeridos'
      });
    }

    client = await pool.connect();

    const userQuery = `
      SELECT id_usuario, username, password, rol 
      FROM usuarios 
      WHERE username = $1 AND password = $2
    `;
    
    const userResult = await client.query(userQuery, [username, password]);
    
    if (userResult.rows.length === 0) {
      return res.status(401).json({
        success: false,
        message: 'Usuario o contraseña incorrectos'
      });
    }

    const user = userResult.rows[0];
    let userInfo = { id_usuario: user.id_usuario };
    let nombreCompleto = 'Usuario';

    if (user.rol === 'docente') {
      const docenteQuery = `
        SELECT id_docente, nombre, no_empleado 
        FROM docentes 
        WHERE id_usuario = $1
      `;
      const docenteResult = await client.query(docenteQuery, [user.id_usuario]);
      if (docenteResult.rows.length > 0) {
        userInfo = { ...userInfo, ...docenteResult.rows[0] };
        nombreCompleto = docenteResult.rows[0].nombre;
      }
    } else if (user.rol === 'alumno') {
      const alumnoQuery = `
        SELECT a.id_alumno, a.nombre, a.matricula, g.nombre as grupo
        FROM alumnos a 
        LEFT JOIN grupos g ON a.id_grupo = g.id_grupo
        WHERE a.id_usuario = $1
      `;
      const alumnoResult = await client.query(alumnoQuery, [user.id_usuario]);
      if (alumnoResult.rows.length > 0) {
        userInfo = { ...userInfo, ...alumnoResult.rows[0] };
        nombreCompleto = alumnoResult.rows[0].nombre;
      }
    } else if (user.rol === 'admin') {
      nombreCompleto = 'Administrador del Sistema';
    }

    console.log('✅ Login exitoso para:', username);
    
    res.json({
      success: true,
      message: 'Login exitoso',
      user: {
        username: user.username,
        rol: user.rol,
        name: nombreCompleto,
        info: userInfo
      }
    });

  } catch (error) {
    console.error('💥 Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor: ' + error.message
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// Ruta para obtener grupos
app.get('/api/grupos', async (req, res) => {
  let client;
  try {
    client = await pool.connect();
    const result = await client.query(`
      SELECT id_grupo, nombre 
      FROM grupos 
      ORDER BY nombre
    `);
    client.release();
    res.json(result.rows);
  } catch (error) {
    console.error('Error obteniendo grupos:', error);
    if (client) client.release();
    res.json([]);
  }
});

// Ruta para obtener laboratorios
app.get('/api/laboratorios', async (req, res) => {
  try {
    const client = await pool.connect();
    
    // Solo las columnas que sabemos que existen en tu BD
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
});

// Ruta para registro de alumnos
app.post('/api/registro/alumno', async (req, res) => {
  let client;
  try {
    const { nombre, matricula, id_grupo, username, password } = req.body;

    console.log('📝 Intentando registro para:', username);

    if (!nombre || !matricula || !id_grupo || !username || !password) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son requeridos'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    client = await pool.connect();
    await client.query('BEGIN');

    const userCheck = await client.query(
      'SELECT id_usuario FROM usuarios WHERE username = $1',
      [username]
    );

    if (userCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'El nombre de usuario ya está en uso'
      });
    }

    const matriculaCheck = await client.query(
      'SELECT id_alumno FROM alumnos WHERE matricula = $1',
      [matricula]
    );

    if (matriculaCheck.rows.length > 0) {
      await client.query('ROLLBACK');
      return res.status(400).json({
        success: false,
        message: 'La matrícula ya está registrada'
      });
    }

    const usuarioResult = await client.query(
      'INSERT INTO usuarios (username, password, rol) VALUES ($1, $2, $3) RETURNING id_usuario',
      [username, password, 'alumno']
    );

    const id_usuario = usuarioResult.rows[0].id_usuario;

    await client.query(
      'INSERT INTO alumnos (nombre, matricula, id_grupo, id_usuario) VALUES ($1, $2, $3, $4)',
      [nombre, matricula, id_grupo, id_usuario]
    );

    await client.query('COMMIT');

    console.log('✅ Registro exitoso para:', username);

    res.json({
      success: true,
      message: 'Registro exitoso. Ahora puedes iniciar sesión.',
      user: {
        username: username,
        nombre: nombre,
        matricula: matricula
      }
    });

  } catch (error) {
    if (client) {
      await client.query('ROLLBACK');
    }
    console.error('💥 Error en registro:', error);
    res.status(500).json({
      success: false,
      message: 'Error interno del servidor: ' + error.message
    });
  } finally {
    if (client) {
      client.release();
    }
  }
});

// RUTAS PARA DATOS DINÁMICOS

// Docentes
app.get('/api/docentes', async (req, res) => {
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
});

// Materias
app.get('/api/materias', async (req, res) => {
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
});

// Clases
app.get('/api/clases', async (req, res) => {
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
});

// Asistencias de hoy
app.get('/api/asistencias/hoy', async (req, res) => {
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
});

// Usuarios detalle (para admin)
app.get('/api/admin/usuarios-detalle', async (req, res) => {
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
});

// Horarios de docente
app.get('/api/docente/horarios/:idDocente', async (req, res) => {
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
});

/// Ruta para horarios de alumno
app.get('/api/alumno/horarios/:idAlumno', async (req, res) => {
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
});

// Ruta GET para testing del login
app.get('/api/login', (req, res) => {
  res.json({
    message: 'Usa POST para hacer login',
    endpoint: 'POST /api/login'
  });
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    path: req.originalUrl,
    method: req.method
  });
});

// Iniciar servidor
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor backend en: http://localhost:${PORT}`);
  console.log(`📊 Verificar estado: http://localhost:${PORT}/api/status`);
  console.log('📋 Rutas disponibles:');
  console.log('  GET  /api/status');
  console.log('  POST /api/login');
  console.log('  GET  /api/laboratorios');
  console.log('  GET  /api/docentes');
  console.log('  GET  /api/materias');
  console.log('  GET  /api/clases');
  console.log('  GET  /api/asistencias/hoy');
  console.log('  GET  /api/admin/usuarios-detalle');
});