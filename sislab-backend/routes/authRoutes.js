const express = require('express');
const authController = require('../controllers/authController');
const router = express.Router();

router.post('/login', authController.login);
router.post('/cambiar-password', authController.cambiarPassword);
router.post('/actualizar-perfil', authController.actualizarPerfil);

module.exports = router;