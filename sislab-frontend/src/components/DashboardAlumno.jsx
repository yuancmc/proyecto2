import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../App.css';

const API_BASE = '/api';

// Mover la función fuera del componente para que esté disponible desde el inicio
const esEstaSemana = (fecha) => {
  if (!fecha) return false;
  
  const hoy = new Date();
  const fechaClase = new Date(fecha);
  const inicioSemana = new Date(hoy);
  inicioSemana.setDate(hoy.getDate() - hoy.getDay());
  inicioSemana.setHours(0, 0, 0, 0);
  
  const finSemana = new Date(inicioSemana);
  finSemana.setDate(inicioSemana.getDate() + 6);
  finSemana.setHours(23, 59, 59, 999);
  
  return fechaClase >= inicioSemana && fechaClase <= finSemana;
};

const DashboardAlumno = ({ userData, onLogout }) => {
  const [activeMenu, setActiveMenu] = useState('qr');
  const [horarios, setHorarios] = useState([]);
  const [asistencias, setAsistencias] = useState([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (activeMenu === 'horarios' && userData?.info?.id_alumno) {
      cargarHorarios();
    }
  }, [activeMenu, userData]);

  const cargarHorarios = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/alumno/horarios/${userData.info.id_alumno}`);
      setHorarios(response.data);
    } catch (error) {
      console.error('Error cargando horarios:', error);
      setHorarios([]);
    } finally {
      setLoading(false);
    }
  };

  // Calcular métricas de forma segura
  const calcularMetricas = () => {
    const clasesEstaSemana = horarios.filter(h => esEstaSemana(h.fecha)).length;
    const materiasUnicas = [...new Set(horarios.map(h => h.materia))].length;
    
    return [
      { title: 'Clases Esta Semana', value: clasesEstaSemana.toString(), icon: '📚' },
      { title: 'Asistencias Totales', value: asistencias.filter(a => a.estado === 'Presente').length.toString(), icon: '✅' },
      { title: 'Porcentaje Asist.', value: '92%', icon: '📊' },
      { title: 'Materias Inscritas', value: materiasUnicas.toString(), icon: '🎓' }
    ];
  };

  const metricsData = calcularMetricas();

  const generarQR = () => {
    const matricula = userData?.info?.matricula || '';
    return "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" + 
           encodeURIComponent(matricula);
  };

  const renderQR = () => (
    <div className="qr-section">
      <h2>Mi QR de Asistencia</h2>
      <div className="alumno-info-card">
        <div className="alumno-header">
          <h3>{userData?.name || 'Nombre del Alumno'}</h3>
          <p className="matricula">Matrícula: {userData?.info?.matricula || 'No disponible'}</p>
          <p className="grupo">Grupo: {userData?.info?.grupo || 'No asignado'}</p>
        </div>
        
        <div className="qr-content">
          <div className="qr-container">
            <h4>Mi Código QR</h4>
            <div className="qr-code">
              <img src={generarQR()} alt={`Código QR para ${userData?.info?.matricula}`} />
            </div>
            <p className="qr-instructions">
              Muestra este QR al ingresar al laboratorio para registrar tu asistencia
            </p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderHorarios = () => (
    <div className="horarios-section">
      <div className="section-header">
        <h2>Mis Horarios</h2>
        <button className="btn-refresh" onClick={cargarHorarios} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>

      {loading ? (
        <div className="loading">Cargando horarios...</div>
      ) : horarios.length === 0 ? (
        <div className="no-data">No tienes horarios asignados</div>
      ) : (
        <div className="horarios-grid">
          {['Lunes', 'Martes', 'Miércoles', 'Jueves', 'Viernes', 'Sábado'].map(dia => {
            const clasesDelDia = horarios.filter(clase => {
              if (!clase.fecha) return false;
              try {
                const fecha = new Date(clase.fecha);
                const nombreDia = fecha.toLocaleDateString('es-ES', { weekday: 'long' });
                return nombreDia.toLowerCase() === dia.toLowerCase();
              } catch (error) {
                return false;
              }
            });

            return (
              <div key={dia} className="horario-card">
                <h3>{dia}</h3>
                {clasesDelDia.length === 0 ? (
                  <p className="no-clases">No hay clases este día</p>
                ) : (
                  clasesDelDia.map((clase, index) => (
                    <div key={index} className="clase-item">
                      <strong>{clase.materia || 'Materia no especificada'}</strong>
                      <span>🕒 {clase.hora_inicio || '--:--'} - {clase.hora_fin || '--:--'}</span>
                      <span>🏢 {clase.laboratorio || 'Laboratorio no especificado'}</span>
                      <span>👨‍🏫 {clase.docente || 'Docente no especificado'}</span>
                    </div>
                  ))
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );

  const renderPerfil = () => (
    <div className="perfil-section">
      <h2>Mi Perfil</h2>
      <div className="perfil-card">
        <div className="perfil-header">
          <div className="perfil-avatar">
            {userData?.name?.split(' ').map(n => n[0]).join('').toUpperCase() || 'US'}
          </div>
          <div className="perfil-info">
            <h3>{userData?.name || 'Nombre del Alumno'}</h3>
            <p className="matricula">Matrícula: {userData?.info?.matricula || 'No disponible'}</p>
            <p className="carrera">Ingeniería en Sistemas Computacionales</p>
            <p className="grupo">Grupo: {userData?.info?.grupo || 'No asignado'}</p>
          </div>
        </div>
        
        <div className="perfil-details">
          <div className="detail-group">
            <h4>Información Académica</h4>
            <p><strong>Usuario:</strong> {userData?.username || 'No disponible'}</p>
            <p><strong>Materias Inscritas:</strong> {[...new Set(horarios.map(h => h.materia))].length}</p>
            <p><strong>Clases Esta Semana:</strong> {horarios.filter(h => esEstaSemana(h.fecha)).length}</p>
          </div>
        </div>
      </div>
    </div>
  );

  const renderContent = () => {
    switch(activeMenu) {
      case 'qr':
        return renderQR();
      case 'horarios':
        return renderHorarios();
      case 'perfil':
        return renderPerfil();
      default:
        return renderQR();
    }
  };

  return (
    <div className="dashboard-alumno">
      <header className="alumno-header">
        <div className="header-left">
          <div className="logo">
            <span>UNACH</span>
          </div>
          <h1>Alumno SISLAB</h1>
        </div>
        <div className="header-right">
          <span className="user-info">usuario: {userData?.username || 'alumno'}</span>
          <button onClick={onLogout} className="logout-btn">Cerrar sesión</button>
        </div>
      </header>

      <div className="alumno-container">
        <aside className="alumno-sidebar">
          <nav className="sidebar-nav">
            <div className={`nav-item ${activeMenu === 'qr' ? 'active' : ''}`}
              onClick={() => setActiveMenu('qr')}>
              📱 Mi QR
            </div>
            <div className={`nav-item ${activeMenu === 'horarios' ? 'active' : ''}`}
              onClick={() => setActiveMenu('horarios')}>
              🕒 Mis Horarios
            </div>
            <div className={`nav-item ${activeMenu === 'perfil' ? 'active' : ''}`}
              onClick={() => setActiveMenu('perfil')}>
              👤 Mi Perfil
            </div>
          </nav>
        </aside>

        <main className="alumno-main">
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

export default DashboardAlumno;