// Creates window.DB (the Supabase client). Stays undefined until config.js is filled in.
(function () {
  var url = window.SUPABASE_URL, key = window.SUPABASE_ANON_KEY;
  if (!url || !key || /PASTE_/.test(url + key) || !window.supabase) return;
  window.DB = window.supabase.createClient(url, key);
})();
