import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../App.css';

const API_BASE = '/api';

const DashboardAdmin = ({ userData, onLogout }) => {
  const [activeMenu, setActiveMenu] = useState('laboratorios');
  const [laboratorios, setLaboratorios] = useState([]);
  const [usuarios, setUsuarios] = useState([]);
  const [docentes, setDocentes] = useState([]);
  const [materias, setMaterias] = useState([]);
  const [clases, setClases] = useState([]);
  const [asistenciasHoy, setAsistenciasHoy] = useState({ count: 0 });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    cargarDatosSegunMenu();
  }, [activeMenu]);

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
        default:
          break;
      }

      // Cargar asistencias para las métricas
      const asistenciasResponse = await axios.get(`${API_BASE}/asistencias/hoy`);
      setAsistenciasHoy(asistenciasResponse.data);
      
    } catch (error) {
      console.error('Error cargando datos:', error);
      setError(`Error al cargar ${activeMenu}: ${error.response?.data?.error || error.message}`);
    } finally {
      setLoading(false);
    }
  };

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
      value: asistenciasHoy.count.toString(), 
      icon: '✅' 
    },
    { 
      title: 'Clases', 
      value: clases.length.toString(), 
      icon: '📅' 
    }
  ];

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
                  {lab.capacidad && <span><strong>Capacidad:</strong> {lab.capacidad}</span>}
                  {lab.equipos && <span><strong>Equipos:</strong> {lab.equipos}</span>}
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
                <th>Acciones</th>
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

  const renderUsuarios = () => (
    <div className="usuarios-section">
      <div className="section-header">
        <h2>Usuarios del Sistema ({usuarios.length})</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>
      
      {error && <div className="error-message">⚠️ {error}</div>}
      
      {loading ? (
        <div className="loading">Cargando usuarios...</div>
      ) : usuarios.length === 0 ? (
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
              {usuarios.map(user => (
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
      
      <div className="stats-grid">
        <div className="stat-card">
          <h3>Estadísticas Rápidas</h3>
          <div className="stat-list">
            <div className="stat-item">
              <span>Laboratorios Activos:</span>
              <span className="stat-value">{laboratorios.filter(l => l.estado === 'disponible').length}</span>
            </div>
            <div className="stat-item">
              <span>Total Docentes:</span>
              <span className="stat-value">{docentes.length}</span>
            </div>
            <div className="stat-item">
              <span>Total Materias:</span>
              <span className="stat-value">{materias.length}</span>
            </div>
            <div className="stat-item">
              <span>Clases Hoy:</span>
              <span className="stat-value">{clases.filter(c => c.fecha === new Date().toISOString().split('T')[0]).length}</span>
            </div>
          </div>
        </div>
      </div>
    </div>
  );

  const renderPermisos = () => (
    <div className="permisos-section">
      <h2>Gestión de Permisos</h2>
      <div className="info-card">
        <p>Administra permisos y justificaciones de ausencias</p>
        <div className="permisos-actions">
          <button className="action-btn">👀 Ver Solicitudes Pendientes</button>
          <button className="action-btn">📝 Gestionar Justificaciones</button>
          <button className="action-btn">⚙️ Configurar Permisos</button>
        </div>
      </div>
      
      <div className="solicitudes-pendientes">
        <h3>Solicitudes Recientes</h3>
        <div className="solicitud-card">
          <div className="solicitud-info">
            <strong>Juan Pérez Hernández</strong>
            <span>Alumno - Matrícula: A2024001</span>
            <span>Fecha falta: 2024-01-20</span>
            <span>Motivo: Consulta médica programada</span>
          </div>
          <div className="solicitud-actions">
            <button className="btn-aprobar">Aprobar</button>
            <button className="btn-rechazar">Rechazar</button>
          </div>
        </div>
        
        <div className="solicitud-card">
          <div className="solicitud-info">
            <strong>María García López</strong>
            <span>Alumno - Matrícula: A2024002</span>
            <span>Fecha falta: 2024-01-19</span>
            <span>Motivo: Problemas familiares</span>
          </div>
          <div className="solicitud-actions">
            <button className="btn-aprobar">Aprobar</button>
            <button className="btn-rechazar">Rechazar</button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch(activeMenu) {
      case 'laboratorios':
        return renderLaboratorios();
      case 'docentes':
        return renderDocentes();
      case 'materias':
        return renderMaterias();
      case 'clases':
        return renderClases();
      case 'usuarios':
        return renderUsuarios();
      case 'reportes':
        return renderReportes();
      case 'permisos':
        return renderPermisos();
      default:
        return renderLaboratorios();
    }
  };

  return (
    <div className="dashboard-admin">
      {/* Header */}
      <header className="admin-header">
        <div className="header-left">
          <div className="logo">
            <span>UNACH</span>
          </div>
          <h1>Panel de Administración - SISLAB</h1>
        </div>
        <div className="header-right">
          <div className="user-welcome">
            <span className="user-name">Hola, {userData?.name || 'Administrador'}</span>
            <span className="user-role">Administrador del Sistema</span>
          </div>
          <button onClick={onLogout} className="logout-btn">🚪 Cerrar sesión</button>
        </div>
      </header>

      <div className="admin-container">
        {/* Sidebar */}
        <aside className="admin-sidebar">
          <div className="sidebar-header">
            <h3>Menú Principal</h3>
          </div>
          <nav className="sidebar-nav">
            <div 
              className={`nav-item ${activeMenu === 'laboratorios' ? 'active' : ''}`}
              onClick={() => setActiveMenu('laboratorios')}
            >
              🖥️ Laboratorios
            </div>
            <div 
              className={`nav-item ${activeMenu === 'docentes' ? 'active' : ''}`}
              onClick={() => setActiveMenu('docentes')}
            >
              👨‍🏫 Docentes
            </div>
            <div 
              className={`nav-item ${activeMenu === 'materias' ? 'active' : ''}`}
              onClick={() => setActiveMenu('materias')}
            >
              📚 Materias
            </div>
            <div 
              className={`nav-item ${activeMenu === 'clases' ? 'active' : ''}`}
              onClick={() => setActiveMenu('clases')}
            >
              📅 Clases
            </div>
            <div 
              className={`nav-item ${activeMenu === 'usuarios' ? 'active' : ''}`}
              onClick={() => setActiveMenu('usuarios')}
            >
              👥 Usuarios
            </div>
            <div 
              className={`nav-item ${activeMenu === 'reportes' ? 'active' : ''}`}
              onClick={() => setActiveMenu('reportes')}
            >
              📊 Reportes
            </div>
            <div 
              className={`nav-item ${activeMenu === 'permisos' ? 'active' : ''}`}
              onClick={() => setActiveMenu('permisos')}
            >
              🔐 Permisos
            </div>
          </nav>
        </aside>

        {/* Main Content */}
        <main className="admin-main">
          {/* Metrics Cards */}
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

          {/* Dynamic Content */}
          <div className="content-area">
            {renderContent()}
          </div>
        </main>
      </div>
    </div>
  );
};

export default DashboardAdmin;