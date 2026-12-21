/* EXTRA (el desafío no lo pide): base de datos Supabase para la DEMOSTRACIÓN.
   Sirve para que lo que marca el paciente en su celular (por ejemplo, un pedido de ayuda) aparezca en el computador de la enfermera.
   - Si los dos datos quedan vacíos, la app funciona igual que siempre: sin servidor, con los datos guardados en el mismo navegador (R8).
   - Solo datos FICTICIOS: la clave publicable queda dentro de la página, así que cualquiera que la vea puede leer y cambiar la tabla.
   - NUNCA poner aquí la "Secret key" (sb_secret_...) ni la "service_role".
   La tabla se crea con extra-supabase/tabla.sql y los datos de ejemplo con datos-ejemplo.sql (Supabase: SQL Editor → New query → Run).
   Para APAGAR el extra, deje url y clavePublica vacíos (""). */
window.CONFIG_SUPABASE = {
  url: "https://axfozqhayfwdtcgfpywi.supabase.co",                   // Project URL
  clavePublica: "sb_publishable_-l6N_7YMjenEGKp0E4tV_w_bwcvVtCY",    // Publishable key (se puede mostrar; NO es la secret key)
  tabla: "demo_estado"
};
