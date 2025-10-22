const express = require('express');
const cors = require('cors');
const bcrypt = require('bcryptjs');

const app = express();

// Middleware
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// Importar rutas
const authRoutes = require('./routes/authRoutes');
const dataRoutes = require('./routes/dataRoutes');

// Usar rutas
app.use('/api/auth', authRoutes);
app.use('/api', dataRoutes);

// Ruta raíz
app.get('/', (req, res) => {
  res.json({
    message: '🚀 Backend SISLAB funcionando correctamente',
    version: '2.0.0',
    endpoints: {
      auth: {
        login: 'POST /api/auth/login',
        cambiarPassword: 'POST /api/auth/cambiar-password',
        actualizarPerfil: 'POST /api/auth/actualizar-perfil'
      },
      data: {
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
    }
  });
});

// Ruta para verificar estado del servidor y BD
app.get('/api/status', async (req, res) => {
  const { pool } = require('./config/database');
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

// Ruta GET para testing del login
app.get('/api/login', (req, res) => {
  res.json({
    message: 'Usa POST para hacer login',
    endpoint: 'POST /api/auth/login'
  });
});

// Manejo de rutas no encontradas
app.use((req, res) => {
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
  console.log('🔐 Login: POST http://localhost:5000/api/auth/login');
});