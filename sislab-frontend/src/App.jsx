import React, { useState } from 'react';
import axios from 'axios';
import Login from './components/Login';
import RegistroAlumno from './components/RegistroAlumno';
import DashboardAdmin from './components/DashboardAdmin';
import DashboardDocente from './components/DashboardDocente';
import DashboardAlumno from './components/DashboardAlumno';
import './App.css';

const API_BASE = '/api';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);
  const [mostrarRegistro, setMostrarRegistro] = useState(false);

  const handleLogin = async (loginData) => {
    setLoading(true);
    try {
      // SOLO PostgreSQL - Eliminado todo lo mock
      const response = await axios.post(`${API_BASE}/login`, {
        username: loginData.username,
        password: loginData.password
      });
      
      if (response.data.success) {
        // Usar directamente la respuesta del backend
        const userData = {
          type: response.data.user.rol === 'admin' ? 'Administrador' : 
                response.data.user.rol === 'docente' ? 'Docente' : 'Alumno',
          username: response.data.user.username,
          name: response.data.user.name,
          rol: response.data.user.rol,
          info: response.data.user.info
        };
        
        setUser(userData);
        console.log('✅ Login exitoso con PostgreSQL:', userData);
      } else {
        throw new Error(response.data.message);
      }
      
    } catch (error) {
      console.error('Error en login:', error);
      
      if (error.response && error.response.data && error.response.data.message) {
        alert(error.response.data.message);
      } else if (error.code === 'NETWORK_ERROR' || error.message.includes('Network Error')) {
        alert('Error de conexión. Verifica que el servidor esté ejecutándose en http://localhost:5000');
      } else {
        alert('Error al iniciar sesión: ' + error.message);
      }
    } finally {
      setLoading(false);
    }
  };

  const handleRegistroCompleto = () => {
    setMostrarRegistro(false);
    alert('✅ Registro completado. Ahora puedes iniciar sesión.');
  };

  const handleVolverLogin = () => {
    setMostrarRegistro(false);
  };

  const handleMostrarRegistro = () => {
    setMostrarRegistro(true);
  };

  const handleLogout = () => {
    setUser(null);
  };

  // Renderizar el dashboard correspondiente según el rol
  const renderDashboard = () => {
    if (!user) return null;

    switch(user.rol) {
      case 'admin':
        return <DashboardAdmin userData={user} onLogout={handleLogout} />;
      case 'docente':
        return <DashboardDocente userData={user} onLogout={handleLogout} />;
      case 'alumno':
        return <DashboardAlumno userData={user} onLogout={handleLogout} />;
      default:
        return (
          <div className="error-container">
            <h2>Error: Rol no reconocido</h2>
            <p>El rol "{user.rol}" no está configurado en el sistema.</p>
            <button onClick={handleLogout}>Volver al login</button>
          </div>
        );
    }
  };

  // Si estamos en modo registro, mostrar el componente de registro
  if (mostrarRegistro) {
    return (
      <RegistroAlumno 
        onRegistroCompleto={handleRegistroCompleto}
        onVolverLogin={handleVolverLogin}
      />
    );
  }

  return (
    <div className="App">
      {!user ? (
        <Login 
          onLogin={handleLogin} 
          loading={loading}
          onMostrarRegistro={handleMostrarRegistro}
        />
      ) : (
        renderDashboard()
      )}
    </div>
  );
}

export default App;