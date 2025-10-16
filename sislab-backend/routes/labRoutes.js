const express = require('express');
const { getLabs, getSubjects } = require('../controllers/labController');

const router = express.Router();

// GET /api/laboratorios
router.get('/laboratorios', getLabs);

// GET /api/materias
router.get('/materias', getSubjects);

module.exports = router;