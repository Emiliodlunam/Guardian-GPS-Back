const express = require('express');
const router = express.Router();
const authController = require('../controllers/authController');
const authMiddleware = require('../middleware/auth');

// POST /api/auth/register - Registrar y enviar código
router.post('/register', authController.register);

// POST /api/auth/verify-code - Verificar código
router.post('/verify-code', authController.verifyCode);

// POST /api/auth/login - Iniciar sesión
router.post('/login', authController.login);

// POST /api/auth/logout - Cerrar sesión
router.post('/logout', authMiddleware, authController.logout);

// POST /api/auth/forgot-password - Solicitar recuperación
router.post('/forgot-password', authController.forgotPassword);

// POST /api/auth/verify-reset-code - Verificar código de recuperación
router.post('/verify-reset-code', authController.verifyResetCode);

// POST /api/auth/reset-password - Restablecer contraseña
router.post('/reset-password', authController.resetPassword);

module.exports = router;