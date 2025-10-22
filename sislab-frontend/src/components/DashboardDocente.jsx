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
  const [docenteInfo, setDocenteInfo] = useState(null);
  const [mostrarEditarPerfil, setMostrarEditarPerfil] = useState(false);
  const [cambiarPassword, setCambiarPassword] = useState(false);
  const [asistenciasRegistradas, setAsistenciasRegistradas] = useState([]);
  const [mensajeAsistencia, setMensajeAsistencia] = useState('');

  // Estados para editar perfil
  const [fotoPerfil, setFotoPerfil] = useState(userData?.foto_perfil || '');
  const [passwordActual, setPasswordActual] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (userData?.info?.id_docente) {
      cargarDatosDocente();
      cargarDatosSegunMenu();
    }
  }, [activeMenu, userData]);

  const cargarDatosDocente = async () => {
    try {
      const response = await axios.get(`${API_BASE}/docente/info/${userData.info.id_docente}`);
      console.log('Datos del docente:', response.data);
      setDocenteInfo(response.data);
    } catch (error) {
      console.error('Error cargando datos del docente:', error);
      setDocenteInfo({
        nombre: userData?.name || 'Docente',
        no_empleado: userData?.info?.no_empleado || 'No disponible'
      });
    }
  };

  const cargarDatosSegunMenu = async () => {
    setLoading(true);
    try {
      if (userData?.info?.id_docente) {
        const response = await axios.get(`${API_BASE}/docente/horarios/${userData.info.id_docente}`);
        setHorarios(response.data);
        
        const hoy = new Date().toISOString().split('T')[0];
        const clasesDeHoy = response.data.filter(clase => clase.fecha === hoy);
        setClasesHoy(clasesDeHoy);

        // Cargar asistencias de las clases de hoy
        if (clasesDeHoy.length > 0) {
          const asistenciasResponse = await axios.get(`${API_BASE}/asistencias/clase/${clasesDeHoy[0].id_clase}`);
          setAsistenciasRegistradas(asistenciasResponse.data);
        }
      }

      const asistenciasResponse = await axios.get(`${API_BASE}/asistencias/hoy`);
      setAsistenciasHoy(asistenciasResponse.data);
      
    } catch (error) {
      console.error('Error cargando datos:', error);
    } finally {
      setLoading(false);
    }
  };

  // Función para registrar asistencia del docente
// En la función registrarAsistenciaDocente del DashboardDocente, reemplaza con:

const registrarAsistenciaDocente = async () => {
  try {
    const hoy = new Date().toISOString().split('T')[0];
    
    // Buscar cualquier clase de hoy (sin verificar hora exacta para pruebas)
    const claseHoy = clasesHoy[0]; // Usar la primera clase de hoy

    if (!claseHoy) {
      setMensajeAsistencia('❌ No tienes clases programadas para hoy');
      setTimeout(() => setMensajeAsistencia(''), 3000);
      return;
    }

    const asistenciaData = {
      id_clase: claseHoy.id_clase,
      id_docente: userData.info.id_docente,
      hora_ingreso: new Date().toISOString()
    };

    console.log('Registrando asistencia docente:', asistenciaData);

    const response = await axios.post(`${API_BASE}/asistencias/registrar-docente`, asistenciaData);

    if (response.data.success) {
      setMensajeAsistencia(`✅ Asistencia de docente registrada para ${claseHoy.materia}`);
      setTimeout(() => setMensajeAsistencia(''), 3000);
    } else {
      setMensajeAsistencia(`❌ ${response.data.message}`);
      setTimeout(() => setMensajeAsistencia(''), 3000);
    }
  } catch (error) {
    console.error('Error registrando asistencia docente:', error);
    if (error.response?.data?.message) {
      setMensajeAsistencia(`❌ ${error.response.data.message}`);
    } else {
      setMensajeAsistencia('❌ Error al registrar asistencia');
    }
    setTimeout(() => setMensajeAsistencia(''), 3000);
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

  // Generar QR para el docente
  const generarQR = () => {
    const noEmpleado = docenteInfo?.no_empleado || userData?.info?.no_empleado || 'docente';
    return "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" + 
           encodeURIComponent(`${noEmpleado}`);
  };

  const handleFotoChange = (e) => {
    const file = e.target.files[0];
    if (file) {
      const reader = new FileReader();
      reader.onload = (e) => {
        setFotoPerfil(e.target.result);
      };
      reader.readAsDataURL(file);
    }
  };

  const guardarPerfil = async () => {
    try {
      const response = await axios.post(`${API_BASE}/auth/actualizar-perfil`, {
        id_usuario: userData.info.id_usuario,
        foto_perfil: fotoPerfil
      });

      if (response.data.success) {
        setMensaje('✅ Foto de perfil actualizada correctamente');
        setTimeout(() => setMensaje(''), 3000);
      }
    } catch (error) {
      setMensaje('❌ Error al actualizar el perfil');
      console.error('Error actualizando perfil:', error);
    }
  };

  const cambiarContraseña = async () => {
    if (nuevaPassword !== confirmarPassword) {
      setMensaje('❌ Las contraseñas no coinciden');
      return;
    }

    if (nuevaPassword.length < 6) {
      setMensaje('❌ La contraseña debe tener al menos 6 caracteres');
      return;
    }

    try {
      const response = await axios.post(`${API_BASE}/auth/cambiar-password`, {
        id_usuario: userData.info.id_usuario,
        password_actual: passwordActual,
        nueva_password: nuevaPassword
      });

      if (response.data.success) {
        setMensaje('✅ Contraseña cambiada correctamente');
        setCambiarPassword(false);
        setPasswordActual('');
        setNuevaPassword('');
        setConfirmarPassword('');
        setTimeout(() => setMensaje(''), 3000);
      }
    } catch (error) {
      setMensaje('❌ ' + (error.response?.data?.message || 'Error al cambiar contraseña'));
      console.error('Error cambiando contraseña:', error);
    }
  };

  const renderQRDocente = () => (
    <div className="qr-section">
      <h2>Mi QR de Identificación</h2>
      <div className="docente-info-card">
        <div className="docente-header">
          <h3>{docenteInfo?.nombre || userData?.name || 'Nombre del Docente'}</h3>
          <p className="no-empleado">No. Empleado: {docenteInfo?.no_empleado || userData?.info?.no_empleado || 'No disponible'}</p>
          <p className="departamento">Departamento: Sistemas Computacionales</p>
        </div>
        
        <div className="qr-content">
          <div className="qr-container">
            <h4>Mi Código QR de Identificación</h4>
            <div className="qr-code">
              <img src={generarQR()} alt={`Código QR para ${docenteInfo?.no_empleado || 'docente'}`} />
            </div>
            <p className="qr-instructions">
              Este QR identifica tu cuenta de docente. Puede ser usado para acceso a laboratorios y verificación de identidad.
            </p>
            
            {/* Botón de simulación de asistencia para docente */}
            <div className="simulacion-asistencia">
              <button 
                className="btn-asistencia"
                onClick={registrarAsistenciaDocente}
              >
                📱 Registrar Mi Asistencia (Simulación QR)
              </button>
              {mensajeAsistencia && (
                <div className={`mensaje ${mensajeAsistencia.includes('✅') ? 'mensaje-exito' : 'mensaje-error'}`}>
                  {mensajeAsistencia}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );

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
      <div className="section-header">
        <h2>Asistencias de Hoy</h2>
        <button className="btn-refresh" onClick={cargarDatosSegunMenu} disabled={loading}>
          {loading ? '🔄 Cargando...' : '🔄 Actualizar'}
        </button>
      </div>

      {clasesHoy.length === 0 ? (
        <div className="no-data">No tienes clases programadas para hoy</div>
      ) : (
        <>
          <div className="info-card">
            <h3>Clase Actual: {clasesHoy[0]?.materia}</h3>
            <p><strong>Grupo:</strong> {clasesHoy[0]?.grupo}</p>
            <p><strong>Laboratorio:</strong> {clasesHoy[0]?.laboratorio}</p>
            <p><strong>Horario:</strong> {clasesHoy[0]?.hora_inicio} - {clasesHoy[0]?.hora_fin}</p>
          </div>

          <div className="asistencias-list">
            <h3>Alumnos Registrados ({asistenciasRegistradas.length})</h3>
            {asistenciasRegistradas.length === 0 ? (
              <div className="no-data">No hay asistencias registradas aún</div>
            ) : (
              <div className="table-container">
                <table className="data-table">
                  <thead>
                    <tr>
                      <th>Foto</th>
                      <th>Nombre</th>
                      <th>Matrícula</th>
                      <th>Email</th>
                      <th>Grupo</th>
                      <th>Hora de Ingreso</th>
                    </tr>
                  </thead>
                  <tbody>
                    {asistenciasRegistradas.map(asistencia => (
                      <tr key={asistencia.id_asistencia}>
                        <td>
                          <img 
                            src={asistencia.foto_perfil || '/default-avatar.png'} 
                            alt="Foto" 
                            className="foto-tabla"
                          />
                        </td>
                        <td>{asistencia.nombre_alumno}</td>
                        <td>{asistencia.matricula}</td>
                        <td>{asistencia.email}</td>
                        <td>{asistencia.grupo}</td>
                        <td>{new Date(asistencia.hora_ingreso).toLocaleTimeString('es-MX')}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </>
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

  const renderEditarPerfil = () => (
    <div className="editar-perfil-section">
      <div className="section-header">
        <h2>Editar Perfil</h2>
        <button 
          className="btn-volver"
          onClick={() => setMostrarEditarPerfil(false)}
        >
          ← Volver al Perfil
        </button>
      </div>

      {mensaje && (
        <div className={`mensaje ${mensaje.includes('✅') ? 'mensaje-exito' : 'mensaje-error'}`}>
          {mensaje}
        </div>
      )}

      <div className="perfil-form">
        <div className="foto-perfil-section">
          <h3>Foto de Perfil</h3>
          <div className="foto-container">
            <div className="foto-preview">
              <img 
                src={fotoPerfil || '/default-avatar.png'} 
                alt="Foto de perfil" 
                className="foto-perfil"
              />
            </div>
            <div className="foto-actions">
              <input
                type="file"
                id="foto-input"
                accept="image/*"
                onChange={handleFotoChange}
                className="file-input"
              />
              <label htmlFor="foto-input" className="btn-subir-foto">
                📷 Cambiar Foto
              </label>
              <button 
                onClick={guardarPerfil}
                className="btn-guardar"
                disabled={!fotoPerfil}
              >
                💾 Guardar Foto
              </button>
            </div>
          </div>
        </div>

        <div className="password-section">
          <h3>Seguridad</h3>
          {!cambiarPassword ? (
            <button 
              className="btn-cambiar-password"
              onClick={() => setCambiarPassword(true)}
            >
              🔒 Cambiar Contraseña
            </button>
          ) : (
            <div className="cambiar-password-form">
              <div className="form-group">
                <label>Contraseña Actual</label>
                <input
                  type="password"
                  value={passwordActual}
                  onChange={(e) => setPasswordActual(e.target.value)}
                  placeholder="Ingresa tu contraseña actual"
                />
              </div>
              <div className="form-group">
                <label>Nueva Contraseña</label>
                <input
                  type="password"
                  value={nuevaPassword}
                  onChange={(e) => setNuevaPassword(e.target.value)}
                  placeholder="Mínimo 6 caracteres"
                />
              </div>
              <div className="form-group">
                <label>Confirmar Nueva Contraseña</label>
                <input
                  type="password"
                  value={confirmarPassword}
                  onChange={(e) => setConfirmarPassword(e.target.value)}
                  placeholder="Repite la nueva contraseña"
                />
              </div>
              <div className="password-actions">
                <button 
                  onClick={cambiarContraseña}
                  className="btn-confirmar"
                  disabled={!passwordActual || !nuevaPassword || !confirmarPassword}
                >
                  ✅ Confirmar Cambio
                </button>
                <button 
                  onClick={() => {
                    setCambiarPassword(false);
                    setPasswordActual('');
                    setNuevaPassword('');
                    setConfirmarPassword('');
                  }}
                  className="btn-cancelar"
                >
                  ❌ Cancelar
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );

  const renderPerfil = () => {
    if (mostrarEditarPerfil) {
      return renderEditarPerfil();
    }

    return (
      <div className="perfil-section">
        <div className="section-header">
          <h2>Mi Perfil</h2>
          <button 
            className="btn-editar-perfil"
            onClick={() => setMostrarEditarPerfil(true)}
          >
            ✏️ Editar Perfil
          </button>
        </div>

        <div className="perfil-card">
          <div className="perfil-header">
            <div className="perfil-avatar">
              <img 
                src={userData?.foto_perfil || '/default-avatar.png'} 
                alt="Foto de perfil" 
                className="foto-perfil-grande"
              />
            </div>
            <div className="perfil-info">
              <h3>{docenteInfo?.nombre || userData?.name || 'Nombre del Docente'}</h3>
              <p className="matricula">No. Empleado: {docenteInfo?.no_empleado || userData?.info?.no_empleado || 'No disponible'}</p>
              <p className="email">Email: {userData?.email || 'No disponible'}</p>
              <p className="carrera">Docente - Universidad Autónoma de Chiapas</p>
              <p className="grupo">Departamento: Sistemas Computacionales</p>
            </div>
          </div>
          
          <div className="perfil-details">
            <div className="detail-group">
              <h4>Información Profesional</h4>
              <p><strong>Usuario:</strong> {userData?.email || 'No disponible'}</p>
              <p><strong>Materias Impartidas:</strong> {[...new Set(horarios.map(h => h.materia))].length}</p>
              <p><strong>Clases Esta Semana:</strong> {horarios.filter(h => {
                const hoy = new Date();
                const fechaClase = new Date(h.fecha);
                const inicioSemana = new Date(hoy);
                inicioSemana.setDate(hoy.getDate() - hoy.getDay());
                inicioSemana.setHours(0, 0, 0, 0);
                const finSemana = new Date(inicioSemana);
                finSemana.setDate(inicioSemana.getDate() + 6);
                finSemana.setHours(23, 59, 59, 999);
                return fechaClase >= inicioSemana && fechaClase <= finSemana;
              }).length}</p>
              <p><strong>Grupos Asignados:</strong> {[...new Set(horarios.map(h => h.grupo))].join(', ') || 'Ninguno'}</p>
            </div>
            
            <div className="detail-group">
              <h4>Información de Contacto</h4>
              <p><strong>No. Empleado:</strong> {docenteInfo?.no_empleado || userData?.info?.no_empleado || 'No disponible'}</p>
              <p><strong>Email Institucional:</strong> {userData?.email || 'No disponible'}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

  const renderContent = () => {
    switch(activeMenu) {
      case 'qr':
        return renderQRDocente();
      case 'horarios':
        return renderHorarios();
      case 'asistencias':
        return renderAsistencias();
      case 'reportes':
        return renderReportes();
      case 'perfil':
        return renderPerfil();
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
              className={`nav-item ${activeMenu === 'qr' ? 'active' : ''}`}
              onClick={() => setActiveMenu('qr')}
            >
              📱 Mi QR
            </div>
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
            <div 
              className={`nav-item ${activeMenu === 'perfil' ? 'active' : ''}`}
              onClick={() => setActiveMenu('perfil')}
            >
              👤 Mi Perfil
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