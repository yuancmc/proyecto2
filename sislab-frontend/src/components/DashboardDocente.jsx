import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../App.css';

const API_BASE = '/api';

const DashboardDocente = ({ userData, onLogout }) => {
  const [activeMenu, setActiveMenu] = useState('horarios');
  const [horarios, setHorarios] = useState([]);
  const [clasesHoy, setClasesHoy] = useState([]);
  const [asistenciasHoy, setAsistenciasHoy] = useState({ count: 0 });
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (userData?.info?.id_docente) {
      cargarDatosSegunMenu();
    }
  }, [activeMenu, userData]);

  const cargarDatosSegunMenu = async () => {
    setLoading(true);
    try {
      if (userData?.info?.id_docente) {
        const response = await axios.get(`${API_BASE}/docente/horarios/${userData.info.id_docente}`);
        setHorarios(response.data);
        
        // Filtrar clases de hoy
        const hoy = new Date().toISOString().split('T')[0];
        const clasesDeHoy = response.data.filter(clase => clase.fecha === hoy);
        setClasesHoy(clasesDeHoy);
      }

      // Cargar asistencias de hoy para las métricas
      const asistenciasResponse = await axios.get(`${API_BASE}/asistencias/hoy`);
      setAsistenciasHoy(asistenciasResponse.data);
      
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  const metricsData = [
    { 
      title: 'Clases Hoy', 
      value: clasesHoy.length.toString(), 
      icon: '📚' 
    },
    { 
      title: 'Total Clases', 
      value: horarios.length.toString(), 
      icon: '📅' 
    },
    { 
      title: 'Asistencias Hoy', 
      value: asistenciasHoy.count.toString(), 
      icon: '✅' 
    },
    { 
      title: 'Materias', 
      value: [...new Set(horarios.map(h => h.materia))].length.toString(), 
      icon: '🎓' 
    }
  ];

  const renderHorarios = () => (
    <div className="horarios-docente-section">
      <div className="section-header">
        <h2>Mis Horarios</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>

      {loading ? (
        <div className="loading">Cargando horarios...</div>
      ) : horarios.length === 0 ? (
        <div className="no-data">No tienes horarios asignados</div>
      ) : (
        <div className="clases-grid">
          {horarios.map(clase => (
            <div key={clase.id_clase} className="clase-card-docente">
              <div className="clase-header">
                <h3>{clase.materia}</h3>
                <span className="clase-fecha">{new Date(clase.fecha).toLocaleDateString('es-ES')}</span>
              </div>
              <div className="clase-info">
                <p><strong>Horario:</strong> {clase.hora_inicio} - {clase.hora_fin}</p>
                <p><strong>Laboratorio:</strong> {clase.laboratorio}</p>
                <p><strong>Grupo:</strong> {clase.grupo}</p>
              </div>
              <div className="clase-actions">
                <button className="btn-ver-detalles">Ver Detalles</button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderAsistencias = () => (
    <div className="asistencias-section">
      <h2>Clases de Hoy</h2>
      <div className="info-card">
        <p>Las asistencias se registran automáticamente cuando los alumnos escanean su QR al ingresar al laboratorio.</p>
      </div>

      {loading ? (
        <div className="loading">Cargando clases...</div>
      ) : clasesHoy.length === 0 ? (
        <div className="no-data">No tienes clases programadas para hoy</div>
      ) : (
        <div className="clases-hoy-grid">
          {clasesHoy.map(clase => (
            <div key={clase.id_clase} className="clase-hoy-card">
              <h3>{clase.materia}</h3>
              <div className="clase-details">
                <p><strong>Horario:</strong> {clase.hora_inicio} - {clase.hora_fin}</p>
                <p><strong>Laboratorio:</strong> {clase.laboratorio}</p>
                <p><strong>Grupo:</strong> {clase.grupo}</p>
              </div>
              <div className="asistencia-status">
                <span className="status-badge">Asistencia Automática</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );

  const renderReportes = () => (
    <div className="reportes-docente-section">
      <h2>Reportes de Mis Clases</h2>
      
      <div className="reportes-grid">
        <div className="reporte-card">
          <h3>📊 Reporte de Asistencias</h3>
          <p>Genera reportes de asistencias de tus clases</p>
          <div className="reporte-options">
            <select className="periodo-select">
              <option>Esta semana</option>
              <option>Este mes</option>
              <option>Este semestre</option>
            </select>
            <button className="btn-generar-reporte">Generar Reporte</button>
          </div>
        </div>

        <div className="reporte-card">
          <h3>📈 Estadísticas</h3>
          <div className="estadisticas-list">
            <div className="estadistica-item">
              <span>Total de clases:</span>
              <span className="estadistica-valor">{horarios.length}</span>
            </div>
            <div className="estadistica-item">
              <span>Materias impartidas:</span>
              <span className="estadistica-valor">{[...new Set(horarios.map(h => h.materia))].length}</span>
            </div>
            <div className="estadistica-item">
              <span>Grupos asignados:</span>
              <span className="estadistica-valor">{[...new Set(horarios.map(h => h.grupo))].length}</span>
            </div>
          </div>
        </div>

        <div className="reporte-card">
          <h3>📋 Exportar Datos</h3>
          <p>Exporta información de tus clases</p>
          <div className="export-options">
            <button className="btn-export">📄 Lista de Clases</button>
            <button className="btn-export">📅 Horarios</button>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch(activeMenu) {
      case 'horarios':
        return renderHorarios();
      case 'asistencias':
        return renderAsistencias();
      case 'reportes':
        return renderReportes();
      default:
        return renderHorarios();
    }
  };

  return (
    <div className="dashboard-docente">
      <header className="docente-header">
        <div className="header-left">
          <div className="logo">
            <span>UNACH</span>
          </div>
          <h1>Docente SISLAB</h1>
        </div>
        <div className="header-right">
          <span className="user-info">usuario: {userData?.username || 'docente'}</span>
          <button onClick={onLogout} className="logout-btn">Cerrar sesión</button>
        </div>
      </header>

      <div className="docente-container">
        <aside className="docente-sidebar">
          <nav className="sidebar-nav">
            <div 
              className={`nav-item ${activeMenu === 'horarios' ? 'active' : ''}`}
              onClick={() => setActiveMenu('horarios')}
            >
              🕒 Mis horarios
            </div>
            <div 
              className={`nav-item ${activeMenu === 'asistencias' ? 'active' : ''}`}
              onClick={() => setActiveMenu('asistencias')}
            >
              ✅ Asistencias automáticas
            </div>
            <div 
              className={`nav-item ${activeMenu === 'reportes' ? 'active' : ''}`}
              onClick={() => setActiveMenu('reportes')}
            >
              📊 Reportes
            </div>
          </nav>
        </aside>

        <main className="docente-main">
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

export default DashboardDocente;