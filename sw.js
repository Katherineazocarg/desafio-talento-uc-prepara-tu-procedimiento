/* sw.js: guarda los archivos en el teléfono para que la guía funcione sin conexión
   después de la primera carga. Si cambias algún archivo, sube el número de versión (aquí y en los "?v=" de los HTML). */
const VERSION = "guia-v69";
const ARCHIVOS = [
  "./", "./index.html", "./enfermeria.html", "./paciente.html", "./demo.html", "./estilos.css", "./logica.js", "./app.js", "./manifest.json",
  "./datos/procedimientos.json", "./datos/pacientes_demo.json",
  "./datos/cambios_simulados.json", "./datos/establecimiento.json", "./datos/respaldo.js", "./datos/detalles_pasos.json", "./datos/textos_usted.json",
  "./datos/codigos_n231/tipo_via_v1.0.0.csv", "./datos/codigos_n231/comuna_v1.0.0.csv",
  "./datos/codigos_n231/region_v1.0.0.csv", "./datos/codigos_n231/especialidad-subespecialidad_medica_v1.0.0.csv", "./datos/codigos_n231/tipo_identificador_v1.0.0.csv",
  "./extra-supabase/config.js", "./extra-supabase/sincronizar.js"
];

self.addEventListener("install", function (e) {
  e.waitUntil(caches.open(VERSION).then(function (c) { return c.addAll(ARCHIVOS); }));
  self.skipWaiting();   // la versión nueva empieza a funcionar de inmediato, sin cerrar la pestaña
});

self.addEventListener("activate", function (e) {
  e.waitUntil(caches.keys().then(function (nombres) {
    return Promise.all(nombres.filter(function (n) { return n !== VERSION; })
      .map(function (n) { return caches.delete(n); }));
  }).then(function () { return self.clients.claim(); }));
});

// Primero pide a internet (así siempre se ve la última versión) y actualiza lo guardado;
// si no hay conexión, usa lo guardado (decisión 91: antes se mostraba una versión antigua después de cada cambio).
self.addEventListener("fetch", function (e) {
  if (e.request.method !== "GET") return;
  if (new URL(e.request.url).origin !== self.location.origin) return;   // la base de datos extra (Supabase) no se guarda aquí
  // Decisión 253: "no-cache" pide al servidor la versión vigente (no la copia vieja del navegador), para que una página
  // nueva no se mezcle con un app.js antiguo. Los HTML piden además app.js?v=67, estilos.css?v=67, etc.
  const pedido = e.request.mode === "navigate" ? fetch(e.request) : fetch(e.request, { cache: "no-cache" });
  e.respondWith(pedido.then(function (r) {
    if (r && r.ok && new URL(e.request.url).origin === self.location.origin) {
      const copia = r.clone();
      caches.open(VERSION).then(function (c) { c.put(e.request, copia); });
    }
    return r;
  }).catch(function () {
    return caches.match(e.request, { ignoreSearch: true });
  }));
});
