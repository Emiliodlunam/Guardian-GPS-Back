const express = require('express');
const router = express.Router();
const profileController = require('../controllers/profileController');
const authMiddleware = require('../middleware/auth');

// POST /api/profiles - Crear perfil
router.post('/', authMiddleware, profileController.createProfile);

// GET /api/profiles/:profileId - Obtener perfil
router.get('/:profileId', authMiddleware, profileController.getProfile);

// PUT /api/profiles/:profileId - Actualizar perfil
router.put('/:profileId', authMiddleware, profileController.updateProfile);

// DELETE /api/profiles/:profileId - Eliminar perfil
router.delete('/:profileId', authMiddleware, profileController.deleteProfile);

// GET /api/profiles/plate/:plateId - Obtener perfil por ID de placa
router.get('/plate/:plateId', authMiddleware, profileController.getProfileByPlateId);

module.exports = router;