const nodemailer = require('nodemailer');

// Crear transporter
const transporter = nodemailer.createTransport({
  host: process.env.EMAIL_HOST,
  port: process.env.EMAIL_PORT,
  secure: false, // true para 465, false para otros puertos
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASSWORD,
  },
});

// Verificar conexión
transporter.verify((error, success) => {
  if (error) {
    console.error('❌ Error al conectar con el servidor de email:', error);
  } else {
    console.log('✅ Servidor de email listo');
  }
});

// Función para enviar código de verificación
const sendVerificationEmail = async (email, code) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: 'Código de Verificación - Guardian GPS',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body {
            font-family: Arial, sans-serif;
            background-color: #f4f4f4;
            margin: 0;
            padding: 0;
          }
          .container {
            max-width: 600px;
            margin: 40px auto;
            background-color: #ffffff;
            border-radius: 10px;
            overflow: hidden;
            box-shadow: 0 2px 10px rgba(0,0,0,0.1);
          }
          .header {
            background: linear-gradient(135deg, #2B7FBF, #1B5989);
            color: white;
            padding: 30px;
            text-align: center;
          }
          .header h1 {
            margin: 0;
            font-size: 28px;
          }
          .content {
            padding: 40px 30px;
            text-align: center;
          }
          .code-box {
            background-color: #f8f9fa;
            border: 2px dashed #2B7FBF;
            border-radius: 10px;
            padding: 20px;
            margin: 30px 0;
          }
          .code {
            font-size: 36px;
            font-weight: bold;
            letter-spacing: 8px;
            color: #2B7FBF;
            font-family: 'Courier New', monospace;
          }
          .footer {
            background-color: #f8f9fa;
            padding: 20px;
            text-align: center;
            color: #666;
            font-size: 12px;
          }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🛡️ Guardian GPS</h1>
            <p>Tu Seguridad, a un Escaneo</p>
          </div>
          <div class="content">
            <h2>Código de Verificación</h2>
            <p>Gracias por registrarte en Guardian GPS. Usa el siguiente código para verificar tu cuenta:</p>
            
            <div class="code-box">
              <div class="code">${code}</div>
            </div>
            
            <p style="color: #666; font-size: 14px;">
              Este código expirará en <strong>10 minutos</strong>.
            </p>
            
            <p style="color: #999; font-size: 12px; margin-top: 30px;">
              Si no solicitaste este código, puedes ignorar este correo.
            </p>
          </div>
          <div class="footer">
            <p>© 2024 Guardian GPS. Todos los derechos reservados.</p>
            <p>Este es un correo automático, por favor no respondas.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    const info = await transporter.sendMail(mailOptions);
    console.log('✅ Email enviado:', info.messageId);
    return true;
  } catch (error) {
    console.error('❌ Error al enviar email:', error);
    throw error;
  }
};

module.exports = {
  transporter,
  sendVerificationEmail,
};

// Función para enviar notificación de escaneo
const sendScanNotification = async (email, profileName, plateId, location) => {
  const mailOptions = {
    from: process.env.EMAIL_FROM,
    to: email,
    subject: '🚨 Alguien escaneó tu placa Guardian GPS',
    html: `
      <!DOCTYPE html>
      <html>
      <head>
        <style>
          body { font-family: Arial, sans-serif; background-color: #f4f4f4; margin: 0; padding: 0; }
          .container { max-width: 600px; margin: 40px auto; background-color: #ffffff; border-radius: 10px; overflow: hidden; box-shadow: 0 2px 10px rgba(0,0,0,0.1); }
          .header { background: linear-gradient(135deg, #E85A5A, #C73E3E); color: white; padding: 30px; text-align: center; }
          .content { padding: 40px 30px; }
          .alert-box { background-color: #fff3cd; border-left: 4px solid #ffc107; padding: 15px; margin: 20px 0; }
          .info-box { background-color: #f8f9fa; border-radius: 8px; padding: 15px; margin: 20px 0; }
          .footer { background-color: #f8f9fa; padding: 20px; text-align: center; color: #666; font-size: 12px; }
        </style>
      </head>
      <body>
        <div class="container">
          <div class="header">
            <h1>🚨 Alerta de Escaneo</h1>
            <p>Guardian GPS</p>
          </div>
          <div class="content">
            <h2>Alguien escaneó tu placa</h2>
            <p>Te informamos que alguien acaba de escanear la placa de <strong>${profileName}</strong>.</p>
            
            <div class="info-box">
              <p><strong>📍 Placa:</strong> ${plateId}</p>
              <p><strong>⏰ Fecha y hora:</strong> ${new Date().toLocaleString('es-MX')}</p>
              ${location ? `<p><strong>📍 Ubicación aproximada:</strong> ${location}</p>` : ''}
            </div>
            
            <div class="alert-box">
              <p><strong>💡 Consejo:</strong> Si tu mascota o familiar está perdido, revisa el historial de escaneos en tu panel de Guardian GPS para ver más detalles.</p>
            </div>
          </div>
          <div class="footer">
            <p>© 2024 Guardian GPS. Protegiendo a quienes más quieres.</p>
          </div>
        </div>
      </body>
      </html>
    `,
  };

  try {
    await transporter.sendMail(mailOptions);
    return true;
  } catch (error) {
    console.error('❌ Error al enviar notificación:', error);
    return false;
  }
};

module.exports = {
  transporter,
  sendVerificationEmail,
  sendScanNotification,
};