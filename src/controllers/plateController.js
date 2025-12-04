const { supabase } = require('../config/database');
const { sendScanNotification } = require('../config/email');

// Verificar si una placa existe y está disponible
exports.validatePlate = async (req, res) => {
  try {
    const { plateId } = req.body;

    // Validar formato
    if (!plateId || !/^[A-Z0-9]{6}$/.test(plateId)) {
      return res.status(400).json({
        success: false,
        message: 'Formato de ID de placa inválido',
      });
    }

    // Buscar placa
    const { data: plate, error } = await supabase
      .from('plates')
      .select('*')
      .eq('plate_id', plateId.toUpperCase())
      .single();

    if (error || !plate) {
      return res.status(404).json({
        success: false,
        message: 'Esta placa no existe en nuestro sistema. Verifica el código.',
      });
    }

    // Verificar si ya está activada
    if (plate.user_id !== null) {
      return res.status(400).json({
        success: false,
        message: 'Esta placa ya ha sido activada por otro usuario.',
      });
    }

    // Verificar si es una placa pre-generada válida
    if (!plate.is_pre_generated) {
      return res.status(400).json({
        success: false,
        message: 'Esta placa no es válida para activación.',
      });
    }

    res.status(200).json({
      success: true,
      message: 'Placa válida y disponible',
      plate: {
        id: plate.id,
        plateId: plate.plate_id,
      },
    });
  } catch (error) {
    console.error('Error en validatePlate:', error);
    res.status(500).json({
      success: false,
      message: 'Error del servidor',
    });
  }
};

// Obtener placas disponibles
exports.getAvailablePlates = async (req, res) => {
  try {
    const { data: plates, error } = await supabase
      .from('plates')
      .select('id, plate_id, generated_at')
      .eq('is_pre_generated', true)
      .is('user_id', null)
      .order('generated_at', { ascending: false })
      .limit(100);

    if (error) {
      return res.status(500).json({ success: false, message: 'Error al obtener placas' });
    }

    res.status(200).json({ success: true, plates });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Activar placa
exports.activatePlate = async (req, res) => {
  try {
    const { plateId, type } = req.body;
    const userId = req.userId;

    if (!plateId || !type) return res.status(400).json({ success: false, message: 'Datos incompletos' });
    if (!/^[A-Z0-9]{6}$/.test(plateId)) return res.status(400).json({ success: false, message: 'ID inválido' });
    if (!['human', 'pet'].includes(type)) return res.status(400).json({ success: false, message: 'Tipo inválido' });

    const { data: existingPlate, error: plateError } = await supabase
      .from('plates')
      .select('*')
      .eq('plate_id', plateId.toUpperCase())
      .single();

    if (plateError || !existingPlate) return res.status(404).json({ success: false, message: 'Placa no encontrada' });
    if (existingPlate.user_id !== null) return res.status(400).json({ success: false, message: 'Placa ya activada' });

    const { data: plate, error } = await supabase
      .from('plates')
      .update({
        user_id: userId,
        type,
        is_active: true,
        activated_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      })
      .eq('id', existingPlate.id)
      .select()
      .single();

    if (error) return res.status(500).json({ success: false, message: 'Error al activar' });

    res.status(200).json({ success: true, message: 'Placa activada', plate });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Obtener placas del usuario
exports.getUserPlates = async (req, res) => {
  try {
    const userId = req.userId;
    const { data: plates, error } = await supabase
      .from('plates')
      .select(`*, profiles (*)`)
      .eq('user_id', userId)
      .order('created_at', { ascending: false });

    if (error) return res.status(500).json({ success: false, message: 'Error al obtener placas' });

    res.status(200).json({ success: true, plates });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Actualizar estado (modo perdido)
exports.updatePlateStatus = async (req, res) => {
  try {
    const { plateId } = req.params;
    const { isLost } = req.body;
    const userId = req.userId;

    const { data: plate } = await supabase
      .from('plates')
      .select('*')
      .eq('id', plateId)
      .eq('user_id', userId)
      .single();

    if (!plate) return res.status(404).json({ success: false, message: 'Placa no encontrada' });

    const { data: updatedPlate, error } = await supabase
      .from('plates')
      .update({ is_lost: isLost })
      .eq('id', plateId)
      .select()
      .single();

    if (error) return res.status(500).json({ success: false, message: 'Error al actualizar' });

    res.status(200).json({ success: true, message: 'Estado actualizado', plate: updatedPlate });
  } catch (error) {
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Obtener información pública
exports.getPublicPlateInfo = async (req, res) => {
  try {
    const { plateId } = req.params;

    // Buscar placa
    const { data: plate, error: plateError } = await supabase
      .from('plates')
      .select(`*, profiles (*)`)
      .eq('plate_id', plateId)
      .eq('is_active', true)
      .single();

    if (plateError || !plate) {
      return res.status(404).json({ success: false, message: 'Placa no encontrada' });
    }

    // Registrar escaneo
    const { data: scanRecord } = await supabase.from('scans').insert([
      {
        plate_id: plate.id,
        user_agent: req.headers['user-agent'],
        ip_address: req.ip,
      },
    ]).select().single();

    // Notificación Modo Perdido
    if (plate.is_lost && scanRecord) {
      try {
        const { data: user } = await supabase.from('users').select('email').eq('id', plate.user_id).single();
        if (user) {
          const profile = plate.profiles[0];
          await sendScanNotification(user.email, profile.full_name, plate.plate_id, 'Ubicación no disponible');
          await supabase.from('scan_notifications').insert([{
            scan_id: scanRecord.id,
            user_id: plate.user_id,
            plate_id: plate.id,
            notification_type: 'lost_mode_scan',
            email_sent: true
          }]);
        }
      } catch (e) { console.error('Error email', e); }
    }

    const profile = plate.profiles[0];
    
    // Construir respuesta pública
    let publicInfo = {
      fullName: profile.full_name,
      photo: profile.photo_url,
      type: plate.type,
      isLost: plate.is_lost,
      breed: profile.breed,
      about: profile.about,
      
      // Banderas de privacidad
      showPhone: profile.show_phone,
      showEmail: profile.show_email,
      showAddress: profile.show_address,
      showMedicalInfo: profile.show_medical_info,

      // Datos Base (Siempre disponibles en el objeto, el frontend decide si mostrar según banderas)
      emergencyName: profile.emergency_contact1_name,
      emergencyContact2Name: profile.emergency_contact2_name, // CORRECCIÓN: Siempre se envía si existe
    };

    // Lógica de Datos Sensibles (Filtro de seguridad en servidor)
    // Si is_lost es true, enviamos todo. Si no, verificamos las banderas.

    if (plate.is_lost || profile.show_phone) {
      publicInfo.emergencyPhone1 = profile.emergency_contact1_phone;
      publicInfo.emergencyPhone1Alt = profile.emergency_contact1_phone_alt;
      publicInfo.emergencyPhone2 = profile.emergency_contact2_phone;
      publicInfo.emergencyPhone2Alt = profile.emergency_contact2_phone_alt;
    }

    if (plate.is_lost || profile.show_email) {
      publicInfo.emergencyEmail = profile.emergency_contact1_email;
      publicInfo.emergencyEmail2 = profile.emergency_contact2_email;
    }

    if (plate.is_lost || profile.show_address) {
      let addressParts = [profile.street, profile.colony, profile.city, profile.state].filter(Boolean);
      publicInfo.address = addressParts.join(', ');
      publicInfo.postalCode = profile.postal_code;
      publicInfo.neighborhood = profile.colony;
    }

    // Info Médica
    publicInfo.allergies = profile.allergies; // Siempre visible si existe

    if (plate.is_lost || profile.show_medical_info) {
      publicInfo.chronicDiseases = profile.chronic_diseases;
      publicInfo.medications = profile.medications;
      publicInfo.bloodType = profile.blood_type;
      publicInfo.socialSecurityNumber = profile.social_security_number;
      publicInfo.insuranceCompany = profile.insurance_company;
      publicInfo.policyNumber = profile.policy_number;
      publicInfo.memberNumber = profile.member_number;
    }

    res.status(200).json({ success: true, profile: publicInfo });
  } catch (error) {
    console.error('Error getPublicPlateInfo:', error);
    res.status(500).json({ success: false, message: 'Error del servidor' });
  }
};

// Obtener historial de escaneos de una placa
exports.getScanHistory = async (req, res) => {
  try {
    const { plateId } = req.params;
    const userId = req.userId;

    // Verificar que la placa pertenece al usuario
    const { data: plate, error: plateError } = await supabase
      .from('plates')
      .select('id')
      .eq('id', plateId)
      .eq('user_id', userId)
      .single();

    if (plateError || !plate) {
      return res.status(404).json({
        success: false,
        message: 'Placa no encontrada',
      });
    }

    // Obtener escaneos
    const { data: scans, error: scansError } = await supabase
      .from('scans')
      .select('*')
      .eq('plate_id', plate.id)
      .order('scanned_at', { ascending: false });

    if (scansError) throw scansError;

    res.status(200).json({
      success: true,
      data: scans || [],
    });
  } catch (error) {
    console.error('Error fetching scan history:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener historial de escaneos',
    });
  }
};