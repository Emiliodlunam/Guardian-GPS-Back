const express = require('express');
const router = express.Router();
const plateController = require('../controllers/plateController');
const authMiddleware = require('../middleware/auth');

// POST /api/plates/validate - Validar placa antes de activar
router.post('/validate', authMiddleware, plateController.validatePlate);

// POST /api/plates/activate - Activar placa
router.post('/activate', authMiddleware, plateController.activatePlate);

// GET /api/plates/user - Obtener placas del usuario
router.get('/user', authMiddleware, plateController.getUserPlates);

// PUT /api/plates/:plateId/status - Actualizar estado (modo perdido)
router.put('/:plateId/status', authMiddleware, plateController.updatePlateStatus);

// GET /api/plates/scan/:plateId - Obtener información pública (sin auth)
router.get('/scan/:plateId', plateController.getPublicPlateInfo);

// GET /api/plates/available - Obtener placas disponibles (testing)
router.get('/available', authMiddleware, plateController.getAvailablePlates);

// GET /api/plates/:plateId/scans - Obtener historial de escaneos
router.get('/:plateId/scans', authMiddleware, plateController.getScanHistory);

module.exports = router;