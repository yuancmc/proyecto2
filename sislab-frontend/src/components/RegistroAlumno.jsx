import React, { useState, useEffect } from 'react';
import axios from 'axios';
import '../Login.css';

const API_BASE = '/api';

const RegistroAlumno = ({ onRegistroCompleto, onVolverLogin }) => {
  const [paso, setPaso] = useState(1);
  const [grupos, setGrupos] = useState([]);
  const [datosPersonales, setDatosPersonales] = useState({
    nombre: '',
    matricula: '',
    id_grupo: ''
  });
  const [credenciales, setCredenciales] = useState({
    username: '',
    password: '',
    confirmPassword: ''
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  // Cargar grupos disponibles al montar el componente
  useEffect(() => {
    cargarGrupos();
  }, []);

  const cargarGrupos = async () => {
    try {
      const response = await axios.get(`${API_BASE}/grupos`);
      setGrupos(response.data);
    } catch (error) {
      console.error('Error cargando grupos:', error);
      setError('Error al cargar los grupos disponibles');
    }
  };

  const handleDatosPersonales = (e) => {
    const { name, value } = e.target;
    setDatosPersonales(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const handleCredenciales = (e) => {
    const { name, value } = e.target;
    setCredenciales(prev => ({
      ...prev,
      [name]: value
    }));
    setError('');
  };

  const generarUsernameSugerido = () => {
    if (!datosPersonales.nombre || !datosPersonales.matricula) return '';
    const nombreBase = datosPersonales.nombre.split(' ')[0].toLowerCase();
    const matriculaBase = datosPersonales.matricula.toLowerCase();
    // Limpiar caracteres especiales
    const username = `${nombreBase}.${matriculaBase}`.replace(/[^a-zA-Z0-9._]/g, '');
    return username;
  };

  const validarDatosPersonales = () => {
    if (!datosPersonales.nombre.trim()) {
      setError('El nombre completo es requerido');
      return false;
    }
    if (!datosPersonales.matricula.trim()) {
      setError('La matrícula es requerida');
      return false;
    }
    if (!datosPersonales.id_grupo) {
      setError('Debes seleccionar un grupo');
      return false;
    }
    return true;
  };

  const validarCredenciales = () => {
    if (!credenciales.username.trim()) {
      setError('El nombre de usuario es requerido');
      return false;
    }
    if (credenciales.password.length < 6) {
      setError('La contraseña debe tener al menos 6 caracteres');
      return false;
    }
    if (credenciales.password !== credenciales.confirmPassword) {
      setError('Las contraseñas no coinciden');
      return false;
    }
    return true;
  };

  const siguientePaso = () => {
    if (paso === 1) {
      if (!validarDatosPersonales()) return;
      
      // Generar username sugerido automáticamente
      const usernameSugerido = generarUsernameSugerido();
      setCredenciales(prev => ({
        ...prev,
        username: usernameSugerido
      }));
      setPaso(2);
    }
  };

  const pasoAnterior = () => {
    setPaso(1);
    setError('');
  };

  const handleRegistro = async (e) => {
    e.preventDefault();
    setError('');

    if (!validarCredenciales()) return;

    setLoading(true);
    try {
      const registroData = {
        nombre: datosPersonales.nombre.trim(),
        matricula: datosPersonales.matricula.trim(),
        id_grupo: parseInt(datosPersonales.id_grupo),
        username: credenciales.username.trim(),
        password: credenciales.password
      };

      console.log('Enviando datos de registro:', registroData);

      const response = await axios.post(`${API_BASE}/registro/alumno`, registroData);
      
      if (response.data.success) {
        alert('🎉 ' + response.data.message);
        onRegistroCompleto();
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
      setLoading(false);
    }
  };

  return (
    <div className="login-page">
      <div className="login-container">
        <div className="login-header">
          <div className="unach-logo">
            <div className="logo-main">
              <span>UNACH</span>
            </div>
          </div>
          <h1>Registro de Alumno</h1>
          <h2>Sistema de Gestión de Laboratorios - SISLAB</h2>
        </div>

        {/* Indicador de pasos */}
        <div className="pasos-registro">
          <div className={`paso ${paso >= 1 ? 'activo' : ''}`}>
            <span>1</span>
            <p>Datos Personales</p>
          </div>
          <div className={`paso ${paso >= 2 ? 'activo' : ''}`}>
            <span>2</span>
            <p>Credenciales</p>
          </div>
        </div>

        {/* Mensaje de error */}
        {error && (
          <div className="error-message">
            ⚠️ {error}
          </div>
        )}

        {paso === 1 ? (
          <form onSubmit={(e) => { e.preventDefault(); siguientePaso(); }} className="login-form">
            <div className="form-group">
              <label className="input-label">Nombre Completo *</label>
              <input
                type="text"
                name="nombre"
                className="form-input"
                value={datosPersonales.nombre}
                onChange={handleDatosPersonales}
                placeholder="Ej: Brian Alexis Aquino Ovando"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="input-label">Matrícula *</label>
              <input
                type="text"
                name="matricula"
                className="form-input"
                value={datosPersonales.matricula}
                onChange={handleDatosPersonales}
                placeholder="Ej: Y200003"
                required
              />
            </div>
            
            <div className="form-group">
              <label className="input-label">Grupo *</label>
              <select
                name="id_grupo"
                className="form-input"
                value={datosPersonales.id_grupo}
                onChange={handleDatosPersonales}
                required
              >
                <option value="">Selecciona tu grupo</option>
                {grupos.map(grupo => (
                  <option key={grupo.id_grupo} value={grupo.id_grupo}>
                    {grupo.nombre}
                  </option>
                ))}
              </select>
            </div>
            
            <button type="submit" className="login-button" disabled={loading}>
              Siguiente →
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegistro} className="login-form">
            <div className="form-group">
              <label className="input-label">Usuario *</label>
              <input
                type="text"
                name="username"
                className="form-input"
                value={credenciales.username}
                onChange={handleCredenciales}
                placeholder="Tu nombre de usuario"
                required
              />
              <small className="input-help">
                Sugerido: {generarUsernameSugerido()}
              </small>
            </div>
            
            <div className="form-group">
              <label className="input-label">Contraseña *</label>
              <input
                type="password"
                name="password"
                className="form-input"
                value={credenciales.password}
                onChange={handleCredenciales}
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
                value={credenciales.confirmPassword}
                onChange={handleCredenciales}
                placeholder="Repite tu contraseña"
                required
              />
            </div>
            
            <div className="botones-registro">
              <button 
                type="button" 
                className="btn-volver"
                onClick={pasoAnterior}
                disabled={loading}
              >
                ← Volver
              </button>
              <button 
                type="submit" 
                className="login-button" 
                disabled={loading}
              >
                {loading ? '🔄 Registrando...' : 'Completar Registro'}
              </button>
            </div>
          </form>
        )}

        <div className="volver-login">
          <a href="#" onClick={onVolverLogin}>← Volver al Inicio de Sesión</a>
        </div>
      </div>
    </div>
  );
};

export default RegistroAlumno;