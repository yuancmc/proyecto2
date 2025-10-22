const bcrypt = require('bcryptjs');
const { pool } = require('../config/database');

const authController = {
  login: async (req, res) => {
    let client;
    try {
      const { email, password } = req.body;
      console.log('Intento de login para:', email);

      if (!email || !password) {
        return res.status(400).json({
          success: false,
          message: 'Email y contraseña son requeridos'
        });
      }

      client = await pool.connect();
      const userQuery = `
        SELECT id_usuario, email, password_hash, rol, foto_perfil
        FROM usuarios 
        WHERE email = $1
      `;
      const userResult = await client.query(userQuery, [email]);

      if (userResult.rows.length === 0) {
        return res.status(401).json({
          success: false,
          message: 'Email o contraseña incorrectos'
        });
      }

      const user = userResult.rows[0];
      const isPasswordValid = await bcrypt.compare(password, user.password_hash);

      if (!isPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'Email o contraseña incorrectos'
        });
      }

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

      console.log('Login exitoso para:', email);
      res.json({
        success: true,
        message: 'Login exitoso',
        user: {
          email: user.email,
          rol: user.rol,
          name: nombreCompleto,
          foto_perfil: user.foto_perfil,
          info: userInfo
        }
      });

    } catch (error) {
      console.error('Error en login:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor: ' + error.message
      });
    } finally {
      if (client) client.release();
    }
  },

  cambiarPassword: async (req, res) => {
    let client;
    try {
      const { id_usuario, password_actual, nueva_password } = req.body;

      if (!id_usuario || !password_actual || !nueva_password) {
        return res.status(400).json({
          success: false,
          message: 'Todos los campos son requeridos'
        });
      }

      if (nueva_password.length < 6) {
        return res.status(400).json({
          success: false,
          message: 'La nueva contraseña debe tener al menos 6 caracteres'
        });
      }

      client = await pool.connect();
      const userQuery = 'SELECT password_hash FROM usuarios WHERE id_usuario = $1';
      const userResult = await client.query(userQuery, [id_usuario]);

      if (userResult.rows.length === 0) {
        return res.status(404).json({
          success: false,
          message: 'Usuario no encontrado'
        });
      }

      const user = userResult.rows[0];
      const isCurrentPasswordValid = await bcrypt.compare(password_actual, user.password_hash);

      if (!isCurrentPasswordValid) {
        return res.status(401).json({
          success: false,
          message: 'La contraseña actual es incorrecta'
        });
      }

      const saltRounds = 10;
      const nuevaPasswordHash = await bcrypt.hash(nueva_password, saltRounds);

      const updateQuery = `
        UPDATE usuarios 
        SET password_hash = $1, updated_at = CURRENT_TIMESTAMP 
        WHERE id_usuario = $2
      `;
      await client.query(updateQuery, [nuevaPasswordHash, id_usuario]);

      console.log('Contraseña actualizada para usuario:', id_usuario);
      res.json({
        success: true,
        message: 'Contraseña actualizada exitosamente'
      });

    } catch (error) {
      console.error('Error cambiando contraseña:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor: ' + error.message
      });
    } finally {
      if (client) client.release();
    }
  },

  actualizarPerfil: async (req, res) => {
    let client;
    try {
      const { id_usuario, foto_perfil } = req.body;

      if (!id_usuario) {
        return res.status(400).json({
          success: false,
          message: 'ID de usuario es requerido'
        });
      }

      client = await pool.connect();
      const updateQuery = `
        UPDATE usuarios 
        SET foto_perfil = $1, updated_at = CURRENT_TIMESTAMP 
        WHERE id_usuario = $2 
        RETURNING foto_perfil
      `;
      const result = await client.query(updateQuery, [foto_perfil, id_usuario]);

      console.log('Perfil actualizado para usuario:', id_usuario);
      res.json({
        success: true,
        message: 'Perfil actualizado exitosamente',
        foto_perfil: result.rows[0].foto_perfil
      });

    } catch (error) {
      console.error('Error actualizando perfil:', error);
      res.status(500).json({
        success: false,
        message: 'Error interno del servidor: ' + error.message
      });
    } finally {
      if (client) client.release();
    }
  }
};

module.exports = authController;