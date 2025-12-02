const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { supabase } = require('../config/database');
const { sendVerificationEmail } = require('../config/email');

// Generar código de 6 dígitos
const generateCode = () => {
  return Math.floor(100000 + Math.random() * 900000).toString();
};

// Registrar usuario y enviar código
exports.register = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validar datos
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos',
      });
    }

    // Verificar si el usuario ya existe
    const { data: existingUser } = await supabase
      .from('users')
      .select('id')
      .eq('email', email)
      .single();

    if (existingUser) {
      return res.status(400).json({
        success: false,
        message: 'Este email ya está registrado',
      });
    }

    // Generar código de verificación
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

    // Guardar código en la base de datos
    const { error: codeError } = await supabase
      .from('verification_codes')
      .insert([
        {
          email,
          code,
          expires_at: expiresAt.toISOString(),
        },
      ]);

    if (codeError) {
      console.error('Error al guardar código:', codeError);
      return res.status(500).json({
        success: false,
        message: 'Error al generar código de verificación',
      });
    }

    // Hash de la contraseña y guardarla temporalmente
    const hashedPassword = await bcrypt.hash(password, 10);
    
    // Guardar usuario pendiente (sin verificar)
    const { error: tempUserError } = await supabase
      .from('users')
      .insert([
        {
          email,
          password_hash: hashedPassword,
        },
      ]);

    if (tempUserError) {
      console.error('Error al crear usuario:', tempUserError);
      return res.status(500).json({
        success: false,
        message: 'Error al registrar usuario',
      });
    }

    // Enviar email con código
    try {
      await sendVerificationEmail(email, code);
    } catch (emailError) {
      console.error('Error al enviar email:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Error al enviar código de verificación',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Código de verificación enviado a tu email',
    });
  } catch (error) {
    console.error('Error en register:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};

// Verificar código y activar cuenta
exports.verifyCode = async (req, res) => {
  try {
    const { email, code } = req.body;

    // Validar datos
    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email y código son requeridos',
      });
    }

    // Buscar código
    const { data: verificationCode, error: codeError } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('email', email)
      .eq('code', code)
      .eq('used', false)
      .single();

    if (codeError || !verificationCode) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido o expirado',
      });
    }

    // Verificar si el código expiró
    if (new Date(verificationCode.expires_at) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'El código ha expirado',
      });
    }

    // Marcar código como usado
    await supabase
      .from('verification_codes')
      .update({ used: true })
      .eq('id', verificationCode.id);

    // Obtener usuario
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (userError || !user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    // Generar JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(200).json({
      success: true,
      message: 'Cuenta verificada exitosamente',
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Error en verifyCode:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};

// Login
exports.login = async (req, res) => {
  try {
    const { email, password } = req.body;

    // Validar datos
    if (!email || !password) {
      return res.status(400).json({
        success: false,
        message: 'Email y contraseña son requeridos',
      });
    }

    // Buscar usuario
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (userError || !user) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas',
      });
    }

    // Verificar contraseña
    const isValidPassword = await bcrypt.compare(password, user.password_hash);

    if (!isValidPassword) {
      return res.status(401).json({
        success: false,
        message: 'Credenciales inválidas',
      });
    }

    // Generar JWT
    const token = jwt.sign(
      { userId: user.id, email: user.email },
      process.env.JWT_SECRET,
      { expiresIn: process.env.JWT_EXPIRES_IN }
    );

    res.status(200).json({
      success: true,
      message: 'Inicio de sesión exitoso',
      token,
      user: {
        id: user.id,
        email: user.email,
      },
    });
  } catch (error) {
    console.error('Error en login:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};

// Logout (opcional, en el frontend solo eliminar el token)
exports.logout = async (req, res) => {
  res.status(200).json({
    success: true,
    message: 'Sesión cerrada',
  });
};

// Solicitar recuperación de contraseña
exports.forgotPassword = async (req, res) => {
  try {
    const { email } = req.body;

    // Validar email
    if (!email) {
      return res.status(400).json({
        success: false,
        message: 'Email es requerido',
      });
    }

    // Verificar si el usuario existe
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('id, email')
      .eq('email', email)
      .single();

    // Por seguridad, siempre retornamos éxito aunque el usuario no exista
    // Esto previene que alguien pueda verificar qué emails están registrados
    if (userError || !user) {
      return res.status(200).json({
        success: true,
        message: 'Si el email existe, recibirás un código de recuperación',
      });
    }

    // Generar código de recuperación
    const code = generateCode();
    const expiresAt = new Date(Date.now() + 10 * 60 * 1000); // 10 minutos

    // Guardar código en la base de datos
    const { error: codeError } = await supabase
      .from('verification_codes')
      .insert([
        {
          email,
          code,
          expires_at: expiresAt.toISOString(),
        },
      ]);

    if (codeError) {
      console.error('Error al guardar código:', codeError);
      return res.status(500).json({
        success: false,
        message: 'Error al generar código de recuperación',
      });
    }

    // Enviar email con código
    try {
      await sendVerificationEmail(email, code);
    } catch (emailError) {
      console.error('Error al enviar email:', emailError);
      return res.status(500).json({
        success: false,
        message: 'Error al enviar código de recuperación',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Si el email existe, recibirás un código de recuperación',
    });
  } catch (error) {
    console.error('Error en forgotPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};

// Verificar código de recuperación
exports.verifyResetCode = async (req, res) => {
  try {
    const { email, code } = req.body;

    // Validar datos
    if (!email || !code) {
      return res.status(400).json({
        success: false,
        message: 'Email y código son requeridos',
      });
    }

    // Buscar código
    const { data: verificationCode, error: codeError } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('email', email)
      .eq('code', code)
      .eq('used', false)
      .single();

    if (codeError || !verificationCode) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido o expirado',
      });
    }

    // Verificar si el código expiró
    if (new Date(verificationCode.expires_at) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'El código ha expirado',
      });
    }

    // No marcamos el código como usado aún, eso lo hacemos al cambiar la contraseña
    res.status(200).json({
      success: true,
      message: 'Código verificado correctamente',
      verificationId: verificationCode.id,
    });
  } catch (error) {
    console.error('Error en verifyResetCode:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};

// Restablecer contraseña
exports.resetPassword = async (req, res) => {
  try {
    const { email, code, newPassword } = req.body;

    // Validar datos
    if (!email || !code || !newPassword) {
      return res.status(400).json({
        success: false,
        message: 'Todos los campos son requeridos',
      });
    }

    // Validar formato de contraseña
    if (newPassword.length < 8) {
      return res.status(400).json({
        success: false,
        message: 'La contraseña debe tener al menos 8 caracteres',
      });
    }

    // Buscar código válido
    const { data: verificationCode, error: codeError } = await supabase
      .from('verification_codes')
      .select('*')
      .eq('email', email)
      .eq('code', code)
      .eq('used', false)
      .single();

    if (codeError || !verificationCode) {
      return res.status(400).json({
        success: false,
        message: 'Código inválido o ya usado',
      });
    }

    // Verificar si el código expiró
    if (new Date(verificationCode.expires_at) < new Date()) {
      return res.status(400).json({
        success: false,
        message: 'El código ha expirado',
      });
    }

    // Buscar usuario
    const { data: user, error: userError } = await supabase
      .from('users')
      .select('*')
      .eq('email', email)
      .single();

    if (userError || !user) {
      return res.status(404).json({
        success: false,
        message: 'Usuario no encontrado',
      });
    }

    // Hash de la nueva contraseña
    const hashedPassword = await bcrypt.hash(newPassword, 10);

    // Actualizar contraseña
    const { error: updateError } = await supabase
      .from('users')
      .update({ 
        password_hash: hashedPassword,
        updated_at: new Date().toISOString()
      })
      .eq('id', user.id);

    if (updateError) {
      console.error('Error al actualizar contraseña:', updateError);
      return res.status(500).json({
        success: false,
        message: 'Error al actualizar contraseña',
      });
    }

    // Marcar código como usado
    await supabase
      .from('verification_codes')
      .update({ used: true })
      .eq('id', verificationCode.id);

    res.status(200).json({
      success: true,
      message: 'Contraseña actualizada exitosamente',
    });
  } catch (error) {
    console.error('Error en resetPassword:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};