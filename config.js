// Configuración de Supabase
// REEMPLAZA estos valores con los de tu proyecto en Supabase (Settings -> API)
const SUPABASE_URL = "https://viruinrlxeugiihkjolz.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6InZpcnVpbnJseGV1Z2lpaGtqb2x6Iiwicm9sZSI6ImFub24iLCJpYXQiOjE3NzIzOTU2MTUsImV4cCI6MjA4Nzk3MTYxNX0.6lk-MxsqJQkGTTSsD8YTi66gtYW6fQVLW304mU0AkCI";

// Inicializar el cliente (disponible gracias al CDN en index.html)
const { createClient } = supabase;
const supabaseClient = createClient(SUPABASE_URL, SUPABASE_ANON_KEY);
