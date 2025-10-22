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
  const [filtroRol, setFiltroRol] = useState('todos');
  const [filtroGrupo, setFiltroGrupo] = useState('todos');
  const [orden, setOrden] = useState('a-z');

  const [grupos, setGrupos] = useState([]);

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
          response = await axios.get(`${API_BASE}/usuarios/detalle`);
          setUsuarios(response.data);
          break;
        case 'asistencias':
          response = await axios.get(`${API_BASE}/asistencias/hoy-admin`);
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
          <p>Las asistencias aparecerán cuando los alumnos y docentes escaneen sus QR en los laboratorios</p>
        </div>
      ) : (
        <div className="table-container">
          <table className="data-table">
            <thead>
              <tr>
                <th>Foto</th>
                <th>Nombre</th>
                <th>Identificador</th>
                <th>Email</th>
                <th>Grupo/Tipo</th>
                <th>Materia</th>
                <th>Laboratorio</th>
                <th>Hora de Ingreso</th>
                <th>Tipo</th>
              </tr>
            </thead>
            <tbody>
              {asistenciasHoy.map(asistencia => (
                <tr key={asistencia.id_asistencia}>
                  <td>
                    <img 
                      src={asistencia.foto_perfil || '/default-avatar.png'} 
                      alt="Foto" 
                      className="foto-tabla"
                    />
                  </td>
                  <td>{asistencia.nombre_persona}</td>
                  <td>{asistencia.identificador}</td>
                  <td>{asistencia.email}</td>
                  <td>
                    <span className={`badge ${asistencia.tipo === 'docente' ? 'docente' : 'alumno'}`}>
                      {asistencia.grupo}
                    </span>
                  </td>
                  <td>{asistencia.materia}</td>
                  <td>{asistencia.laboratorio}</td>
                  <td>{new Date(asistencia.hora_ingreso).toLocaleTimeString('es-MX')}</td>
                  <td>
                    <span className={`badge ${asistencia.tipo === 'docente' ? 'docente' : 'alumno'}`}>
                      {asistencia.tipo}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );

  const renderUsuarios = () => (
    <div className="usuarios-section">
      <div className="section-header">
        <h2>Gestión de Usuarios ({usuariosFiltrados.length})</h2>
        <div className="header-actions">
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
                  <td>
                    <div className="user-info-cell">
                      <img 
                        src={user.foto_perfil || '/default-avatar.png'} 
                        alt="Foto" 
                        className="foto-tabla"
                      />
                      {user.nombre}
                    </div>
                  </td>
                  <td>{user.email}</td>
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
                <th>Email</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              {docentes.map(docente => (
                <tr key={docente.id_docente}>
                  <td>{docente.nombre}</td>
                  <td>{docente.no_empleado}</td>
                  <td>{docente.email}</td>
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
    </div>
  );
};

export default DashboardAdmin;