import React, { useState } from 'react';
import axios from 'axios';
import Login from './components/Login';
import DashboardAdmin from './components/DashboardAdmin';
import DashboardDocente from './components/DashboardDocente';
import DashboardAlumno from './components/DashboardAlumno';
import './App.css';

const API_BASE = '/api';

function App() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(false);

  const handleLogin = async (loginData) => {
    setLoading(true);
    try {
      // Login con email y contraseña
      const response = await axios.post(`${API_BASE}/auth/login`, {
        email: loginData.email,
        password: loginData.password
      });
      
      if (response.data.success) {
        const userData = {
          type: response.data.user.rol === 'admin' ? 'Administrador' : 
                response.data.user.rol === 'docente' ? 'Docente' : 'Alumno',
          email: response.data.user.email,
          name: response.data.user.name,
          foto_perfil: response.data.user.foto_perfil,
          rol: response.data.user.rol,
          info: response.data.user.info
        };
        
        setUser(userData);
        console.log('✅ Login exitoso:', userData);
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

  const handleLogout = () => {
    setUser(null);
  };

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

  return (
    <div className="App">
      {!user ? (
        <Login 
          onLogin={handleLogin} 
          loading={loading}
        />
      ) : (
        renderDashboard()
      )}
    </div>
  );
}

export default App;