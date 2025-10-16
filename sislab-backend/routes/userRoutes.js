const express = require('express');
const { 
  getUsers, 
  getTeachers, 
  getGroups, 
  getTeacherSchedules, 
  getStudentSchedules 
} = require('../controllers/userController');

const router = express.Router();

// GET /api/admin/usuarios-detalle
router.get('/admin/usuarios-detalle', getUsers);

// GET /api/docentes
router.get('/docentes', getTeachers);

// GET /api/grupos
router.get('/grupos', getGroups);

// GET /api/docente/horarios/:idDocente
router.get('/docente/horarios/:idDocente', getTeacherSchedules);

// GET /api/alumno/horarios/:idAlumno
router.get('/alumno/horarios/:idAlumno', getStudentSchedules);

module.exports = router;