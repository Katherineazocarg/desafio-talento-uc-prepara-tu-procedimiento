/* EXTRA (el desafío no lo pide): comparte lo que se guarda en la app con una tabla de Supabase (demo_estado: clave, valor).
   Cómo funciona:
   - Cada vez que la app guarda o borra algo (un paso hecho, un pedido de ayuda, una llegada...), también lo envía a la tabla.
     Borrar se envía como valor vacío (null): desde la página ya no se pueden borrar filas (tabla.sql versión 2).
   - Al abrir la app y cada 15 segundos trae SOLO lo que cambió desde la última vez; cada 2 minutos trae la tabla completa.
     Si algo cambió, actualiza la pantalla (por ejemplo, la enfermera ve que el paciente pidió ayuda desde otro teléfono).
   - Si no hay internet, los cambios quedan en una lista de pendientes guardada en el aparato y se vuelven a enviar
     cuando vuelve la conexión. Mientras tanto, lo que llega de la tabla no pisa esos cambios.
   - Solo se acepta lo que tiene la forma que espera la app (datoCompartidoValido en app.js): una fila falsa se ignora.
   - Lo que es de cada aparato NO se comparte: quién entró (paciente), la clave del paciente (pin-...), la hora simulada,
     la pestaña abierta, la sesión de enfermería y si ya vio "Cómo se usa esta guía".
   - Si no hay datos de conexión en config.js, la app sigue funcionando sola, sin servidor.
   Usa la API REST de Supabase con fetch, sin librerías externas. */
(function () {
  const cfg = window.CONFIG_SUPABASE || {};
  if (!cfg.url || !cfg.clavePublica || !window.fetch) return;   // apagado: la app funciona como siempre
  // Decisión 152: quien entra por el enlace de pacientes (paciente.html) no comparte nada: lo que escribe queda solo en su teléfono
  try { if (sessionStorage.getItem("solo-paciente") === "1" || localStorage.getItem("solo-paciente") === "1") return; } catch (e) { return; }
  const raiz = cfg.url.replace(/\/+$/, "") + "/rest/v1/";
  const base = raiz + encodeURIComponent(cfg.tabla || "demo_estado");
  // Supabase pide enviar la clave publicable en el encabezado "apikey". La antigua "anon" (JWT) también va en Authorization.
  const encabezados = { "apikey": cfg.clavePublica, "Content-Type": "application/json" };
  if (/^eyJ/.test(cfg.clavePublica)) encabezados["Authorization"] = "Bearer " + cfg.clavePublica;

  const SOLO_ESTE_APARATO = /^(solo-paciente|paciente|pin-.*|ahora-demo|pestana-enf|qa-.*|sync-.*|uso-visto-.*)$/;   // decisión 189: "Cómo se usa esta guía" ya vista es de cada aparato
  function seComparte(k) { return typeof k === "string" && k.length <= 120 && !SOLO_ESTE_APARATO.test(k); }
  // Revisa la forma del dato con las reglas de app.js (en la portada demo.html no está app.js: se acepta lo que tenga clave de paciente)
  function esValido(k, valor) {
    if (valor === null) return true;
    if (typeof window.datoCompartidoValido === "function") return window.datoCompartidoValido(k, valor);
    return /-PAC-[0-9]{3,6}(-[A-Z0-9]{1,4})?$/.test(k);
  }
  function leerLocal(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function escribirLocal(k, v) { try { if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }

  let estado = "conectando";   // conectando | conectado | sin-conexion
  let enviando = 0;
  let ultima = null;           // hora (del servidor) del último cambio recibido
  let vueltas = 0;
  const vistos = new Set();    // claves que vinieron de la tabla (para saber cuáles se quitaron con "Volver a los datos de ejemplo")

  // Cambios que todavía no llegan a la tabla (se guardan en el aparato para no perderlos si se cierra la página)
  function leerPendientes() { try { return JSON.parse(localStorage.getItem("sync-pendientes") || "{}"); } catch (e) { return {}; } }
  function guardarPendientes(p) { try { localStorage.setItem("sync-pendientes", JSON.stringify(p)); } catch (e) {} }

  function mostrarEstado() {
    let el = document.getElementById("estado-compartido");
    const pie = document.querySelector(".pie");
    if (!el && pie) { el = document.createElement("p"); el.id = "estado-compartido"; el.className = "nota-suave"; el.setAttribute("role", "status"); pie.appendChild(el); }
    if (!el) return;
    const n = Object.keys(leerPendientes()).length;
    el.textContent = estado === "conectado" ? "Demostración con datos compartidos (Supabase, extra): lo que marque se ve también en otros aparatos. Use solo datos ficticios."
      : estado === "sin-conexion" ? "Sin conexión con los datos compartidos: lo que marque queda guardado en este aparato" +
        (n ? " y se enviará cuando vuelva la conexión (" + n + (n === 1 ? " pendiente)." : " pendientes).") : ".")
      : "Conectando con los datos compartidos…";
  }

  // 1) Enviar un cambio a la tabla. Borrar = guardar null.
  function enviar(k, texto) {
    let valor = null;
    if (texto !== null) { try { valor = JSON.parse(texto); } catch (e) { valor = texto; } }
    enviando++;
    return fetch(base + "?on_conflict=clave", { method: "POST",
      headers: Object.assign({ "Prefer": "resolution=merge-duplicates,return=minimal" }, encabezados),
      body: JSON.stringify([{ clave: k, valor: valor }]) })
      .then(function (r) {
        // 4xx = la tabla lo rechazó (formato o tamaño): no se reintenta. 5xx o sin red: queda pendiente.
        if (r.ok || (r.status >= 400 && r.status < 500)) {
          const p = leerPendientes();
          if (p[k] !== undefined && p[k] === texto) { delete p[k]; guardarPendientes(p); }
          if (r.ok) estado = "conectado";
        } else { estado = "sin-conexion"; }
      })
      .catch(function () { estado = "sin-conexion"; })
      .then(function () { enviando--; mostrarEstado(); });
  }
  window.compartirCambio = function (k, v) {
    if (!seComparte(k)) return;
    const p = leerPendientes(); p[k] = v; guardarPendientes(p);
    if (v === null) vistos.delete(k); else vistos.add(k);
    enviar(k, v);
  };
  // Reenviar lo pendiente (por ejemplo, después de estar sin internet)
  function reenviarPendientes() {
    const p = leerPendientes();
    return Promise.all(Object.keys(p).map(function (k) { return enviar(k, p[k]); }));
  }

  // 2) Traer la tabla (completa o solo lo nuevo) y actualizar la pantalla si algo cambió
  function escribiendo() {
    const a = document.activeElement;
    if (typeof window.hayFormularioSinGuardar === "function" && window.hayFormularioSinGuardar()) return true;   // decisión 208
    return a && /^(INPUT|TEXTAREA|SELECT)$/.test(a.tagName) && a.type !== "checkbox" && a.type !== "radio";
  }
  function traer(primeraVez) {
    if (enviando > 0) return Promise.resolve();   // primero se terminan de enviar los cambios propios
    const completa = primeraVez || vueltas % 8 === 0 || !ultima;
    vueltas++;
    const url = base + "?select=clave,valor,actualizado" + (completa ? "" : "&actualizado=gt." + encodeURIComponent(ultima));
    return reenviarPendientes()
      .then(function () { return fetch(url, { headers: encabezados }); })
      .then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); })
      .then(function (filas) {
        estado = "conectado";
        const pend = leerPendientes();
        let cambio = false;
        const ahoraVistos = new Set();
        filas.forEach(function (f) {
          if (f.actualizado && (!ultima || f.actualizado > ultima)) ultima = f.actualizado;
          if (!seComparte(f.clave)) return;
          if (pend[f.clave] !== undefined) return;            // hay un cambio propio sin enviar: no se pisa
          if (!esValido(f.clave, f.valor)) return;            // fila con forma desconocida: se ignora
          if (f.valor === null) {
            if (leerLocal(f.clave) !== null) { escribirLocal(f.clave, null); cambio = true; }
            return;
          }
          ahoraVistos.add(f.clave);
          const texto = JSON.stringify(f.valor);
          if (leerLocal(f.clave) !== texto) { escribirLocal(f.clave, texto); cambio = true; }
        });
        if (completa) {
          // Lo que estaba en la tabla y ya no está (por ejemplo, después de "Volver a los datos de ejemplo"), también se quita aquí
          vistos.forEach(function (k) { if (!ahoraVistos.has(k) && pend[k] === undefined && leerLocal(k) !== null) { escribirLocal(k, null); cambio = true; } });
          vistos.clear();
        }
        ahoraVistos.forEach(function (k) { vistos.add(k); });
        // La primera vez se sube lo que este aparato ya tenía guardado y la tabla todavía no
        if (primeraVez) {
          try {
            Object.keys(localStorage).forEach(function (k) {
              if (seComparte(k) && !ahoraVistos.has(k)) window.compartirCambio(k, localStorage.getItem(k));
            });
          } catch (e) {}
        }
        if (cambio && typeof mostrar === "function" && !escribiendo()) mostrar();
      })
      .catch(function () { estado = "sin-conexion"; })
      .then(mostrarEstado);
  }

  // Para la portada de la demostración: dejar la tabla con los datos de ejemplo (función reiniciar_demo de tabla.sql)
  window.borrarDatosCompartidos = function () {
    return fetch(raiz + "rpc/reiniciar_demo", { method: "POST", headers: encabezados, body: "{}" })
      .then(function (r) { if (r.ok) { guardarPendientes({}); ultima = null; vueltas = 0; } return r.ok; });
  };

  function iniciar() { mostrarEstado(); traer(true); setInterval(function () { traer(false); }, 15000); }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", iniciar); else iniciar();
})();
