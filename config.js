// Isi dengan Project URL dan anon/publishable key dari Supabase.
// Aman untuk frontend selama Row Level Security pada supabase-setup.sql sudah diterapkan.
// JANGAN PERNAH menaruh service_role / secret key di file ini.
window.GROXYN_CONFIG = {
  SUPABASE_URL: "PASTE_SUPABASE_PROJECT_URL",
  SUPABASE_ANON_KEY: "PASTE_SUPABASE_ANON_OR_PUBLISHABLE_KEY"
};