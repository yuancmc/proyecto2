const express = require('express');
const router = express.Router();
const dataController = require('../controllers/dataController');

// Rutas existentes
router.get('/grupos', dataController.getGrupos);
router.get('/laboratorios', dataController.getLaboratorios);
router.put('/laboratorios/actualizar', dataController.actualizarLaboratorio);
router.get('/docentes', dataController.getDocentes);
router.get('/materias', dataController.getMaterias);
router.get('/clases', dataController.getClases);
router.get('/asistencias/hoy', dataController.getAsistenciasHoy);
router.get('/usuarios/detalle', dataController.getUsuariosDetalle); // ✅ AGREGAR ESTA LÍNEA
router.get('/docente/horarios/:idDocente', dataController.getHorariosDocente);
router.get('/alumno/horarios/:idAlumno', dataController.getHorariosAlumno);

// NUEVAS RUTAS PARA ASISTENCIAS
router.get('/docente/info/:id_docente', dataController.getDocenteInfo);
router.get('/asistencias/hoy-admin', dataController.getAsistenciasHoyAdmin);
router.post('/asistencias/registrar', dataController.registrarAsistenciaAlumno);
router.post('/asistencias/registrar-docente', dataController.registrarAsistenciaDocente);
router.get('/asistencias/clase/:id_clase', dataController.getAsistenciasPorClase);

module.exports = router;