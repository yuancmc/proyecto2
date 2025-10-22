import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../App.css';

const API_BASE = '/api';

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
  const [loading, setLoading] = useState(false);
  const [mostrarEditarPerfil, setMostrarEditarPerfil] = useState(false);
  const [cambiarPassword, setCambiarPassword] = useState(false);
  const [mensajeAsistencia, setMensajeAsistencia] = useState('');

  // Estados para editar perfil
  const [fotoPerfil, setFotoPerfil] = useState(userData?.foto_perfil || '');
  const [passwordActual, setPasswordActual] = useState('');
  const [nuevaPassword, setNuevaPassword] = useState('');
  const [confirmarPassword, setConfirmarPassword] = useState('');
  const [mensaje, setMensaje] = useState('');

  useEffect(() => {
    if (userData?.info?.id_alumno) {
      cargarHorarios();
    }
  }, [userData]);

  const cargarHorarios = async () => {
    setLoading(true);
    try {
      const response = await axios.get(`${API_BASE}/alumno/horarios/${userData.info.id_alumno}`);
      console.log('Horarios cargados:', response.data);
      setHorarios(response.data);
    } catch (error) {
      console.error('Error cargando horarios:', error);
      setHorarios([]);
    } finally {
      setLoading(false);
    }
  };

  // Función para registrar asistencia - MEJORADA
  const registrarAsistencia = async () => {
    try {
      const hoy = new Date().toISOString().split('T')[0];
      const ahora = new Date();
      
      console.log('Buscando clases para hoy:', hoy);
      console.log('Horarios disponibles:', horarios);

      // Buscar clases de hoy
      const clasesHoy = horarios.filter(clase => {
        if (!clase.fecha) return false;
        
        // Asegurarnos de que la fecha esté en formato correcto
        const fechaClase = new Date(clase.fecha).toISOString().split('T')[0];
        console.log('Comparando fecha:', fechaClase, 'con hoy:', hoy);
        
        return fechaClase === hoy;
      });

      console.log('Clases encontradas para hoy:', clasesHoy);

      if (clasesHoy.length === 0) {
        setMensajeAsistencia('❌ No tienes clases programadas para hoy');
        setTimeout(() => setMensajeAsistencia(''), 5000);
        return;
      }

      // Para PRUEBAS: Usar la primera clase de hoy sin verificar horario
      const claseParaRegistro = clasesHoy[0];
      
      console.log('Usando clase para registro:', claseParaRegistro);

      const asistenciaData = {
        id_clase: claseParaRegistro.id_clase,
        id_alumno: userData.info.id_alumno,
        hora_ingreso: ahora.toISOString()
      };

      console.log('Datos de asistencia a enviar:', asistenciaData);

      const response = await axios.post(`${API_BASE}/asistencias/registrar`, asistenciaData);

      if (response.data.success) {
        setMensajeAsistencia(`✅ Asistencia registrada exitosamente para ${claseParaRegistro.materia}`);
        setTimeout(() => setMensajeAsistencia(''), 5000);
      } else {
        setMensajeAsistencia(`❌ ${response.data.message}`);
        setTimeout(() => setMensajeAsistencia(''), 5000);
      }
    } catch (error) {
      console.error('Error completo registrando asistencia:', error);
      if (error.response?.data?.message) {
        setMensajeAsistencia(`❌ ${error.response.data.message}`);
      } else if (error.response?.data?.error) {
        setMensajeAsistencia(`❌ ${error.response.data.error}`);
      } else {
        setMensajeAsistencia('❌ Error de conexión al registrar asistencia');
      }
      setTimeout(() => setMensajeAsistencia(''), 5000);
    }
  };

  // Obtener clases de hoy para mostrar información
  const clasesHoy = horarios.filter(clase => {
    if (!clase.fecha) return false;
    const hoy = new Date().toISOString().split('T')[0];
    const fechaClase = new Date(clase.fecha).toISOString().split('T')[0];
    return fechaClase === hoy;
  });

  console.log('Clases hoy para mostrar:', clasesHoy);

  const calcularMetricas = () => {
    const clasesEstaSemana = horarios.filter(h => esEstaSemana(h.fecha)).length;
    const materiasUnicas = [...new Set(horarios.map(h => h.materia))].length;
    
    return [
      { title: 'Clases Esta Semana', value: clasesEstaSemana.toString(), icon: '📚' },
      { title: 'Asistencias Totales', value: '0', icon: '✅' },
      { title: 'Porcentaje Asist.', value: '0%', icon: '📊' },
      { title: 'Materias Inscritas', value: materiasUnicas.toString(), icon: '🎓' }
    ];
  };

  const metricsData = calcularMetricas();

  const generarQR = () => {
    const matricula = userData?.info?.matricula || '';
    return "https://api.qrserver.com/v1/create-qr-code/?size=200x200&data=" + 
           encodeURIComponent(matricula);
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
            
            {/* Información de clases de hoy */}
            {clasesHoy.length > 0 ? (
              <div className="clases-hoy-info">
                <h4>📅 Clases de Hoy:</h4>
                {clasesHoy.map((clase, index) => (
                  <div key={index} className="clase-info">
                    <strong>{clase.materia}</strong>
                    <p>🕒 {clase.hora_inicio} - {clase.hora_fin}</p>
                    <p>🏢 {clase.laboratorio}</p>
                    <p>👨‍🏫 {clase.docente}</p>
                    <p>📅 {new Date(clase.fecha).toLocaleDateString('es-ES')}</p>
                  </div>
                ))}
              </div>
            ) : (
              <div className="no-clases-info">
                <p>📭 No tienes clases programadas para hoy</p>
              </div>
            )}
            
            {/* Botón de simulación de asistencia */}
            <div className="simulacion-asistencia">
              <button 
                className="btn-asistencia"
                onClick={registrarAsistencia}
                disabled={clasesHoy.length === 0}
              >
                {clasesHoy.length === 0 ? '📱 No hay clases hoy' : '📱 Registrar Asistencia (Simulación QR)'}
              </button>
              
              {mensajeAsistencia && (
                <div className={`mensaje ${mensajeAsistencia.includes('✅') ? 'mensaje-exito' : 'mensaje-error'}`}>
                  {mensajeAsistencia}
                </div>
              )}
              
              {clasesHoy.length > 0 && (
                <div className="info-adicional">
                  <p><small>💡 Para pruebas, puedes registrar asistencia en cualquier clase de hoy</small></p>
                  <p><small>🕒 Hora actual: {new Date().toLocaleTimeString('es-MX')}</small></p>
                </div>
              )}
            </div>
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
              <h3>{userData?.name || 'Nombre del Alumno'}</h3>
              <p className="matricula">Matrícula: {userData?.info?.matricula || 'No disponible'}</p>
              <p className="email">Email: {userData?.email || 'No disponible'}</p>
              <p className="carrera">Ingeniería en Sistemas Computacionales</p>
              <p className="grupo">Grupo: {userData?.info?.grupo || 'No asignado'}</p>
            </div>
          </div>
          
          <div className="perfil-details">
            <div className="detail-group">
              <h4>Información Académica</h4>
              <p><strong>Usuario:</strong> {userData?.email || 'No disponible'}</p>
              <p><strong>Materias Inscritas:</strong> {[...new Set(horarios.map(h => h.materia))].length}</p>
              <p><strong>Clases Esta Semana:</strong> {horarios.filter(h => esEstaSemana(h.fecha)).length}</p>
            </div>
          </div>
        </div>
      </div>
    );
  };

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
          <span className="user-info">usuario: {userData?.email || 'alumno'}</span>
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