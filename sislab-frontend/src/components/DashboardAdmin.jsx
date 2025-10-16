import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../App.css';

const API_BASE = '/api';

const DashboardAdmin = ({ userData, onLogout }) => {
  const [activeMenu, setActiveMenu] = useState('asistencias');
  const [laboratorios, setLaboratorios] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [clases, setClases] = useState([]);
  const [asistenciasHoy, setAsistenciasHoy] = useState([]);
  const [asistenciasCount, setAsistenciasCount] = useState({ count: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [mostrarRegistro, setMostrarRegistro] = useState(false);
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroGrupo, setFiltroGrupo] = useState('todos');
  const [orden, setOrden] = useState('a-z');

  // Estados para el registro
  const [registroData, setRegistroData] = useState({
    tipo: 'alumno',
    nombre: '',
    matricula: '',
    no_empleado: '',
    id_grupo: '',
    username: '',
    password: '',
    confirmPassword: ''
  });
  const [grupos, setGrupos] = useState([]);
  const [registroLoading, setRegistroLoading] = useState(false);

  useEffect(() => {
    cargarDatosSegunMenu();
    if (activeMenu === 'usuarios') {
      cargarGrupos();
    }
  }, [activeMenu]);

  const cargarGrupos = async () => {
    try {
      const response = await axios.get(`${API_BASE}/grupos`);
      setGrupos(response.data);
    } catch (error) {
      console.error('Error cargando grupos:', error);
    }
  };

  const cargarDatosSegunMenu = async () => {
    setLoading(true);
    setError('');
    try {
      let response;
      
      switch(activeMenu) {
        case 'laboratorios':
          response = await axios.get(`${API_BASE}/laboratorios`);
          setLaboratorios(response.data);
          break;
        case 'docentes':
          response = await axios.get(`${API_BASE}/docentes`);
          setDocentes(response.data);
          break;
        case 'materias':
          response = await axios.get(`${API_BASE}/materias`);
          setMaterias(response.data);
          break;
        case 'clases':
          response = await axios.get(`${API_BASE}/clases`);
          setClases(response.data);
          break;
        case 'usuarios':
          response = await axios.get(`${API_BASE}/admin/usuarios-detalle`);
          setUsuarios(response.data);
          break;
        case 'asistencias':
          // Cargar asistencias detalladas de hoy
          response = await axios.get(`${API_BASE}/asistencias/detalle-hoy`);
          setAsistenciasHoy(response.data);
          break;
        default:
          break;
      }

      // Cargar contador de asistencias para las métricas
      try {
        const asistenciasResponse = await axios.get(`${API_BASE}/asistencias/hoy`);
        setAsistenciasCount(asistenciasResponse.data);
      } catch (asistError) {
        console.log('⚠️ No se pudieron cargar asistencias, usando valor por defecto');
        setAsistenciasCount({ count: 0 });
      }
      
    } catch (error) {
      console.error('Error cargando datos:', error);
      setError(`Error al cargar ${activeMenu}: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

  // Función para manejar el registro
  const handleRegistroChange = (e) => {
    const { name, value } = e.target;
    setRegistroData(prev => ({
      ...prev,
      [name]: value
    }));

    // Generar username automáticamente
    if (name === 'nombre' || name === 'matricula' || name === 'no_empleado') {
      const nombreBase = registroData.nombre.split(' ')[0]?.toLowerCase() || '';
      const identificador = registroData.tipo === 'alumno' ? 
        (registroData.matricula || '').toLowerCase() : 
        (registroData.no_empleado || '').toLowerCase();
      
      if (nombreBase && identificador) {
        const usernameSugerido = `${nombreBase}.${identificador}`.replace(/[^a-zA-Z0-9._]/g, '');
        setRegistroData(prev => ({ ...prev, username: usernameSugerido }));
      }
    }
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    setError('');

    // Validaciones
    if (!registroData.nombre.trim()) {
      setError('El nombre completo es requerido');
      return;
    }

    if (registroData.tipo === 'alumno' && !registroData.matricula.trim()) {
      setError('La matrícula es requerida para alumnos');
      return;
    }

    if (registroData.tipo === 'docente' && !registroData.no_empleado.trim()) {
      setError('El número de empleado es requerido para docentes');
      return;
    }

    if (registroData.tipo === 'alumno' && !registroData.id_grupo) {
      setError('Debes seleccionar un grupo para el alumno');
      return;
    }

    if (!registroData.username.trim()) {
      setError('El nombre de usuario es requerido');
      return;
    }

    if (registroData.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return;
    }

    if (registroData.password !== registroData.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return;
    }

    setRegistroLoading(true);
    try {
      const dataEnvio = {
        nombre: registroData.nombre.trim(),
        username: registroData.username.trim(),
        password: registroData.password,
        rol: registroData.tipo
      };

      if (registroData.tipo === 'alumno') {
        dataEnvio.matricula = registroData.matricula.trim();
        dataEnvio.id_grupo = parseInt(registroData.id_grupo);
      } else {
        dataEnvio.no_empleado = registroData.no_empleado.trim();
      }

      const response = await axios.post(`${API_BASE}/registro`, dataEnvio);
      
      if (response.data.success) {
        alert('✅ ' + response.data.message);
        setMostrarRegistro(false);
        setRegistroData({
          tipo: 'alumno',
          nombre: '',
          matricula: '',
          no_empleado: '',
          id_grupo: '',
          username: '',
          password: '',
          confirmPassword: ''
        });
        cargarDatosSegunMenu(); // Recargar la lista de usuarios
      } else {
        throw new Error(response.data.message);
      }

    } catch (error) {
      console.error('Error en registro:', error);
      if (error.response && error.response.data && error.response.data.message) {
        setError(error.response.data.message);
      } else {
        setError('Error de conexión. Intenta nuevamente.');
      }
    } finally {
      setRegistroLoading(false);
    }
  };

  // Filtrar y ordenar usuarios
  const usuariosFiltrados = usuarios
    .filter(user => {
      if (filtroRol !== 'todos' && user.rol !== filtroRol) return false;
      if (filtroGrupo !== 'todos' && user.grupo !== filtroGrupo) return false;
      return true;
    })
    .sort((a, b) => {
      if (orden === 'a-z') return a.nombre.localeCompare(b.nombre);
      if (orden === 'z-a') return b.nombre.localeCompare(a.nombre);
      return 0;
    });

  const metricsData = [
    { 
      title: 'Laboratorios', 
      value: laboratorios.length.toString(), 
      icon: '🖥️' 
    },
    { 
      title: 'Usuarios', 
      value: usuarios.length.toString(), 
      icon: '👥' 
    },
    { 
      title: 'Asistencias Hoy', 
      value: asistenciasCount.count.toString(), 
      icon: '✅' 
    },
    { 
      title: 'Clases', 
      value: clases.length.toString(), 
      icon: '📅' 
    }
  ];

  const renderRegistro = () => (
    <div className="registro-modal">
      <div className="registro-content">
        <div className="registro-header">
          <h2>Registrar Nuevo Usuario</h2>
          <button 
            className="btn-cerrar"
            onClick={() => setMostrarRegistro(false)}
          >
            ×
          </button>
        </div>

        {error && <div className="error-message">⚠️ {error}</div>}

        <form onSubmit={handleRegistro} className="registro-form">
          <div className="form-row">
            <div className="form-group">
              <label className="input-label">Tipo de Usuario *</label>
              <select
                name="tipo"
                className="form-input"
                value={registroData.tipo}
                onChange={handleRegistroChange}
                required
              >
                <option value="alumno">Alumno</option>
                <option value="docente">Docente</option>
              </select>
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="input-label">Nombre Completo *</label>
              <input
                type="text"
                name="nombre"
                className="form-input"
                value={registroData.nombre}
                onChange={handleRegistroChange}
                placeholder="Ej: Juan Pérez García"
                required
              />
            </div>
          </div>

          <div className="form-row">
            {registroData.tipo === 'alumno' ? (
              <>
                <div className="form-group">
                  <label className="input-label">Matrícula *</label>
                  <input
                    type="text"
                    name="matricula"
                    className="form-input"
                    value={registroData.matricula}
                    onChange={handleRegistroChange}
                    placeholder="Ej: A2024001"
                    required
                  />
                </div>
                <div className="form-group">
                  <label className="input-label">Grupo *</label>
                  <select
                    name="id_grupo"
                    className="form-input"
                    value={registroData.id_grupo}
                    onChange={handleRegistroChange}
                    required
                  >
                    <option value="">Selecciona un grupo</option>
                    {grupos.map(grupo => (
                      <option key={grupo.id_grupo} value={grupo.id_grupo}>
                        {grupo.nombre}
                      </option>
                    ))}
                  </select>
                </div>
              </>
            ) : (
              <div className="form-group">
                <label className="input-label">Número de Empleado *</label>
                <input
                  type="text"
                  name="no_empleado"
                  className="form-input"
                  value={registroData.no_empleado}
                  onChange={handleRegistroChange}
                  placeholder="Ej: D001"
                  required
                />
              </div>
            )}
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="input-label">Usuario *</label>
              <input
                type="text"
                name="username"
                className="form-input"
                value={registroData.username}
                onChange={handleRegistroChange}
                placeholder="Nombre de usuario"
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label className="input-label">Contraseña *</label>
              <input
                type="password"
                name="password"
                className="form-input"
                value={registroData.password}
                onChange={handleRegistroChange}
                placeholder="Mínimo 6 caracteres"
                required
                minLength="6"
              />
            </div>
            <div className="form-group">
              <label className="input-label">Confirmar Contraseña *</label>
              <input
                type="password"
                name="confirmPassword"
                className="form-input"
                value={registroData.confirmPassword}
                onChange={handleRegistroChange}
                placeholder="Repite la contraseña"
                required
              />
            </div>
          </div>

          <div className="form-actions">
            <button 
              type="button" 
              className="btn-cancelar"
              onClick={() => setMostrarRegistro(false)}
            >
              Cancelar
            </button>
            <button 
              type="submit" 
              className="btn-registrar"
              disabled={registroLoading}
            >
              {registroLoading ? '🔄 Registrando...' : 'Registrar Usuario'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );

  const renderAsistencias = () => (
    <div className="asistencias-section">
      <div className="section-header">
        <h2>Asistencias del Día ({asistenciasHoy.length})</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>

      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando asistencias...</div>
      ) : asistenciasHoy.length === 0 ? (
        <div className="no-data">
          <h3>📭 No hay asistencias registradas hoy</h3>
          <p>Las asistencias aparecerán cuando los alumnos escaneen sus QR en los laboratorios</p>
        </div>
      ) : (
        <div className="asistencias-grid">
          {asistenciasHoy.map(asistencia => (
            <div key={asistencia.id_asistencia} className="asistencia-card">
              <div className="asistencia-header">
                <h3>{asistencia.alumno}</h3>
                <span className="asistencia-hora">
                  {new Date(asistencia.hora_ingreso).toLocaleTimeString('es-ES')}
                </span>
              </div>
              <div className="asistencia-info">
                <p><strong>Matrícula:</strong> {asistencia.matricula}</p>
                <p><strong>Materia:</strong> {asistencia.materia}</p>
                <p><strong>Docente:</strong> {asistencia.docente}</p>
                <p><strong>Laboratorio:</strong> {asistencia.laboratorio}</p>
                <p><strong>Clase:</strong> {new Date(asistencia.fecha).toLocaleDateString('es-ES')} - {asistencia.hora_inicio}</p>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderUsuarios = () => (
    <div className="usuarios-section">
      <div className="section-header">
        <h2>Gestión de Usuarios ({usuariosFiltrados.length})</h2>
        <div className="header-actions">
          <button 
            className="btn-primary"
            onClick={() => setMostrarRegistro(true)}
          >
            👤 Registrar Nuevo Usuario
          </button>
          <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
            {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
          </button>
        </div>
      </div>

      {/* Filtros */}
      <div className="filtros-container">
        <div className="filtro-group">
          <label>Filtrar por rol:</label>
          <select 
            value={filtroRol} 
            onChange={(e) => setFiltroRol(e.target.value)}
            className="filtro-select"
          >
            <option value="todos">Todos los roles</option>
            <option value="admin">Administradores</option>
            <option value="docente">Docentes</option>
            <option value="alumno">Alumnos</option>
          </select>
        </div>

        <div className="filtro-group">
          <label>Filtrar por grupo:</label>
          <select 
            value={filtroGrupo} 
            onChange={(e) => setFiltroGrupo(e.target.value)}
            className="filtro-select"
          >
            <option value="todos">Todos los grupos</option>
            {[...new Set(usuarios.map(u => u.grupo).filter(Boolean))].map(grupo => (
              <option key={grupo} value={grupo}>{grupo}</option>
            ))}
          </select>
        </div>

        <div className="filtro-group">
          <label>Ordenar por:</label>
          <select 
            value={orden} 
            onChange={(e) => setOrden(e.target.value)}
            className="filtro-select"
          >
            <option value="a-z">A - Z</option>
            <option value="z-a">Z - A</option>
          </select>
        </div>
      </div>
      
      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando usuarios...</div>
      ) : usuariosFiltrados.length === 0 ? (
        <div className="no-data">No hay usuarios registrados</div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Usuario</th>
                <th>Rol</th>
                <th>Información</th>
                <th>Grupo</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {usuariosFiltrados.map(user => (
                <tr key={user.id_usuario}>
                  <td>{user.nombre}</td>
                  <td>{user.username}</td>
                  <td>
                    <span className={`badge ${user.rol}`}>
                      {user.rol}
                    </span>
                  </td>
                  <td>{user.no_empleado || user.matricula || 'N/A'}</td>
                  <td>{user.grupo || 'N/A'}</td>
                  <td>
                    <button className="btn-editar">Editar</button>
                    <button className="btn-eliminar">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderLaboratorios = () => (
    <div className="laboratorios-section">
      <div className="section-header">
        <h2>Laboratorios ({laboratorios.length})</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>
      
      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando laboratorios...</div>
      ) : laboratorios.length === 0 ? (
        <div className="no-data">No hay laboratorios registrados</div>
      ) : (
        <div className="laboratorios-grid">
          {laboratorios.map(lab => (
            <div key={lab.id_laboratorio} className="laboratorio-card">
              <h3>{lab.nombre}</h3>
              <div className="lab-info">
                <span className={`estado ${lab.estado}`}>
                  {lab.estado?.charAt(0)?.toUpperCase() + lab.estado?.slice(1) || 'Desconocido'}
                </span>
                <div className="lab-details">
                  <span><strong>Ubicación:</strong> {lab.ubicacion || 'No especificada'}</span>
                </div>
              </div>
              <div className="card-actions">
                <button className="btn-editar">Editar</button>
                <button className="btn-eliminar">Eliminar</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderDocentes = () => (
    <div className="docentes-section">
      <div className="section-header">
        <h2>Docentes ({docentes.length})</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>
      
      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando docentes...</div>
      ) : docentes.length === 0 ? (
        <div className="no-data">No hay docentes registrados</div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>No. Empleado</th>
                <th>Usuario</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {docentes.map(docente => (
                <tr key={docente.id_docente}>
                  <td>{docente.nombre}</td>
                  <td>{docente.no_empleado}</td>
                  <td>{docente.username}</td>
                  <td>
                    <button className="btn-editar">Editar</button>
                    <button className="btn-eliminar">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderMaterias = () => (
    <div className="materias-section">
      <div className="section-header">
        <h2>Materias ({materias.length})</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>
      
      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando materias...</div>
      ) : materias.length === 0 ? (
        <div className="no-data">No hay materias registradas</div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Nombre</th>
                <th>Clave</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {materias.map(materia => (
                <tr key={materia.id_materia}>
                  <td>{materia.nombre}</td>
                  <td>{materia.clave}</td>
                  <td>
                    <button className="btn-editar">Editar</button>
                    <button className="btn-eliminar">Eliminar</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderClases = () => (
    <div className="clases-section">
      <div className="section-header">
        <h2>Clases Programadas ({clases.length})</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>
      
      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando clases...</div>
      ) : clases.length === 0 ? (
        <div className="no-data">No hay clases programadas</div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Materia</th>
                <th>Docente</th>
                <th>Laboratorio</th>
                <th>Grupo</th>
                <th>Fecha</th>
                <th>Horario</th>
              </tr>
            </thead>
            <tbody>
              {clases.map(clase => (
                <tr key={clase.id_clase}>
                  <td>{clase.materia}</td>
                  <td>{clase.docente}</td>
                  <td>{clase.laboratorio}</td>
                  <td>{clase.grupo}</td>
                  <td>{new Date(clase.fecha).toLocaleDateString('es-ES')}</td>
                  <td>{clase.hora_inicio} - {clase.hora_fin}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderReportes = () => (
    <div className="reportes-section">
      <h2>Reportes del Sistema</h2>
      <div className="info-card">
        <p>Genera reportes detallados del sistema</p>
        <div className="report-actions">
          <button className="action-btn">📊 Reporte de Asistencias</button>
          <button className="action-btn">📈 Reporte de Uso de Laboratorios</button>
          <button className="action-btn">👥 Reporte de Usuarios</button>
          <button className="action-btn">📅 Reporte de Horarios</button>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch(activeMenu) {
      case 'asistencias':
        return renderAsistencias();
      case 'laboratorios':
        return renderLaboratorios();
      case 'docentes':
        return renderDocentes();
      case 'materias':
        return renderMaterias();
      case 'clases':
        return renderClases();
      case 'reportes':
        return renderReportes();
      case 'usuarios':
        return renderUsuarios();
      default:
        return renderAsistencias();
    }
  };

  return (
    <div className="dashboard-admin">
      <header className="admin-header">
        <div className="header-left">
          <div className="logo">
            <span>UNACH</span>
          </div>
          <h1>Panel de Administración - SISLAB</h1>
        </div>
        <div className="header-right">
          <span className="user-info">Usuario: {userData?.username || 'admin'}</span>
          <button onClick={onLogout} className="logout-btn">🚪 Cerrar sesión</button>
        </div>
      </header>

      <div className="admin-container">
        <aside className="admin-sidebar">
          <nav className="sidebar-nav">
            <div className={`nav-item ${activeMenu === 'asistencias' ? 'active' : ''}`}
              onClick={() => setActiveMenu('asistencias')}>
              ✅ Asistencias del Día
            </div>
            <div className={`nav-item ${activeMenu === 'laboratorios' ? 'active' : ''}`}
              onClick={() => setActiveMenu('laboratorios')}>
              🖥️ Laboratorios
            </div>
            <div className={`nav-item ${activeMenu === 'docentes' ? 'active' : ''}`}
              onClick={() => setActiveMenu('docentes')}>
              👨‍🏫 Docentes
            </div>
            <div className={`nav-item ${activeMenu === 'materias' ? 'active' : ''}`}
              onClick={() => setActiveMenu('materias')}>
              📚 Materias
            </div>
            <div className={`nav-item ${activeMenu === 'clases' ? 'active' : ''}`}
              onClick={() => setActiveMenu('clases')}>
              📅 Clases
            </div>
            <div className={`nav-item ${activeMenu === 'reportes' ? 'active' : ''}`}
              onClick={() => setActiveMenu('reportes')}>
              📊 Reportes
            </div>
            <div className={`nav-item ${activeMenu === 'usuarios' ? 'active' : ''}`}
              onClick={() => setActiveMenu('usuarios')}>
              👥 Gestión de Usuarios
            </div>
          </nav>
        </aside>

        <main className="admin-main">
          <div className="metrics-grid">
            {metricsData.map((metric, index) => (
              <div key={index} className="metric-card">
                <div className="metric-icon">{metric.icon}</div>
                <div className="metric-content">
                  <h3>{metric.title}</h3>
                  <div className="metric-value">{metric.value}</div>
                </div>
              </div>
            ))}
          </div>

          <div className="content-area">
            {renderContent()}
          </div>
        </main>
      </div>

      {/* Modal de Registro */}
      {mostrarRegistro && renderRegistro()}
    </div>
  );
};

export default DashboardAdmin;