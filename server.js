require('dotenv').config();
const express = require('express');
const cors = require('cors');

// Routes
const authRoutes = require('./src/routes/auth');
const plateRoutes = require('./src/routes/plates');
const profileRoutes = require('./src/routes/profiles');

const app = express();
const PORT = process.env.PORT || 5000;

// Middleware
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:5173',
  credentials: true,
}));
app.use(express.json({ limit: '10mb' })); // Para imágenes base64
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

// Routes
app.use('/api/auth', authRoutes);
app.use('/api/plates', plateRoutes);
app.use('/api/profiles', profileRoutes);

// Health check
app.get('/api/health', (req, res) => {
  res.json({
    success: true,
    message: 'LinkMeID API funcionando correctamente',
    timestamp: new Date().toISOString(),
  });
});

// 404 handler
app.use((req, res) => {
  res.status(404).json({
    success: false,
    message: 'Ruta no encontrada',
  });
});

// Error handler
app.use((err, req, res, next) => {
  console.error('Error:', err);
  res.status(500).json({
    success: false,
    message: 'Error del servidor',
  });
});

// Start server
app.listen(PORT, () => {
  console.log(`
  ╔════════════════════════════════════════╗
  ║   🛡️  LinkMeID Backend API            ║
  ║                                        ║
  ║   🚀 Server running on port ${PORT}     ║
  ║   📡 http://localhost:${PORT}           ║
  ║   🌍 Environment: ${process.env.NODE_ENV || 'development'}      ║
  ╚════════════════════════════════════════╝
  `);
});