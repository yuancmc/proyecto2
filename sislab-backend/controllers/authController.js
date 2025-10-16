const pool = require('../config/database');

const login = async (req, res) => {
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
};

const register = async (req, res) => {
  let client;
  try {
    const { nombre, username, password, rol, matricula, no_empleado, id_grupo } = req.body;

    console.log('📝 Intentando registro para:', username, 'rol:', rol);

    // Validaciones básicas
    if (!nombre || !username || !password || !rol) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos básicos son requeridos'
      });
    }

    if (password.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 6 caracteres'
      });
    }

    if (rol === 'alumno' && (!matricula || !id_grupo)) {
      return res.status(400).json({
        success: false,
        message: 'Matrícula y grupo son requeridos para alumnos'
      });
    }

    if (rol === 'docente' && !no_empleado) {
      return res.status(400).json({
        success: false,
        message: 'Número de empleado es requerido para docentes'
      });
    }

    client = await pool.connect();
    await client.query('BEGIN');

    // 1. Verificar si el username ya existe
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

    // 2. Verificar duplicados según el rol
    if (rol === 'alumno') {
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
    } else if (rol === 'docente') {
      const empleadoCheck = await client.query(
        'SELECT id_docente FROM docentes WHERE no_empleado = $1',
        [no_empleado]
      );

      if (empleadoCheck.rows.length > 0) {
        await client.query('ROLLBACK');
        return res.status(400).json({
          success: false,
          message: 'El número de empleado ya está registrado'
        });
      }
    }

    // 3. Insertar en tabla usuarios
    const usuarioResult = await client.query(
      'INSERT INTO usuarios (username, password, rol) VALUES ($1, $2, $3) RETURNING id_usuario',
      [username, password, rol]
    );

    const id_usuario = usuarioResult.rows[0].id_usuario;

    // 4. Insertar en tabla específica según el rol
    if (rol === 'alumno') {
      await client.query(
        'INSERT INTO alumnos (nombre, matricula, id_grupo, id_usuario) VALUES ($1, $2, $3, $4)',
        [nombre, matricula, id_grupo, id_usuario]
      );
    } else if (rol === 'docente') {
      await client.query(
        'INSERT INTO docentes (nombre, no_empleado, id_usuario) VALUES ($1, $2, $3)',
        [nombre, no_empleado, id_usuario]
      );
    }

    await client.query('COMMIT');

    console.log('✅ Registro exitoso para:', username);

    res.json({
      success: true,
      message: `Registro exitoso. ${rol} registrado correctamente.`,
      user: {
        username: username,
        nombre: nombre,
        rol: rol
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
};

module.exports = {
  login,
  register
};