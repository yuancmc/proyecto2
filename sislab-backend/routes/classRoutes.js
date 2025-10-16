const express = require('express');
const { getClasses, getTodayAttendances } = require('../controllers/classController');

const router = express.Router();

// GET /api/clases
router.get('/clases', getClasses);

// GET /api/asistencias/hoy
router.get('/asistencias/hoy', getTodayAttendances);

module.exports = router;