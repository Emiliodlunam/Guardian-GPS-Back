const { createClient } = require('@supabase/supabase-js');

// 1. Leer las variables con los nombres EXACTOS de tu archivo .env
const supabaseUrl = process.env.SUPABASE_URL;
const supabaseServiceKey = process.env.SUPABASE_SERVICE_KEY;
const supabaseAnonKey = process.env.SUPABASE_KEY; // <--- AQUÍ ESTABA EL CAMBIO

// 2. Verificación de seguridad
if (!supabaseUrl || !supabaseServiceKey || !supabaseAnonKey) {
  console.error('❌ Error: Faltan variables en el archivo .env');
  console.error('Requerido: SUPABASE_URL, SUPABASE_SERVICE_KEY, SUPABASE_KEY');
  process.exit(1);
}

// 3. Cliente con permisos de administrador (Service Role)
const supabase = createClient(supabaseUrl, supabaseServiceKey, {
  auth: {
    autoRefreshToken: false,
    persistSession: false
  }
});

// 4. Cliente público (Anon Key)
const supabasePublic = createClient(supabaseUrl, supabaseAnonKey);

console.log('✅ Supabase conectado correctamente');

module.exports = { supabase, supabasePublic };