const express = require('express');
const cors = require('cors');

// Importar rutas
const authRoutes = require('./routes/authRoutes');
const userRoutes = require('./routes/userRoutes');
const labRoutes = require('./routes/labRoutes');
const classRoutes = require('./routes/classRoutes');

const app = express();

// Middleware
app.use(cors());
app.use(express.json());

// Rutas
app.use('/api', authRoutes);
app.use('/api', userRoutes);
app.use('/api', labRoutes);
app.use('/api', classRoutes);

// Ruta raíz
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Backend SISLAB funcionando correctamente - Arquitectura MVC',
    version: '2.0.0',
    endpoints: {
      auth: {
        login: 'POST /api/login',
        register: 'POST /api/registro'
      },
      users: {
        allUsers: 'GET /api/admin/usuarios-detalle',
        teachers: 'GET /api/docentes',
        groups: 'GET /api/grupos',
        teacherSchedules: 'GET /api/docente/horarios/:id',
        studentSchedules: 'GET /api/alumno/horarios/:id'
      },
      labs: {
        laboratories: 'GET /api/laboratorios',
        subjects: 'GET /api/materias'
      },
      classes: {
        allClasses: 'GET /api/clases',
        todayAttendances: 'GET /api/asistencias/hoy'
      }
    }
  });
});

// Ruta para verificar estado del servidor y BD
app.get('/api/status', async (req, res) => {
  const pool = require('./config/database');
  try {
    const client = await pool.connect();
    const dbResult = await client.query('SELECT NOW() as time, version() as version');
    client.release();
    
    res.json({
      server: '✅ En línea',
      database: '✅ Conectado',
      timestamp: dbResult.rows[0].time,
      version: dbResult.rows[0].version,
      architecture: 'MVC'
    });
  } catch (error) {
    res.json({
      server: '✅ En línea',
      database: '❌ Desconectado',
      error: error.message,
      architecture: 'MVC'
    });
  }
});

// Manejo de rutas no encontradas
app.use('*', (req, res) => {
  res.status(404).json({
    error: 'Ruta no encontrada',
    path: req.originalUrl,
    method: req.method,
    availableEndpoints: {
      auth: ['POST /api/login', 'POST /api/registro'],
      users: ['GET /api/admin/usuarios-detalle', 'GET /api/docentes', 'GET /api/grupos'],
      labs: ['GET /api/laboratorios', 'GET /api/materias'],
      classes: ['GET /api/clases', 'GET /api/asistencias/hoy']
    }
  });
});

// Iniciar servidor
const PORT = 5000;
app.listen(PORT, () => {
  console.log(`🚀 Servidor backend MVC en: http://localhost:${PORT}`);
  console.log(`📊 Verificar estado: http://localhost:${PORT}/api/status`);
  console.log('🏗️  Arquitectura: Modelo-Vista-Controlador');
  console.log('📋 Rutas organizadas por módulos:');
  console.log('  🔐 Auth: /api/login, /api/registro');
  console.log('  👥 Users: /api/admin/usuarios-detalle, /api/docentes, /api/grupos');
  console.log('  🖥️  Labs: /api/laboratorios, /api/materias');
  console.log('  📅 Classes: /api/clases, /api/asistencias/hoy');
});