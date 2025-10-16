const express = require('express');
const { login, register } = require('../controllers/authController');

const router = express.Router();

// POST /api/login
router.post('/login', login);

// POST /api/registro
router.post('/registro', register);

// GET /api/login (para testing)
router.get('/login', (req, res) => {
  res.json({
    message: 'Usa POST para hacer login',
    endpoint: 'POST /api/login'
  });
});

module.exports = router;