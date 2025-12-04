const { supabase } = require('../config/database');

// Crear perfil completo
exports.createProfile = async (req, res) => {
  try {
    const userId = req.userId;
    const {
      plateId,
      // Básica
      photo,
      fullName,
      dateOfBirth,
      // Contactos
      emergencyContact1Name,
      emergencyContact1Email,
      emergencyContact1Phone,
      emergencyContact1PhoneAlt,
      emergencyContact2Name,
      emergencyContact2Email,
      emergencyContact2Phone,
      emergencyContact2PhoneAlt,
      // Médica
      chronicDiseases,
      medications,
      allergies,
      socialSecurityNumber,
      insuranceInstitution, // NUEVO
      preferredHospital,    // NUEVO
      insuranceCompany,
      policyNumber,
      memberNumber,
      bloodType,
      // Dirección
      street,
      neighborhood,
      state,
      city,
      postalCode,
      country,
      // Privacidad
      showPhone,
      showEmail,
      showAddress,
      showMedicalInfo,
      about
    } = req.body;

    // Subir foto si existe
    let photoUrl = null;
    if (photo && photo.startsWith('data:image')) {
      const base64Data = photo.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      const fileName = `${userId}-${Date.now()}.jpg`;

      const { data: uploadData, error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(fileName, buffer, {
          contentType: 'image/jpeg',
        });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from('profile-photos')
          .getPublicUrl(fileName);
        photoUrl = urlData.publicUrl;
      }
    }

    // Crear perfil
    const { data: profile, error } = await supabase
      .from('profiles')
      .insert([
        {
          plate_id: plateId,
          photo_url: photoUrl,
          full_name: fullName,
          date_of_birth: dateOfBirth,
          // Contactos
          emergency_contact1_name: emergencyContact1Name,
          emergency_contact1_email: emergencyContact1Email || null,
          emergency_contact1_phone: emergencyContact1Phone || null,
          emergency_contact1_phone_alt: emergencyContact1PhoneAlt || null,
          emergency_contact2_name: emergencyContact2Name || null,
          emergency_contact2_email: emergencyContact2Email || null,
          emergency_contact2_phone: emergencyContact2Phone || null,
          emergency_contact2_phone_alt: emergencyContact2PhoneAlt || null,
          // Médica
          chronic_diseases: chronicDiseases || null,
          medications: medications || null,
          allergies: allergies || null,
          social_security_number: socialSecurityNumber || null,
          insurance_institution: insuranceInstitution || null,
          preferred_hospital: preferredHospital || null,
          insurance_company: insuranceCompany || null,
          policy_number: policyNumber || null,
          member_number: memberNumber || null,
          blood_type: bloodType || null,
          // Dirección
          street: street || null,
          colony: neighborhood || null,
          state: state || null,
          city: city || null,
          postal_code: postalCode || null,
          country: country || 'México',
          about: about || null,
          // Privacidad
          show_phone: showPhone !== false,
          show_email: showEmail !== false,
          show_address: showAddress !== false,
          show_medical_info: showMedicalInfo !== false,
        },
      ])
      .select()
      .single();

    if (error) throw error;

    res.status(201).json({
      success: true,
      message: 'Perfil creado exitosamente',
      data: profile,
    });
  } catch (error) {
    console.error('Error creating profile:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error al crear perfil',
    });
  }
};

// Obtener perfil por ID de Perfil (PK)
exports.getProfile = async (req, res) => {
  try {
    const { profileId } = req.params;
    const userId = req.userId;

    const { data: profile, error } = await supabase
      .from('profiles')
      .select(`
        *,
        plates!inner (
          user_id,
          plate_id,
          type
        )
      `)
      .eq('id', profileId)
      .single();

    if (error || !profile) {
      return res.status(404).json({
        success: false,
        message: 'Perfil no encontrado',
      });
    }

    if (profile.plates.user_id !== userId) {
      return res.status(403).json({
        success: false,
        message: 'No autorizado',
      });
    }

    res.status(200).json({
      success: true,
      data: profile,
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({
      success: false,
      message: 'Error al obtener perfil',
    });
  }
};

// Obtener perfil por ID de placa (Formateado para Frontend)
exports.getProfileByPlateId = async (req, res) => {
  try {
    const { plateId } = req.params;
    const userId = req.userId;

    const { data: plate, error: plateError } = await supabase
      .from('plates')
      .select('id, plate_id, type')
      .eq('id', plateId)
      .eq('user_id', userId)
      .single();

    if (plateError || !plate) {
      return res.status(404).json({ success: false, message: 'Placa no encontrada' });
    }

    const { data: profile, error: profileError } = await supabase
      .from('profiles')
      .select('*')
      .eq('plate_id', plate.id)
      .single();

    if (profileError || !profile) {
      return res.status(404).json({ success: false, message: 'Perfil no encontrado' });
    }

    // Formatear respuesta completa
    const formattedProfile = {
      id: profile.id,
      plateId: plate.id,
      plateCode: plate.plate_id,
      plateType: plate.type,
      photoUrl: profile.photo_url,
      fullName: profile.full_name,
      dateOfBirth: profile.date_of_birth,
      breed: profile.breed,
      // Contactos
      emergencyContact1Name: profile.emergency_contact1_name,
      emergencyContact1Email: profile.emergency_contact1_email,
      emergencyContact1Phone: profile.emergency_contact1_phone,
      emergencyContact1PhoneAlt: profile.emergency_contact1_phone_alt,
      emergencyContact2Name: profile.emergency_contact2_name,
      emergencyContact2Email: profile.emergency_contact2_email,
      emergencyContact2Phone: profile.emergency_contact2_phone,
      emergencyContact2PhoneAlt: profile.emergency_contact2_phone_alt,
      // Médico
      chronicDiseases: profile.chronic_diseases,
      medications: profile.medications,
      allergies: profile.allergies,
      socialSecurityNumber: profile.social_security_number,
      insuranceInstitution: profile.insurance_institution,
      preferredHospital: profile.preferred_hospital,
      insuranceCompany: profile.insurance_company,
      policyNumber: profile.policy_number,
      memberNumber: profile.member_number,
      bloodType: profile.blood_type,
      // Dirección
      street: profile.street,
      neighborhood: profile.colony,
      state: profile.state,
      city: profile.city,
      postalCode: profile.postal_code,
      country: profile.country,
      about: profile.about,
      // Privacidad
      showPhone: profile.show_phone,
      showEmail: profile.show_email,
      showAddress: profile.show_address,
      showMedicalInfo: profile.show_medical_info,
    };

    res.status(200).json({
      success: true,
      data: formattedProfile
    });
  } catch (error) {
    console.error('Error fetching profile:', error);
    res.status(500).json({ success: false, message: 'Error al obtener perfil' });
  }
};

// Actualizar perfil
exports.updateProfile = async (req, res) => {
  try {
    const { plateId } = req.params;
    const userId = req.userId;
    const {
      photo,
      fullName,
      dateOfBirth,
      emergencyContact1Name,
      emergencyContact1Email,
      emergencyContact1Phone,
      emergencyContact1PhoneAlt,
      emergencyContact2Name,
      emergencyContact2Email,
      emergencyContact2Phone,
      emergencyContact2PhoneAlt,
      chronicDiseases,
      medications,
      allergies,
      socialSecurityNumber,
      insuranceInstitution,
      preferredHospital,
      insuranceCompany,
      policyNumber,
      memberNumber,
      bloodType,
      street,
      neighborhood,
      state,
      city,
      postalCode,
      country,
      showPhone,
      showEmail,
      showAddress,
      showMedicalInfo,
      about
    } = req.body;

    // Verificar propiedad
    const { data: plate, error: plateError } = await supabase
      .from('plates')
      .select('id')
      .eq('id', plateId)
      .eq('user_id', userId)
      .single();

    if (plateError || !plate) {
      return res.status(404).json({ success: false, message: 'Placa no encontrada o no autorizado' });
    }

    // Manejo de imagen
    let photoUrl = photo;
    if (photo && photo.startsWith('data:image')) {
      const base64Data = photo.replace(/^data:image\/\w+;base64,/, '');
      const buffer = Buffer.from(base64Data, 'base64');
      const fileName = `${userId}-${Date.now()}.jpg`;

      const { error: uploadError } = await supabase.storage
        .from('profile-photos')
        .upload(fileName, buffer, { contentType: 'image/jpeg', upsert: true });

      if (!uploadError) {
        const { data: urlData } = supabase.storage
          .from('profile-photos')
          .getPublicUrl(fileName);
        photoUrl = urlData.publicUrl;
      }
    }

    // Actualizar
    const { data: updatedProfile, error: updateError } = await supabase
      .from('profiles')
      .update({
        photo_url: photoUrl,
        full_name: fullName,
        date_of_birth: dateOfBirth,
        emergency_contact1_name: emergencyContact1Name,
        emergency_contact1_email: emergencyContact1Email || null,
        emergency_contact1_phone: emergencyContact1Phone || null,
        emergency_contact1_phone_alt: emergencyContact1PhoneAlt || null,
        emergency_contact2_name: emergencyContact2Name || null,
        emergency_contact2_email: emergencyContact2Email || null,
        emergency_contact2_phone: emergencyContact2Phone || null,
        emergency_contact2_phone_alt: emergencyContact2PhoneAlt || null,
        chronic_diseases: chronicDiseases || null,
        medications: medications || null,
        allergies: allergies || null,
        social_security_number: socialSecurityNumber || null,
        insurance_institution: insuranceInstitution || null,
        preferred_hospital: preferredHospital || null,
        insurance_company: insuranceCompany || null,
        policy_number: policyNumber || null,
        member_number: memberNumber || null,
        blood_type: bloodType || null,
        street: street || null,
        colony: neighborhood || null,
        state: state || null,
        city: city || null,
        postal_code: postalCode || null,
        country: country || 'México',
        about: about || null,
        // Privacidad
        show_phone: showPhone !== false,
        show_email: showEmail !== false,
        show_address: showAddress !== false,
        show_medical_info: showMedicalInfo !== false,
        updated_at: new Date().toISOString(),
      })
      .eq('plate_id', plate.id)
      .select()
      .single();

    if (updateError) throw updateError;

    res.status(200).json({
      success: true,
      message: 'Perfil actualizado exitosamente',
      data: updatedProfile,
    });
  } catch (error) {
    console.error('Error updating profile:', error);
    res.status(500).json({
      success: false,
      message: error.message || 'Error al actualizar perfil',
    });
  }
};

exports.deleteProfile = async (req, res) => {
  try {
    const { profileId } = req.params;
    const userId = req.userId;

    const { data: existingProfile } = await supabase
      .from('profiles')
      .select('plate_id')
      .eq('id', profileId)
      .single();

    if (!existingProfile) return res.status(404).json({ success: false, message: 'Perfil no encontrado' });

    const { data: plate } = await supabase.from('plates').select('user_id').eq('id', existingProfile.plate_id).single();

    if (!plate || plate.user_id !== userId) return res.status(403).json({ success: false, message: 'No autorizado' });

    const { error } = await supabase.from('profiles').delete().eq('id', profileId);

    if (error) throw error;

    res.status(200).json({ success: true, message: 'Perfil eliminado exitosamente' });
  } catch (error) {
    console.error('Error deleting profile:', error);
    res.status(500).json({ success: false, message: 'Error al eliminar perfil' });
  }
};