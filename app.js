/* app.js: muestra las pantallas y guarda lo que la persona marca.
   Pantallas (según lo que va después de # en la dirección):
   #inicio     -> número de Historia Clínica (también acepta el código de cirugía) o "Su siguiente paso"
   #plan       -> todo el plan, para marcar pasos
   #simple     -> vista simple para el acompañante (enviar por mensaje o compartir)
   #ayuda      -> el paciente llama o pide que lo llamen
   #enfermera  -> lista "necesita ayuda" */

const datos = {};               // aquí quedan los archivos JSON una vez leídos
const main = document.getElementById("contenido");

/* ---------- 1. Leer los datos (R8: archivos locales, sin servidor propio) ---------- */
const LISTAS_N231 = { tipo_via: "tipo_via_v1.0.0.csv", comuna: "comuna_v1.0.0.csv",
  region: "region_v1.0.0.csv", especialidad: "especialidad-subespecialidad_medica_v1.0.0.csv",
  tipo_identificador: "tipo_identificador_v1.0.0.csv" };

async function cargarDatos() {
  const leerJSON = function (n) { return fetch("datos/" + n).then(function (r) { return r.json(); }); };
  const leerTexto = function (n) { return fetch("datos/codigos_n231/" + n).then(function (r) { return r.text(); }); };
  let r;
  try {
    const [proc, pac, cam, est, det, ust] = await Promise.all([
      leerJSON("procedimientos.json"), leerJSON("pacientes_demo.json"),
      leerJSON("cambios_simulados.json"), leerJSON("establecimiento.json"), leerJSON("detalles_pasos.json"),
      leerJSON("textos_usted.json")
    ]);
    const csv = {};
    for (const clave in LISTAS_N231) csv[clave] = await leerTexto(LISTAS_N231[clave]);
    r = { procedimientos: proc, pacientes: pac, cambios: cam, establecimiento: est, detalles: det, usted: ust, codigos_n231: csv };
  } catch (e) {
    // Abierta con doble clic (sin servidor): el navegador no deja leer los archivos,
    // así que usamos la copia de datos/respaldo.js
    if (!window.DATOS_RESPALDO) throw e;
    r = window.DATOS_RESPALDO;
  }
  // R4: los textos oficiales usan "tú"; en pantalla se muestran tratando al paciente de "usted"
  const usted = (r.usted && r.usted.textos) || {};
  const aUsted = function (t) { return usted[t] || t; };
  datos.procedimientos = r.procedimientos.procedimientos.map(function (proc) {
    return Object.assign({}, proc, { pasos: proc.pasos.map(function (p) {
      return Object.assign({}, p, { titulo: aUsted(p.titulo), texto_simple: aUsted(p.texto_simple) });
    }) });
  });
  datos.cambios = r.cambios;
  datos.establecimiento = r.establecimiento;
  datos.detalles = (r.detalles && r.detalles.pasos) || {};
  datos.listas = {};
  for (const clave in LISTAS_N231) datos.listas[clave] = leerListaN231(r.codigos_n231[clave]);

  // Pacientes: los 3 de la demostración (con código de cirugía) y los 8 de la lista de la enfermera
  datos.pacientes = r.pacientes.pacientes.map(function (p) {
    return Object.assign({}, p, { id: p.paciente_id, codigo: p.codigo_cirugia });
  });
  r.pacientes.lista_enfermera.pacientes.forEach(function (p) {
    datos.pacientes.push(Object.assign({}, p, { id: p.paciente_id, codigo: null, deLista: true }));
  });
  datos.ahoraEnfermera = r.pacientes.lista_enfermera.ahora;
}

/* ---------- 2. Memoria del teléfono (localStorage) ---------- */
// Si el navegador no deja usar localStorage, se guarda solo mientras la página esté abierta
const memoria = {};
// Decisión 156 (Kathy: "un link especial para que las personas la prueben sin guardar sus datos"): en paciente.html
// (window.MODO_PRUEBA) todo se guarda solo en esta pestaña (sessionStorage), nunca en localStorage, y no se comparte.
const MODO_PRUEBA = window.MODO_PRUEBA === true;
function lugarGuardado() { return MODO_PRUEBA ? sessionStorage : localStorage; }
const almacen = {
  setItem: function (k, v) { try { lugarGuardado().setItem(k, v); } catch (e) { memoria[k] = v; } avisarCambio(k, v); },
  getItem: function (k) { try { return lugarGuardado().getItem(k); } catch (e) { return k in memoria ? memoria[k] : null; } },
  removeItem: function (k) { try { lugarGuardado().removeItem(k); } catch (e) { delete memoria[k]; } avisarCambio(k, null); }
};
// EXTRA opcional (carpeta extra-supabase/): si está activa, cada cambio también se comparte con la base de datos de la demostración.
// Sin esa carpeta o sin datos de conexión, no hace nada y la app funciona sin servidor (R8).
function avisarCambio(k, v) { if (!MODO_PRUEBA && window.compartirCambio) { try { window.compartirCambio(k, v); } catch (e) {} } }
function guardar(clave, valor) { almacen.setItem(clave, JSON.stringify(valor)); }
function recuperar(clave, siNoHay) {
  const v = almacen.getItem(clave);
  if (v === null) return siNoHay;
  // Decisión 122 (revisión de seguridad A2): un dato dañado o con otra forma (por ejemplo, una fila falsa en Supabase)
  // se ignora en vez de dejar la pantalla en blanco
  let valor;
  try { valor = JSON.parse(v); } catch (e) { return siNoHay; }
  return datoValido(clave, valor) ? valor : siNoHay;
}

// Forma que debe tener cada dato que se guarda por paciente (lo usa también extra-supabase/sincronizar.js)
const ES_TEXTO = function (x) { return typeof x === "string" && x.length <= 2000; };
const ES_FECHA = function (x) { return typeof x === "string" && x.length <= 40 && !isNaN(new Date(x).getTime()); };
const ES_OBJETO = function (x) { return x !== null && typeof x === "object" && !Array.isArray(x); };
function camposOk(o, tipos) {   // tipos: { campo: función }; los campos que faltan se aceptan, los que están deben tener la forma
  if (!ES_OBJETO(o)) return false;
  return Object.keys(tipos).every(function (c) { return o[c] === undefined || o[c] === null || tipos[c](o[c]); });
}
const FORMA_DATOS = [
  // el orden importa: los prefijos más largos primero
  ["llegada-por-", ES_TEXTO], ["llegada-", function (x) { return x === null || ES_FECHA(x); }],
  ["llamado-", ES_FECHA], ["verificado-", ES_FECHA], ["verif-quien-", function (x) { return x === "paciente" || x === "acompanante"; }], ["visto-enf-", ES_FECHA],
  ["nombre-", ES_TEXTO], ["telefono-", ES_TEXTO], ["nota-", ES_TEXTO],
  ["ac-despues-", function (x) { return typeof x === "boolean"; }],
  ["marcados-", function (x) { return Array.isArray(x) && x.length <= 50 && x.every(ES_TEXTO); }],
  ["obs-", function (x) { return Array.isArray(x) && x.length <= 100 && x.every(function (o) { return camposOk(o, { hora: ES_FECHA, texto: ES_TEXTO, resuelta: ES_FECHA, aviso: ES_TEXTO, respuesta: ES_TEXTO }); }); }],
  ["acompanante-", function (x) { return camposOk(x, { nombre: ES_TEXTO, parentesco: ES_TEXTO, telefono: ES_TEXTO }); }],
  ["ayuda-", function (x) { return camposOk(x, { hora: ES_FECHA, quien: ES_TEXTO, duda: ES_TEXTO }); }],
  ["ayuno-", function (x) { return camposOk(x, { estado: ES_TEXTO, hora: ES_FECHA }); }],   // decisión 133
  ["limpieza-", function (x) { return camposOk(x, { estado: ES_TEXTO, hora: ES_FECHA }); }],   // decisión 138
  ["motivo-medico-", function (x) { return camposOk(x, { texto: ES_TEXTO, medico: ES_TEXTO, hora: ES_FECHA }) && ES_TEXTO(x.texto); }],   // decisión 137
  ["atraso-", function (x) { return camposOk(x, { hora: ES_FECHA, min: function (n) { return typeof n === "number" && n >= 0 && n <= 1440; } }); }],
  ["bitacora-", function (x) { return Array.isArray(x) && x.length <= 300 && x.every(function (e) { return camposOk(e, { hora: ES_FECHA, texto: ES_TEXTO }) && ES_FECHA(e.hora) && ES_TEXTO(e.texto); }); }],
  ["cambio-", function (x) { return camposOk(x, { nuevo_inicio: ES_FECHA, motivo: ES_TEXTO, por: ES_TEXTO, desde: ES_TEXTO, confirmacion: ES_TEXTO, paciente_id: ES_TEXTO }) && ES_FECHA(x.nuevo_inicio); }],
  ["conf-ayuno-", function (x) { return camposOk(x, { quien: ES_TEXTO, nombre: ES_TEXTO, parentesco: ES_TEXTO, esta: ES_TEXTO, desde: ES_TEXTO, hora: ES_FECHA }); }],   // decisión 175
  ["conf-med-", function (x) { return camposOk(x, { quien: ES_TEXTO, nombre: ES_TEXTO, parentesco: ES_TEXTO, desde: ES_TEXTO, hora: ES_FECHA }); }],
  ["contacto-", function (x) { return camposOk(x, { estado: ES_TEXTO, hora: ES_FECHA }); }],
  ["no-se-realiza-", function (x) { return camposOk(x, { motivo: ES_TEXTO, detalle: ES_TEXTO, hora: ES_FECHA }); }],   // decisión 212
  ["ingreso-", function (x) { return camposOk(x, { estado: ES_TEXTO, motivo: ES_TEXTO, hora: ES_FECHA }); }],
  // Decisión 220: pasos muy importantes marcados más de 1 hora tarde ({ idPaso: { hora, estado: "pregunta" | "tarde" } })
  ["tarde-", function (x) { return ES_OBJETO(x) && Object.keys(x).length <= 50 && Object.keys(x).every(function (k) { return camposOk(x[k], { hora: ES_FECHA, estado: function (e) { return e === "pregunta" || e === "tarde"; } }) && ES_FECHA(x[k].hora); }); }],
  ["por-enf-", function (x) { return ES_OBJETO(x) && Object.keys(x).length <= 50 && Object.keys(x).every(function (k) { return camposOk(x[k], { detalle: ES_TEXTO, hora: ES_FECHA }); }); }]
];
function formaDe(clave) {
  for (let i = 0; i < FORMA_DATOS.length; i++) if (clave.indexOf(FORMA_DATOS[i][0]) === 0) return FORMA_DATOS[i];
  return null;
}
// Los datos de un paciente deben tener una clave conocida y la forma esperada; lo demás (preferencias del navegador) se acepta
function datoValido(clave, valor) {
  const forma = formaDe(clave);
  if (!forma) return true;
  if (!/-PAC-[0-9]{3,6}(-[A-Z0-9]{1,4})?$/.test(clave)) return false;
  return forma[1](valor);
}
// Para lo que llega de afuera (Supabase): solo claves de paciente conocidas, con la forma esperada y de tamaño razonable
function datoCompartidoValido(clave, valor) {
  return !!formaDe(clave) && datoValido(clave, valor) && JSON.stringify(valor).length <= 8000;
}

// Hora "actual". En modo demostración se puede fijar (por ejemplo 11-01-2027 09:00 para CA7)
function ahora() {
  const fija = recuperar("ahora-demo", null);
  return fija ? new Date(fija) : new Date();
}

/* ---------- 3. Juntar todo lo de un paciente ---------- */
// Acepta el código escrito de muchas formas: "CIR-4821", "cir-4821", "cir4821", "CIR 4821" o "4821".
// También acepta el número de paciente (PAC-061).
function normalizarCodigo(texto) {
  return String(texto || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}
// Decisión 122 (revisión de seguridad A6): el código se compara EXACTO. Si se escribe solo el número, se compara
// solo con el número de Historia Clínica (la pantalla muestra "PAC-" fijo). Antes "4821" también coincidía con
// CIR-4821 y la app abría al primero que encontraba, que podía ser otro paciente.
function coincideCodigo(p, limpio) {
  if (/^[0-9]+$/.test(limpio)) {
    const n = Number(limpio);
    return /^PAC[0-9]+$/.test(normalizarCodigo(p.id)) && Number(normalizarCodigo(p.id).slice(3)) === n;
  }
  return [p.codigo, p.id].filter(Boolean).some(function (c) { return normalizarCodigo(c) === limpio; });
}
// E. Búsqueda de enfermería: acepta cualquier paciente (también los de la lista).
// Decisión 142 (Kathy): solo por el código del paciente (PAC-063 o 063), no por el código de cirugía.
function buscarParaEnfermeria(texto) {
  const limpio = normalizarCodigo(texto);
  if (!limpio) return null;
  const numero = /^PAC[0-9]+$/.test(limpio) ? limpio.slice(3) : limpio;
  if (!/^[0-9]+$/.test(numero)) return null;
  return datos.pacientes.find(function (p) { return coincideCodigo(p, numero); }) || null;
}

function buscarPaciente(codigo) {
  const limpio = normalizarCodigo(codigo);
  if (!limpio) return null;
  return datos.pacientes.find(function (p) {
    if (!p.codigo) return false;                      // los de la lista de enfermería no entran a la guía
    return coincideCodigo(p, limpio);
  }) || null;
}
function pacientePorId(id) {
  return datos.pacientes.find(function (p) { return p.id === id; }) || null;
}

function estadoPaciente(paciente) {
  const procedimiento = datos.procedimientos.find(function (p) { return p.procedimiento_id === paciente.procedimiento_id; });
  const marcados = recuperar("marcados-" + paciente.id, marcadosIniciales(paciente));
  const fechaOriginal = fechaDesdeISO(paciente.inicio);
  const cambio = recuperar("cambio-" + paciente.id, null);
  const fechaCirugia = cambio ? fechaDesdeISO(cambio.nuevo_inicio) : fechaOriginal;

  const planOriginal = armarPlan(procedimiento, fechaOriginal, marcados);
  const planActual = armarPlan(procedimiento, fechaCirugia, marcados);
  const plan = cambio ? compararPlanes(planOriginal, planActual) : planActual;

  return { paciente, procedimiento, marcados, fechaOriginal, fechaCirugia, cambio, plan };
}

// Decisión 87 (Kathy): las dos vistas se retroalimentan. Lo que marca enfermería queda registrado para mostrárselo al paciente.
// clave: por-enf-<id> = { <idPaso>: { detalle, hora } }. Simulado: ambas vistas comparten el almacenamiento del mismo navegador.
function registrarPorEnfermeria(idPaciente, idPaso, detalle) {
  const m = recuperar("por-enf-" + idPaciente, {});
  m[idPaso] = { detalle: detalle, hora: ahora().toISOString() };
  guardar("por-enf-" + idPaciente, m);
  quitarTarde(idPaciente, idPaso);   // decisión 220: enfermería ya confirmó por teléfono
}
// Decisión 220 (revisión del paciente como jurado, falla 1): si el paciente marca un paso muy importante más de 1 hora
// después de su hora, la guía pregunta "¿Desde cuándo?". Mientras no diga "Desde la hora indicada", o si dice
// "Después, o no recuerdo", enfermería sigue viendo la alerta ("Lo marcó tarde: confirmar desde cuándo").
// No cambia los datos de ejemplo ni la regla R7 (CA7 queda igual): es una clave aparte, tarde-<id>.
const UNA_HORA = 3600000;
function marcaTardia(paso, momento) { return !!paso && paso.critico && !esLlegada(paso) && momento - paso.fecha > UNA_HORA; }
function quitarTarde(idPaciente, idPaso) {
  const t = recuperar("tarde-" + idPaciente, null);
  if (t && t[idPaso]) { delete t[idPaso]; if (Object.keys(t).length) guardar("tarde-" + idPaciente, t); else almacen.removeItem("tarde-" + idPaciente); }
}
function ponerTarde(idPaciente, idPaso, estado) {
  const t = recuperar("tarde-" + idPaciente, {});
  t[idPaso] = { hora: (t[idPaso] && t[idPaso].hora) || ahora().toISOString(), estado: estado };
  guardar("tarde-" + idPaciente, t);
}
function pasosMarcadosTarde(est) {
  const t = recuperar("tarde-" + est.paciente.id, {});
  return est.plan.filter(function (p) { return p.hecho && t[p.id]; }).map(function (p) { return Object.assign({}, p, { marcadoTarde: t[p.id] }); });
}
// Lo que ve el paciente: la pregunta (con dos botones) o, si ya respondió "Después", que enfermería le llamará
function preguntaTardeHTML(est, soloPaso) {
  return pasosMarcadosTarde(est).filter(function (p) { return !soloPaso || p.id === soloPaso; }).map(function (p) {
    const id = esc(p.id);
    if (p.marcadoTarde.estado === "tarde") {
      return '<p class="recordatorio-corto tarde-nota" id="tarde-nota-' + id + '" tabindex="-1"><strong>' + esc(p.titulo) + ":</strong> usted avisó que lo hizo después de la hora indicada, o que no recuerda. Enfermería le llamará para confirmar.</p>";
    }
    return '<div class="recordatorio pregunta-tarde" id="pregunta-tarde-' + id + '" tabindex="-1" role="group" aria-labelledby="pregunta-tarde-t-' + id + '">' +
      '<p id="pregunta-tarde-t-' + id + '"><strong>Marcó «' + esc(p.titulo) + '». ¿Desde cuándo lo hizo?</strong></p>' +
      "<p>La hora indicada era: " + esc(horaClara(p.cuando.charAt(0).toLowerCase() + p.cuando.slice(1))) + ".</p>" +
      '<div class="botones"><button type="button" data-tarde="a-tiempo" data-tarde-paso="' + id + '">Desde la hora indicada</button>' +
      '<button type="button" class="secundario" data-tarde="despues" data-tarde-paso="' + id + '">Después, o no recuerdo</button></div></div>';
  }).join("");
}
function lineaTardeHTML(f) {
  return f.marcadoTarde ? '<li class="tarde-enf"><strong>Lo marcó tarde: confirmar desde cuándo.</strong> El paciente lo marcó el ' + fechaCorta(new Date(f.marcadoTarde.hora)) +
    (f.marcadoTarde.estado === "tarde" ? " y dijo que lo hizo después de la hora indicada, o que no recuerda." : " y no ha dicho desde cuándo.") + "</li>" : "";
}
function marcarPaso(idPaciente, idPaso, hecho) {
  const paciente = pacientePorId(idPaciente);
  if (!hecho) { const m = recuperar("por-enf-" + idPaciente, null); if (m && m[idPaso]) { delete m[idPaso]; guardar("por-enf-" + idPaciente, m); } quitarTarde(idPaciente, idPaso); }
  let marcados = recuperar("marcados-" + idPaciente, marcadosIniciales(paciente));
  marcados = marcados.filter(function (id) { return id !== idPaso; });
  if (hecho) marcados.push(idPaso);
  guardar("marcados-" + idPaciente, marcados);
  // Si el paso es "Llegar al centro" y hoy es la intervención, marcarlo es avisar a enfermería que llegó (decisión de Kathy)
  const est = estadoPaciente(paciente);
  const paso = est.plan.find(function (x) { return x.id === idPaso; });
  if (paso && paso.titulo === "Llegar al centro" && mismoDia(est.fechaCirugia, ahora())) {
    if (hecho && !recuperar("llegada-" + idPaciente, null)) { guardar("llegada-" + idPaciente, ahora().toISOString()); guardar("llegada-por-" + idPaciente, ""); }
    if (!hecho) guardar("llegada-" + idPaciente, null);
  }
}

// Paso "Llegar al centro" de un plan (o null)
function pasoLlegada(plan) {
  return plan.find(function (x) { return x.titulo === "Llegar al centro"; }) || null;
}

// "¿Llegará más tarde?": el paciente avisa cuánto se va a atrasar (extra pedido por Kathy). Solo el día de la intervención y antes de llegar.
const OPCIONES_ATRASO = [[15, "Unos 15 minutos"], [30, "Unos 30 minutos"], [60, "1 hora o más"]];
function textoAtraso(min) { return min >= 60 ? "1 hora o más" : "unos " + min + " minutos"; }
function atrasoHTML(est) {
  const at = recuperar("atraso-" + est.paciente.id, null);
  return '<div class="atraso" role="group" aria-labelledby="titulo-atraso"><h3 id="titulo-atraso">¿Llegará más tarde de la hora?</h3>' +
    (at ? '<p class="confirmado" id="atraso-ok"><strong>✔ Usted avisó</strong> a las ' + horaHoras(new Date(at.hora)) +
      " que llegará " + textoAtraso(at.min) + " tarde. Enfermería ya sabe. Si cambia, avise de nuevo.</p>"
      : "<p>Toque cuánto se va a atrasar. Le avisaremos a enfermería.</p>") +
    '<div class="botones-atraso">' + OPCIONES_ATRASO.map(function (o) {
      return '<button type="button" class="secundario" data-atraso="' + o[0] + '"' + (at && at.min === o[0] ? ' aria-pressed="true"' : ' aria-pressed="false"') + ">" + o[1] + "</button>"; }).join("") +
    "</div></div>";
}

/* ---------- 4. Ayudas para escribir HTML ---------- */
// Evita que un texto de los datos se interprete como código
function esc(t) {
  return String(t).replace(/[&<>"']/g, function (c) {
    return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c];
  });
}
// Decisión 224 (Kathy, después de una prueba con una persona mayor: "procedimiento" o "intervención" no se entienden,
// "buscar una palabra más amigable o entendible"). La guía del paciente y del acompañante nombra lo que le van a hacer
// con la palabra de cada caso: "cirugía" o "examen". Enfermería y los nombres oficiales de procedimientos.json no cambian.
// Para usar otra palabra basta cambiar este lugar (y cuidar si la palabra es femenina o masculina).
const PROCEDIMIENTOS_EXAMEN = ["PROC-03", "PROC-06"];   // colonoscopía y biopsia con sedación se dicen "examen"
function palabraPaciente(x) {   // x = el estado del paciente, el paciente o nada (cuando todavía no se sabe quién es)
  const id = x ? (x.procedimiento ? x.procedimiento.procedimiento_id : x.procedimiento_id) : "";
  // Decisión 230 (Kathy: "cambia la palabra intervención por dónde me van a operar"): la pregunta del lugar dice
  // "¿Dónde me van a operar?"; en un examen (colonoscopía) no hay operación y dice "¿Dónde me harán el examen?"
  if (!id) return { n: "cirugía o examen", Nombre: "Cirugía o examen", su: "su cirugía o examen", la: "la cirugía o el examen", dela: "de la cirugía o del examen", ala: "a la cirugía o al examen", donde: "¿Dónde será mi cirugía o examen?" };
  return PROCEDIMIENTOS_EXAMEN.indexOf(id) !== -1
    ? { n: "examen", Nombre: "Examen", su: "su examen", la: "el examen", dela: "del examen", ala: "al examen", donde: "¿Dónde me harán el examen?" }
    : { n: "cirugía", Nombre: "Cirugía", su: "su cirugía", la: "la cirugía", dela: "de la cirugía", ala: "a la cirugía", donde: "¿Dónde me van a operar?" };
}
// Decisión 225: cada palabra de un nombre parte con mayúscula ("maría josé pérez-soto" → "María José Pérez-Soto").
// Solo cambia la primera letra; el resto queda como se escribió. Lo que va entre paréntesis no se toca
// (así "Rosa (acompañante ficticia)", de los datos de ejemplo, queda igual)
function nombreConMayusculas(texto) {
  return String(texto).split(/(\([^)]*\))/).map(function (parte) {
    if (parte.charAt(0) === "(") return parte;
    return parte.replace(/(^|[\s\-'’])(\p{Ll})/gu, function (m, antes, letra) { return antes + letra.toLocaleUpperCase("es"); });
  }).join("");
}
// Decisión 254 (Kathy: "que escriba automáticamente la primera letra en mayúscula"): en el parentesco solo la primera
// letra del campo va en mayúscula ("esposo" → "Esposo"); el resto queda como se escribió
function primeraMayuscula(texto) {
  return String(texto).replace(/^(\s*)(\p{Ll})/u, function (m, antes, letra) { return antes + letra.toLocaleUpperCase("es"); });
}
function palabraActual() {   // la del paciente que está usando la guía
  return palabraPaciente(buscarPaciente(recuperar("paciente", null)));
}
// Los textos de datos/detalles_pasos.json sirven para todos los procedimientos: aquí se dicen con la palabra de cada caso
function conPalabra(texto, est) {
  const w = palabraPaciente(est);
  // Decisión 242: "de" y "a" se contraen con "el" ("del examen", "al examen"), nunca "de el examen"
  return String(texto)
    .replace(/(^|[^\p{L}])([Dd]e|[Aa]) la intervención/gu, function (t, antes, prep) {
      const f = prep.toLowerCase() === "de" ? w.dela : w.ala;
      return antes + (prep.charAt(0) === prep.charAt(0).toUpperCase() ? f.charAt(0).toUpperCase() + f.slice(1) : f);
    })
    .replace(/la intervención/g, w.la).replace(/su procedimiento/g, w.su);
}
// R4: frase corta que explica por qué un paso es muy importante
function avisoCritico(est) {
  return "Este paso es clave para que " + palabraPaciente(est).su + " se pueda hacer el día indicado. Si tiene dudas, pida ayuda.";
}

function textoCirugia(fecha) {
  return "El " + formatoDiaCompleto(fecha) + ", a las " + horaHoras(fecha);
}
// En medio de una frase: "el jueves…, a las 7:00 AM" (sin pasar AM a minúscula, decisión 249)
function textoCirugiaMin(fecha) {
  return "el " + formatoDiaCompleto(fecha) + ", a las " + horaHoras(fecha);
}
// Decisión 234 (Kathy, prueba con una persona mayor: "debe decir desde las 19 horas") y decisión 237 (Kathy: "debe decir
// horas y especificar el horario a. m. o p. m."): en la guía del paciente cada hora dice "horas" y, entre paréntesis,
// la hora con a. m. o p. m.: "07:00 horas (7:00 a. m.)", "19:00 horas (7:00 p. m.)". Las 12:00 y las 00:00 dicen
// "mediodía" y "medianoche", sin ambigüedad. La hora no cambia: se sigue calculando desde la cirugía o el examen (R1).
// Decisión 249 (Kathy: "debe ser 5:30 AM, no colocarle entre paréntesis, más específico"; antes, decisiones 234 y 237,
// "07:00 horas (7:00 a. m.)"): en la guía del paciente, el WhatsApp y la voz, la hora va una sola vez, con AM o PM.
// Las 12:00 y las 00:00 se dicen con palabras para que no haya duda. Enfermería sigue con "07:00 horas".
// La hora es la misma de R1 (CA1: 00:30 del 12 de enero = 12:30 AM del 12 de enero); logica.js no cambia.
function momentoDelDia(h, m) {
  if (m === 0 && h === 12) return "12:00 del mediodía";
  if (m === 0 && h === 0) return "12:00 de la medianoche";
  // Con espacio que no se corta, para que "AM" no quede solo en otra línea
  return (h % 12 === 0 ? 12 : h % 12) + ":" + String(m).padStart(2, "0") + (h < 12 ? "\u00a0AM" : "\u00a0PM");
}
function horaHoras(fecha) {   // "7:00 AM"
  return momentoDelDia(fecha.getHours(), fecha.getMinutes());
}
// "Desde las 00:30 del 12 de enero de 2027" → "Desde las 12:30 AM del 12 de enero de 2027"
function horaClara(texto) {
  return String(texto).replace(/(las )(\d{2}):(\d{2})(?! horas)/, function (t, las, h, m) {
    return las + momentoDelDia(Number(h), Number(m));
  });
}
// Decisión 235 (misma prueba): si una hora cambió, la nueva va primero y grande; la anterior, abajo y más chica,
// con "ya no vale" (CA3 y R3 siguen mostrando las dos)
function antesChicoHTML(texto) {
  return '<p class="antes-chico"><del>Antes: ' + esc(horaClara(texto)) + "</del>. Esa hora ya no vale.</p>";
}
// Decisión 236 (Kathy: "falta una conclusión: como ya terminó sus pasos, espere a que sea atendido"): cuando todos los
// pasos están marcados, la guía lo dice en Inicio y en Pasos, y el lector de pantalla lo anuncia al marcar el último.
// No sale si la cirugía o el examen no se realizó o se suspendió.
function textoTermino(est) {
  if (!est.plan.length || est.plan.some(function (p) { return !p.hecho; }) || intervencionNoRealizada(est)) return "";
  const llego = recuperar("llegada-" + est.paciente.id, null) || recuperar("ingreso-" + est.paciente.id, null);
  if (llego || mismoDia(est.fechaCirugia, ahora())) return "Ya terminó todos sus pasos. Espere en la sala: enfermería le va a llamar.";
  const llegada = est.plan.find(esLlegada);
  const f = llegada ? llegada.fecha : est.fechaCirugia;
  return "Ya terminó su preparación. Le esperamos el " + formatoDiaCompleto(f) + ", a las " + horaHoras(f) + ", " + lugarLargo() + ".";
}
function terminoHTML(est) {
  const t = textoTermino(est);
  return t ? '<section class="tarjeta principal termino" aria-labelledby="titulo-termino"><h2 id="titulo-termino">¡Listo!</h2><p>' + esc(t) + "</p></section>" : "";
}

function decir(mensaje) {   // lo lee el lector de pantalla
  const zona = document.getElementById("aviso-voz");
  zona.textContent = "";
  setTimeout(function () { zona.textContent = mensaje; }, 50);
}

// Dirección del centro armada con los códigos de la Norma Técnica N°231 (establecimiento.json + codigos_n231/)
function lugarHTML() {
  const e = datos.establecimiento;
  const d = direccionN231(e.direccion, datos.listas);
  return "<p><strong>Dónde:</strong> " + esc(e.nombre) + "<br>" + esc(d.calle) + ", " + esc(d.comuna) +
    "<br>Región " + esc(d.region) + "<br>" + esc(e.recepcion) + "</p>";
}

// Decisión 248 (Kathy): el menú dice "Mi plan" (antes "Pasos") y el botón "Volver a mi plan" (antes "Volver a mis pasos").
// Decisión 232 y 239 (Kathy: "en cada pestaña debería aparecer volver a mis pasos"): en Inicio (abajo), Acompañante y
// Pedir ayuda. Quien abre el enlace del plan como acompañante ve "Ver los pasos"
function volverPasosHTML() {
  return '<p><a class="boton ancho secundario volver-pasos" id="volver-pasos" href="#plan">' + (entroComoAcompanante() ? "Ver los pasos" : "Volver a mi plan") + "</a></p>";
}
// Decisión 240: si la guía se abrió con el enlace del plan (el que llega por WhatsApp), quien la ve es el acompañante
function entroComoAcompanante() {
  try { return sessionStorage.getItem("entro-como-acompanante") === "1"; } catch (e) { return false; }
}
try {
  if (new URLSearchParams(location.search).get("codigo") && location.hash === "#simple" && !localStorage.getItem("paciente")) sessionStorage.setItem("entro-como-acompanante", "1");
} catch (e) {}
function fechaCortaPaciente(fecha) {
  const d = formatoDiaCompleto(fecha);
  return d.charAt(0).toUpperCase() + d.slice(1) + ", " + horaHoras(fecha);
}
function lugarCorto() {   // "En Centro Médico Aurora Providencia (ficticio), piso 1" (en minúscula si sigue a la fecha)
  const e = datos.establecimiento;
  const piso = String(e.recepcion || "").split(",")[0].trim();
  return "en " + e.nombre + (piso ? ", " + piso.charAt(0).toLowerCase() + piso.slice(1) : "");
}
// Decisión 250 (Kathy: "acá tienes que colocar además el centro… con la dirección, presentarse en primer piso"):
// en "Todo mi plan" y en "¡Listo!" la fecha va con el centro, la dirección y dónde presentarse
function lugarLargo() {   // "en Centro Médico Aurora Providencia (ficticio), Avenida Ficticia 1234, Providencia. Preséntese en el piso 1, mesón de admisión"
  const e = datos.establecimiento;
  const d = direccionN231(e.direccion, datos.listas);
  const rec = String(e.recepcion || "");
  return "en " + e.nombre + ", " + d.calle + ", " + d.comuna + (rec ? ". Preséntese en el " + rec.charAt(0).toLowerCase() + rec.slice(1) : "");
}
function procedimientoHTML(est) {
  const esp = datos.listas.especialidad[String(est.procedimiento.especialidad_codigo)];
  return "<p><strong>" + palabraPaciente(est).Nombre + ":</strong> " + esc(est.procedimiento.nombre) + (esp ? " (" + esc(esp) + ")" : "") + "</p>";
}

// Datos del acompañante: los del archivo, más lo que el paciente escriba en "Mi acompañante"
function acompanante(p) {
  // Decisión 152: con el enlace de pacientes es como la primera vez de verdad: el acompañante de ejemplo no viene escrito
  const base = soloPaciente() ? {} : (p.acompanante || {});
  const propio = recuperar("acompanante-" + p.id, {});
  return { nombre: propio.nombre || base.nombre || "", parentesco: propio.parentesco || base.parentesco || "", telefono: propio.telefono || "" };
}
function nombreAcompanante(p) {
  const a = acompanante(p);
  if (!a.nombre) return "";
  return esc(a.nombre) + (a.parentesco ? ", " + esc(a.parentesco) : "") +
    (a.telefono ? ' · <a href="tel:' + esc(a.telefono) + '">' + esc(a.telefono) + "</a>" : "");
}

// Decisión 119 (Kathy): compartir el plan con un solo toque, pensando en personas mayores.
// Sin servidor la app no puede mandar un SMS sola: este botón abre la app Mensajes del teléfono con el número
// del acompañante y el texto ya escritos (enlace "sms:", norma IETF RFC 5724); el paciente solo toca Enviar.
function textoPlanSMS(est) {
  const nombre = recuperar("nombre-" + est.paciente.id, "");
  const ac = acompanante(est.paciente);
  const d = direccionN231(datos.establecimiento.direccion, datos.listas);
  const pendientes = est.plan.filter(function (p) { return !p.hecho; });
  // Decisión 155: con el enlace de pacientes, el mensaje avisa que es una prueba (para no asustar a un familiar real)
  let t = (soloPaciente() ? "ESTO ES UNA PRUEBA de una app, los datos son inventados.\n" : "") +
    "Hola" + (ac.nombre ? " " + ac.nombre : "") + ". " + (nombre ? "Soy " + nombre + ". " : "") +
    "Este es mi plan para " + palabraPaciente(est).la + ": " + est.procedimiento.nombre + ", " + textoCirugiaMin(est.fechaCirugia) + ".\n" +
    "Lugar: " + datos.establecimiento.nombre + ", " + d.calle + ", " + d.comuna + ".\n";
  // Decisión 159: si cambió la fecha u hora, el mensaje lo dice al comienzo, con el antes y el ahora
  if (est.fechaOriginal && est.fechaOriginal.getTime() !== est.fechaCirugia.getTime()) {
    const mismoDiaMsg = est.fechaOriginal.toDateString() === est.fechaCirugia.toDateString();
    t = t.replace("Hola", "⚠️ CAMBIÓ LA " + (mismoDiaMsg ? "HORA" : "FECHA") + " DE MI " + palabraPaciente(est).n.toUpperCase() + ". Ahora es " + textoCirugiaMin(est.fechaCirugia) +
      ". Antes era " + textoCirugiaMin(est.fechaOriginal) + ".\nHola");
  }
  // Decisión 158 (Kathy: "debería mandar la preparación completa y lo que está realizado y lo que no"): el mensaje lleva el plan completo,
  // en orden, marcando qué está realizado y qué está pendiente, para que el acompañante vea toda la preparación.
  t += "Mi preparación completa (" + (est.plan.length - pendientes.length) + " de " + est.plan.length + " pasos realizados):\n" +
    est.plan.map(function (p) { return (p.hecho ? "✔ Realizado: " : "○ Pendiente: ") + horaClara(p.cuando) + ": " + p.titulo; }).join("\n");
  if (!pendientes.length) t += "\nYa hice todos los pasos.";
  // El enlace al plan solo sirve si la app está publicada en internet (no al abrirla con doble clic)
  if (/^https?:$/.test(location.protocol)) {
    t += "\nVer el plan completo: " + enlacePlan(est);
  }
  return t;
}
function enviarPlanHTML(est) {
  const ac = acompanante(est.paciente);
  // Decisión 153 (Kathy: "dejar compartir solo por WhatsApp porque es lo más fácil... la mayoría lo usa"): WhatsApp es el botón principal.
  // Decisión 231 (Kathy: "elimina compartir de otra forma"): ya no hay otra opción. Si el acompañante no tiene teléfono
  // o tiene un fijo, el botón abre WhatsApp sin número y la persona elige a quién enviarlo.
  const texto = esc(encodeURIComponent(textoPlanSMS(est)));
  const nota = '<span class="solo-lector"> (se abre en otra ventana)</span></a>';
  const celular = ac.telefono && tipoTelefono(ac.telefono) !== "fijo";
  if (!celular) {
    const antes = !ac.telefono
      ? '<p class="ayuda">Si registra el celular de su acompañante en <a href="#simple">Acompañante</a>, el botón le enviará el plan directamente.</p>'
      : '<p class="ayuda">El teléfono de su acompañante es fijo, y WhatsApp necesita un celular.</p>';
    // Enlace oficial "clic para chatear" de WhatsApp sin número: https://wa.me/?text=<texto> (se elige el contacto en WhatsApp)
    return antes + '<a class="boton ancho whatsapp" id="enviar-whatsapp" target="_blank" rel="noopener" href="https://wa.me/?text=' + texto +
      '"><span aria-hidden="true">💬</span> Enviar mi plan por WhatsApp' + nota +
      '<p class="ayuda">Se abrirá WhatsApp con su plan ya escrito. Elija a quién enviarlo y toque Enviar.</p>';
  }
  const numero = ac.telefono.replace(/[^\d]/g, "");
  // Enlace oficial "clic para chatear" de WhatsApp (decisión 148): https://wa.me/<número internacional sin +>?text=<texto>
  return '<a class="boton ancho whatsapp" id="enviar-whatsapp" target="_blank" rel="noopener" href="https://wa.me/' + esc(numero) +
    "?text=" + texto + '"><span aria-hidden="true">💬</span> Enviar mi plan a ' + esc(ac.nombre || "mi acompañante") + ' por WhatsApp' + nota +
    '<p class="ayuda">Se abrirá WhatsApp con su plan ya escrito. Solo toque Enviar.</p>';
}

// "¿Cómo lo hago?": explicación breve de un paso (datos/detalles_pasos.json)
function detalleHTML(paso, idPaciente, est) {
  const d = datos.detalles[paso.id];
  if (!d || !d.como || !d.como.length) return "";
  let html = '<details class="como"><summary>¿Cómo lo hago?</summary>' +
    (d.lista ? "<p>Lleve:</p>" : "") + "<ul>" +
    d.como.map(function (t) { return "<li>" + esc(conPalabra(t, est)) + "</li>"; }).join("") + "</ul>";
  if (d.anotar) {
    const idCampo = "nota-" + paso.id + "-" + Math.random().toString(36).slice(2, 6);
    html += '<form class="form-nota" data-nota="' + esc(paso.id) + '"><label for="' + idCampo + '">' + esc(d.anotar) + "</label>" +
      '<input type="text" id="' + idCampo + '" value="' + esc(recuperar("nota-" + idPaciente + "-" + paso.id, "")) + '">' +
      '<p><button type="submit" class="secundario">Guardar</button></p></form>';
  }
  return html + "</details>";
}

// Ícono decorativo del paso (el lector de pantalla lo salta) y "por qué es importante"
function iconoHTML(paso) {
  const d = datos.detalles[paso.id];
  return d && d.icono ? '<span class="icono" aria-hidden="true">' + d.icono + "</span> " : "";
}
function porQueHTML(paso) {
  const d = datos.detalles[paso.id];
  return d && d.por_que ? '<p class="por-que"><strong>¿Por qué es importante?</strong> ' + esc(d.por_que) + "</p>" : "";
}

// Decisión 80: teléfono de celular con "+56 9" ya escrito; la persona solo escribe los 8 números que siguen.
// Decisión 88: también se puede elegir "Teléfono fijo": "+56" ya escrito y 9 números con el código de área
// (Subtel: desde el 6 de febrero de 2016 siempre se marcan 9 dígitos; ejemplo de Santiago 2 2421 3146).
// Un teléfono ya guardado es fijo si, sin el +56, tiene 9 números y no empieza con 9
function tipoTelefono(valor) {
  let d = String(valor || "").replace(/\D/g, "");
  if (d.length === 11 && d.indexOf("56") === 0) d = d.slice(2);
  return d.length === 9 && d.charAt(0) !== "9" ? "fijo" : "celular";
}
function telefonoCompleto(d) { return "+56 9 " + d.slice(0, 4) + " " + d.slice(4); }
function fijoCompleto(d) {
  return d.charAt(0) === "2" ? "+56 2 " + d.slice(1, 5) + " " + d.slice(5) : "+56 " + d.slice(0, 2) + " " + d.slice(2, 5) + " " + d.slice(5);
}
// Decisión 228 (Kathy, después de la prueba con una persona mayor: "el teléfono debería ser solo un ítem, sacar opciones"
// y "debe decir escriba el teléfono del acompañante"): un solo campo, sin elegir "Celular" o "Teléfono fijo".
// Ya escrito "+56"; la persona escribe sus 9 números y la app reconoce sola si es celular (parte con 9) o fijo
// (código de área del 2 al 8). Si escribe solo 8 números, se entiende que es un celular sin el 9 (como pedía antes la app).
// También acepta el número pegado con +56 o con el 0 antiguo de los fijos.
function digitosTelefono(valor) {
  let d = String(valor || "").replace(/\D/g, "");
  if (d.length === 11 && d.indexOf("56") === 0) d = d.slice(2);
  else if (d.length === 10 && d.charAt(0) === "0") d = d.slice(1);
  return d;   // decisión 241: ya no se agrega el 9 a un número de 8 (se pide escribir los 9)
}
// Lee el campo: "" si está vacío, null si el número no es válido, o el teléfono completo
function leerTelefono(campo) {
  const d = digitosTelefono(campo.value);
  if (!d) return "";
  if (d.length !== 9) return null;
  if (d.charAt(0) === "9") return telefonoCompleto(d.slice(1));
  return /^[2-8]/.test(d) ? fijoCompleto(d) : null;
}
function mensajeTelefono(campo) {
  const d = digitosTelefono(campo && campo.value);
  // Decisión 254 (Kathy: "eliminar el teléfono de ejemplo"): los avisos dicen qué corregir, sin número de ejemplo
  if (d.length === 8) return "Falta un número: el teléfono debe tener 9 números.";
  return "Revise el número: debe tener 9 números.";
}
// El número guardado se muestra sin el +56, que ya está escrito al lado
function telefonoSinPais(valor) {
  const d = digitosTelefono(valor);
  if (d.length !== 9) return d;
  return d.charAt(0) === "9" ? "9 " + d.slice(1, 5) + " " + d.slice(5) : (d.charAt(0) === "2" ? "2 " + d.slice(1, 5) + " " + d.slice(5) : d.slice(0, 2) + " " + d.slice(2, 5) + " " + d.slice(5));
}
// Decisión 254 (Kathy: "solamente coloca que escriba el teléfono y que acepte solamente números"): sin texto de ayuda
// ni número de ejemplo; el +56 sigue a la vista y el campo acepta solo números (decisión 241)
function campoTelefonoHTML(idCampo, etiqueta, ayudaExtra, valor) {
  return '<div class="telefono"><label for="' + idCampo + '">' + etiqueta + "</label>" +
    (ayudaExtra ? '<p class="ayuda" id="' + idCampo + '-ayuda">' + ayudaExtra + "</p>" : "") +
    '<div class="tel-grupo"><span class="prefijo" aria-hidden="true">+56</span>' +
    '<input type="tel" inputmode="numeric" class="solo-numeros" id="' + idCampo + '"' + (ayudaExtra ? ' aria-describedby="' + idCampo + '-ayuda"' : "") + ' autocomplete="off" value="' +
    esc(telefonoSinPais(valor)) + '"></div></div>';
}

// Decisión 79: si la hora del paso cae de madrugada (00:00 a 05:59), se avisa que se puede marcar antes de acostarse.
// La hora oficial no cambia (R1 y CA1); solo se ayuda a marcarlo a tiempo.
// Decisión 244 (Kathy: "eso queda para el ayuno… cuando tiene que llegar temprano… eso no debería aparecer"):
// el aviso sale solo en "Última comida" (el ayuno), no en la llegada, la ropa ni el acompañante
function madrugadaHTML(paso) {
  if (paso.hecho || paso.fecha <= ahora() || !esAyuno(paso)) return "";
  const h = paso.fecha.getHours();
  if (h >= 6) return "";
  return '<p class="madrugada"><span aria-hidden="true">🌙</span> Esta hora es de madrugada. Puede marcarlo antes, al acostarse.</p>';
}

// "¿Por qué es importante?" plegado: junta el aviso de paso clave y la explicación, para que el paso quepa en la pantalla
function porQueCortoHTML(paso, est) {
  const d = datos.detalles[paso.id];
  if (!paso.critico && !(d && d.por_que)) return "";
  return '<details class="como"><summary>¿Por qué es importante?</summary>' +
    (paso.critico ? '<p class="aviso-critico">' + avisoCritico(est) + "</p>" : "") +
    (d && d.por_que ? "<p>" + esc(conPalabra(d.por_que, est)) + "</p>" : "") + "</details>";
}

function notaHTML(paso, idPaciente) {
  const nota = recuperar("nota-" + idPaciente + "-" + paso.id, "");
  return nota ? '<p class="nota"><strong>Su anotación:</strong> ' + esc(nota) + "</p>" : "";
}

// Felicitación al marcar un paso: no bloquea, no mueve el foco y el lector de pantalla la lee
function mostrarAplauso() {
  const pac = buscarPaciente(recuperar("paciente", null));
  const termino = pac ? textoTermino(estadoPaciente(pac)) : "";
  if (termino) { decir("¡Listo! " + termino); return; }   // decisión 236: la tarjeta "¡Listo!" ya está en pantalla
  const MENSAJE_APLAUSO = "¡Bien hecho! Está más cerca de " + palabraActual().su + ". Su equipo le espera.";
  const h1 = main.querySelector("h1");
  if (!h1) return;
  const caja = document.createElement("div");
  caja.className = "aplauso";
  caja.innerHTML = '<span class="aplauso-manos" aria-hidden="true">👏</span> <strong>' + MENSAJE_APLAUSO + "</strong>";
  h1.insertAdjacentElement("afterend", caja);
  decir(MENSAJE_APLAUSO);
}

/* ---------- 5. Pantallas ---------- */

// 5a. Ingresar código
function pantallaCodigo(error) {
  document.getElementById("menu").hidden = true;
  return '<h1 tabindex="-1">Le damos la bienvenida</h1>' +
    // Decisión 191 (Kathy: "me gustaba la otra bienvenida" y "quiero que conserves las dos pantallas"):
    // vuelve la bienvenida de la v36 con sus dos recuadros; después sigue la pantalla "Cómo se usa esta guía" (189).
    '<p class="acompana">Esta es una guía simple que le indica, paso a paso, qué hacer para prepararse antes de su cirugía o examen. ' +
    "Le diremos el día y la hora de cada paso, y podrá marcar lo que ya hizo.</p>" +
    '<p class="acompana"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong> Si tiene dudas, puede pedir ayuda a enfermería desde esta misma guía, con el botón "Pedir ayuda".</p>' +
    "<p>Para empezar, escriba su número de Historia Clínica. Está en el papel que le entregaron en la consulta.</p>" +
    '<form id="form-codigo" novalidate>' +
    '<label for="codigo">Número de Historia Clínica</label>' +
    // Decisión 91: "PAC-" ya escrito; el paciente escribe solo los números (teclado numérico en el celular).
    // Si pega el código completo (PAC-061 o el de cirugía, CIR-4821) también funciona: buscarPaciente lo limpia.
    '<p class="ayuda" id="codigo-ayuda">Escriba solo los números que van después de PAC-. Por ejemplo: ' + (casoCambioPrueba() ? "062" : "061") + '.</p>' +
    (error ? '<p class="error" id="codigo-error">' + esc(error) + "</p>" : "") +
    '<div class="tel-grupo"><span class="prefijo" aria-hidden="true">PAC-</span>' +
    '<input type="text" inputmode="numeric" id="codigo" name="codigo" autocomplete="off" autocapitalize="characters" ' +
    'aria-describedby="codigo-ayuda' + (error ? " codigo-error" : "") + '"' + (error ? ' aria-invalid="true"' : "") + "></div>" +
    '<p><button type="submit" class="ancho">Ver mi plan</button></p>' +
    "</form>";
}

// Decisión 151 (Kathy: "debería mostrar no solo la fecha, la hora también"): fecha y hora de ahora
// (en modo demostración, la hora simulada). Se actualiza cada 30 segundos sin avisar al lector de pantalla.
function textoHoy() {
  const a = ahora();
  // Decisión 187 (Kathy: "quizás omite que esa fecha y hora son simuladas"): ya no se agrega "(fecha y hora simuladas…)"
  // (decisión 166); el aviso de prueba o demostración ya dice que los datos son inventados
  return "Hoy es " + formatoDiaCompleto(a) + " y son las " + horaHoras(a) + ".";
}
setInterval(function () {
  const e = document.querySelector(".fecha-hoy");
  if (e) e.textContent = textoHoy();
}, 30000);

// 5b. Siguiente paso (R2) con recordatorio
// Aviso de cambio de fecha u hora (decisiones 127 y 159), compacto para que el siguiente paso (R2) siga en la primera pantalla
// Decisión 215 (2.ª revisión de enfermería, falla 3): si enfermería registró que no se presentó o que no se realizará,
// la guía del paciente y del acompañante lo dice arriba, en vez de "Hoy es su intervención".
function intervencionNoRealizada(est) {
  const id = est.paciente.id; const nsr = recuperar("no-se-realiza-" + id, null); const ing = recuperar("ingreso-" + id, null);
  if (nsr) return "no-se-realiza";
  if (ing && ing.estado === "no") return "no-se-presento";
  return "";
}
function avisoNoRealizadaHTML(est) {
  const t = intervencionNoRealizada(est); if (!t) return "";
  return '<div class="alerta aviso-no-realizada" role="status"><p><strong>' +
    (t === "no-se-realiza" ? "Su " + palabraPaciente(est).n + " no se realizará." : "Su " + palabraPaciente(est).n + " del " + esc(formatoDiaCompleto(est.fechaCirugia)) +
      ((recuperar("ingreso-" + est.paciente.id, null) || {}).antes ? " no se realizará en esa fecha." : " no se realizó.")) + "</strong> " +
    (t === "no-se-realiza" ? "Si tiene dudas, use el botón Pedir ayuda."
      : "Enfermería le llamará para darle otra fecha. Cuando la tenga, aquí verá de nuevo sus pasos. Si tiene dudas, use el botón Pedir ayuda.") + "</p></div>";
}
// Decisión 221: la tarjeta de "Por reagendar" muestra si el paciente ya suspendió el medicamento (o ya debía hacerlo).
// Decisión 243 (Kathy: "es agregarle cosas extras que el jurado podría cuestionar"): sin instrucción sobre el medicamento,
// ni en la guía del paciente ni en la tarjeta; el paciente tiene "Si tiene dudas, use el botón Pedir ayuda"
function medSuspendidoOVencido(est) {
  const med = est.plan.find(esMedicamento);
  return !!med && (med.hecho || med.fecha <= ahora());
}
function avisoCambioHTML(est, enPlan) {
  const cambiados = est.plan.filter(function (p) { return p.cambio; }).length;
  if (!cambiados || esReprogramada(est)) return "";
  const mismoDia = est.fechaOriginal.toDateString() === est.fechaCirugia.toDateString();
  // Decisión 186 (Kathy: "hazla más compacta"): un solo renglón con la hora nueva y la de antes (CA3), igual en Inicio,
  // Pasos y Acompañante. Si cambió el día, se escriben las dos fechas completas.
  // Decisión 235: la hora nueva primero y destacada; la anterior abajo, más chica, con "ya no vale"
  // En Inicio ("corto") el aviso lleva la fecha completa, y el recuadro de abajo ya no la repite (decisión 238, espacio para R2)
  const ahoraTxt = enPlan === "corto" ? esc(formatoDiaCompleto(est.fechaCirugia) + ", " + horaHoras(est.fechaCirugia)) :
    mismoDia ? "a las " + horaHoras(est.fechaCirugia) : esc(textoCirugiaMin(est.fechaCirugia));
  const antesTxt = mismoDia ? "a las " + horaHoras(est.fechaOriginal) : esc(formatoDiaCompleto(est.fechaOriginal) + ", a las " + horaHoras(est.fechaOriginal));
  return '<div class="alerta aviso-corto" role="alert"><p><strong>Su ' + palabraPaciente(est).n + ' cambió de ' + (mismoDia ? "hora" : "fecha") + (enPlan === "corto" ? ". Ahora: " : ". Ahora es ") +
    ahoraTxt + ".</strong> " + '<span class="antes-chico">Antes era ' + antesTxt + ": ya no vale.</span>" +
    avisoPasosDesmarcadosHTML(est, true) + (enPlan === true ? "" : ' <a href="#plan">Ver qué cambió</a>') + "</p></div>";
}
// Decisión 185 (Kathy: "quizás el comienzo debería ser más explicativo para un adulto mayor" y "colocaría las tres frases"):
// tres frases de cómo se usa la guía. Se ven abiertas en la bienvenida (pantalla del número); en Inicio quedan plegadas en una
// línea, porque abiertas dejaban la fecha del paso fuera de la primera pantalla del celular (R2). En "Antes de empezar" no van,
// porque empujaban el formulario fuera de la primera pantalla (decisión 160)
// Decisión 227 (Kathy, después de la prueba: "aclara el botón de ayuda"): la frase 3 dice dónde está el botón y qué pasa al tocarlo
function frasesComoUsar(est) {
  return "<li>Aquí verá, uno por uno, los pasos para prepararse para " + palabraPaciente(est).su + ".</li>" +
    "<li>Cuando haga un paso, toque «Ya lo hice» y le mostraremos el siguiente.</li>" +
    "<li>Si tiene dudas, toque «Pedir ayuda», arriba en la pantalla. Ahí puede pedir que enfermería le llame.</li>";
}
// Decisión 189 (Kathy: "quizás debería ir una pantalla completa del uso de la aplicación"): al entrar, antes de Inicio,
// una pantalla con las tres frases y un botón para seguir. Sale la primera vez en este navegador y se puede volver a ver
// desde Inicio, en "¿Cómo se usa esta guía?"
function pantallaComoUsar(est) {
  return '<h1 tabindex="-1">Cómo se usa esta guía</h1>' +
    '<ol class="como-usar-pasos">' + frasesComoUsar(est) + "</ol>" +
    '<p class="acompana"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong></p>' +
    '<p><button type="button" class="ancho" id="entendido-uso">Entendido, ver mi plan</button></p>';
}
function comoUsarHTML() {
  return '<p class="como-usar-enlace"><a href="#como-usar">¿Cómo se usa esta guía?</a></p>';
}
function pantallaInicio(est) {
  const sig = siguientePaso(est.plan);
  const av = avance(est.plan);
  const cambiados = est.plan.filter(function (p) { return p.cambio; }).length;
  const nombre = recuperar("nombre-" + est.paciente.id, "");
  const tipoId = datos.listas.tipo_identificador[String(est.paciente.tipo_identificador)] || "";
  let html = '<h1 tabindex="-1">Hola' + (nombre ? ", " + esc(nombre) : "") + "</h1>" +
    // Decisión 118 (Kathy): mostrar la fecha de hoy, para ubicarse respecto de los pasos (en modo demostración es la fecha simulada)
    '<p class="fecha-hoy">' + esc(textoHoy()) + "</p>";
  // Decisión 159 (Kathy: "el cambio de la hora debería tirarlo arriba de una"): el aviso de cambio va arriba, apenas entra,
  // antes que todo lo demás (antes quedaba unas dos pantallas más abajo en el celular). Decisión 127: si es el mismo día dice "de hora".
  const largoSinAvisos = html.length;
  html += avisoNoRealizadaHTML(est) + avisoCambioHTML(est, "corto");
  // Decisión 220: si acaba de marcar tarde un paso muy importante, la pregunta "¿Desde cuándo?" va arriba
  const tardes = intervencionNoRealizada(est) ? [] : pasosMarcadosTarde(est);
  html += tardes.filter(function (p) { return p.marcadoTarde.estado === "pregunta"; }).map(function (p) { return preguntaTardeHTML(est, p.id); }).join("");
  if (esReprogramada(est)) {
    const med = est.plan.find(esMedicamento);
    const conf = confirmacionReprog(est.cambio);
    // Decisión 216 (2.ª revisión, falla A): la frase del medicamento solo si ese fue el motivo (al reagendar por "No se presentó" no)
    const porMed = /suspensión del medicamento/i.test(est.cambio.motivo || "");
    const fraseMed = porMed ? " No se cumplió a tiempo la suspensión de su medicamento, que debía hacerse días antes " + palabraPaciente(est).dela + "." : "";
    const id = esc(est.paciente.id);
    html += '<div class="alerta" role="alert">' +
      (conf === "confirmo" ? "<p><strong>Su " + palabraPaciente(est).n + " se cambió.</strong>" + fraseMed + "</p>"
        : "<p><strong>Enfermería le propone una nueva fecha para " + palabraPaciente(est).su + ".</strong>" + fraseMed + "</p>") +
      (porMed && med && !med.hecho ? "<p><strong>Suspenda el medicamento " + esc(horaClara(med.cuando.charAt(0).toLowerCase() + med.cuando.slice(1))) + ".</strong></p>" : "") +
      "<p><strong>" + (conf === "confirmo" ? "La nueva fecha de " + palabraPaciente(est).su + " es " : "Nueva fecha propuesta: ") + esc(textoCirugiaMin(est.fechaCirugia)) + ".</strong> Antes era " + esc(textoCirugiaMin(est.fechaOriginal)) + ".</p>" +
      (conf === "pendiente" ? '<p>¿Puede venir ese día?</p><div class="botones"><button type="button" data-conf-reprog="' + id + '" data-estado="confirmo" data-quien="paciente en su guía">Sí, confirmo la nueva fecha</button>' +
        '<button type="button" class="secundario" data-conf-reprog="' + id + '" data-estado="no-acepta" data-quien="paciente en su guía">No puedo ese día</button></div>' : "") +
      (conf === "no-acepta" ? "<p>Usted nos dijo que no puede ese día. Enfermería le llamará para buscar otra fecha.</p>" : "") +
      '<p>Revisamos todos sus pasos con la nueva fecha. <a href="#plan">Ver qué cambió</a></p>' + avisoPasosDesmarcadosHTML(est) + "</div>";
  }
  html += avisoEnfermeriaHTML(est);
  // Decisión 184 (Kathy: "esto debe ir arriba antes que el primer paso"): qué intervención es y cuándo va arriba, antes del paso.
  // Usa siempre la fecha vigente (est.fechaCirugia, ya con el cambio de hora si lo hay). El N.º de Historia Clínica y
  // con el N.º de Historia Clínica arriba (Kathy: "debería ir arriba"). "¿Dónde me van a operar?" sigue abajo, para que la fecha del paso se vea sin bajar (R2)
  const cambioHora = est.plan.some(function (p) { return p.cambio; }) && !esReprogramada(est);
  const cirugiaTop = (tipoId ? '<p class="ayuda hc-top">' + esc(tipoId) + ': <span class="sin-corte">' + esc(est.paciente.id) + "</span></p>" : "") +
    // Si el nombre ya empieza con la palabra ("Cirugía de vesícula…"), no se repite "Su cirugía es:" (ahorra una línea, R2)
    '<p class="cirugia-top">' + (est.procedimiento.nombre.toLowerCase().indexOf(palabraPaciente(est).n) === 0 ? "" : "Su " + palabraPaciente(est).n + " es: ") +
    "<strong>" + esc(est.procedimiento.nombre) + "</strong><br>" +
    // Decisión 238: la fecha más corta ("Jueves 14 de enero de 2027, 9:30 AM") para que quepa el lugar;
    // si cambió, la fecha nueva ya está en el aviso de arriba y aquí no se repite
    (cambioHora ? "" : esc(fechaCortaPaciente(est.fechaCirugia)) + ", ") +
    // Decisión 238 (Kathy: "debe decir el lugar en donde será la intervención"): el lugar va aquí mismo
    esc(cambioHora ? lugarCorto().charAt(0).toUpperCase() + lugarCorto().slice(1) : lugarCorto()) + ".</p>";
  const datosIntervencion =
    // Decisión 81: se abre ahí mismo y muestra la dirección (antes era un botón que bajaba a otra tarjeta y en la primera visita no hacía nada)
    '<details class="donde"><summary>' + palabraPaciente(est).donde + '</summary><div class="donde-detalle">' + lugarHTML() + "</div></details>";
  // Primer paso: pedir los datos del acompañante si todavía no hay teléfono
  // Decisión 251 (sin "Lo completo después", decisión 247): el siguiente paso va primero y, justo debajo, la tarjeta
  // "Antes de empezar: sus datos de contacto" mientras falte el teléfono del acompañante (antes, decisión 160, el formulario
  // tapaba el paso). Así R2 se cumple aunque no haya llenado los datos, y enfermería igual los pide.
  const faltanDatos = !acompanante(est.paciente).telefono && !recuperar("ac-despues-" + est.paciente.id, false);
  // Decisión 266 (Kathy: "la primera pantalla que tiene que aparecer es la de los datos del paciente"): mientras falten los datos,
  // Inicio muestra solo el formulario; al guardarlos aparece la pantalla principal con el paso y el avance (R2 habla de la pantalla principal)
  if (faltanDatos && !intervencionNoRealizada(est)) {
    return html + cirugiaTop + formAcompanante(est, true) +
      '<p><a class="boton ayuda-btn ancho" href="#ayuda">Tengo una duda o necesito ayuda</a></p>' + (window.MODO_PRUEBA ? "" : panelDemo(est));
  }

  // Decisión 220 (R2): si arriba hay un aviso, "¿Cómo se usa esta guía?" baja a después del paso, para que la fecha del paso
  // se siga viendo en la primera pantalla del celular (sin aviso queda donde estaba)
  const conAviso = html.length > largoSinAvisos;
  if (!conAviso) html += comoUsarHTML();
  html += cirugiaTop;
  // Decisión 216 (2.ª revisión, falla B): sin fecha vigente no se muestran pasos, "Atrasado" ni "Deje de tomar el medicamento"
  if (intervencionNoRealizada(est)) {
    html += '<p><a class="boton ayuda-btn ancho" href="#ayuda">Tengo una duda o necesito ayuda</a></p>' +
      '<details class="como"><summary>Ver mis datos</summary>' + misDatosHTML(est) + cambiarClaveHTML(est.paciente.id) + "</details>";
    if (!window.MODO_PRUEBA) html += panelDemo(est);
    return html;
  }

  // El día de la intervención: el paciente avisa que llegó a admisión (simulado: no hay sistema real de admisión)
  const ingresoSi = (recuperar("ingreso-" + est.paciente.id, null) || {}).estado === "si";   // decisión 216: ya ingresó, no se pregunta por la llegada
  const llego = recuperar("llegada-" + est.paciente.id, null);
  const esDiaIntervencion = mismoDia(est.fechaCirugia, ahora());
  const sigEsLlegada = sig && sig.titulo === "Llegar al centro";
  // Decisión 220 (revisión del paciente, R2): esta tarjeta va DESPUÉS del siguiente paso. Antes iba primero y, el día de la
  // intervención con el ayuno pendiente a las 05:00, la fecha del paso quedaba a 1.098 px (fuera de la primera pantalla)
  let seccionLlegada = "";
  if (esDiaIntervencion && (llego || ingresoSi || !sigEsLlegada) && !intervencionNoRealizada(est)) {
    seccionLlegada = '<section class="tarjeta principal" aria-labelledby="titulo-llegada"><h2 id="titulo-llegada">Hoy es ' + palabraPaciente(est).su + '</h2>' +
      (ingresoSi ? '<p class="confirmado"><strong>✔ Enfermería registró su ingreso.</strong></p>'
        : llego
        ? '<p class="confirmado"><strong>✔ Usted avisó que llegó</strong> a las ' + horaHoras(new Date(llego)) + ". Enfermería ya sabe que está aquí.</p>"
        : "<p>Cuando llegue a admisión (" + esc(datos.establecimiento.recepcion || "mesón de admisión") + "), toque este botón para avisar a enfermería.</p>" +
          '<button type="button" class="ancho" id="ya-llegue">Ya llegué a admisión</button>' + atrasoHTML(est)) +
      "</section>";
  }

  if (!sig) {
    html += terminoHTML(est);
  } else {
    // Recordatorio dentro de la app: si ya es hora o falta poco (menos de 3 horas)
    const horas = (sig.fecha - ahora()) / 3600000;
    let recordatorio = "";
    // Decisión 194 (Kathy: "Atrasado tiene que aparecer"): en "Llegar al centro", desde 10 minutos tarde ya dice "Atrasado"
    // (el mismo límite que usa enfermería para el atraso leve); en los demás pasos sigue desde 1 hora (decisión 121)
    if (horas <= -1 || (esLlegada(sig) && horas <= -10 / 60)) {
      // Decisión 121 (Kathy): si pasó más de una hora y no está marcado, se dice que está atrasado (antes decía "ya es hora")
      recordatorio = '<p class="recordatorio-corto atrasado"><span aria-hidden="true">⚠️</span> <strong>Atrasado.</strong> Si ya lo hizo, márquelo. Si no, pida ayuda.</p>';
    } else if (horas <= 0) {
      recordatorio = '<p class="recordatorio-corto"><span aria-hidden="true">⏰</span> <strong>Recordatorio:</strong> ya es hora.</p>';
    } else if (horas <= 3) {
      recordatorio = '<p class="recordatorio-corto"><span aria-hidden="true">⏰</span> <strong>Recordatorio:</strong> es en menos de 3 horas.</p>';
    }
    html += '<section class="tarjeta principal" aria-labelledby="titulo-sig">' +
      // "Muy importante" va al lado del título para ahorrar una línea (Kathy: "compactar")
      // Decisión 182 (Kathy): si es el primer paso de la preparación, el título lo dice ("Su primer paso"), sin agregar una línea (R2)
      '<div class="sig-cabeza"><h2 id="titulo-sig">' + (est.plan[0] && sig.id === est.plan[0].id ? "Su primer paso" : "Su siguiente paso") + "</h2>" +
      (sig.critico ? '<span class="etiqueta critico">Muy importante</span>' : "") + "</div>" +
      '<p class="cuando">' + esc(horaClara(sig.cuando)) + "</p>" +
      recordatorio +
      '<p class="titulo-paso">' + iconoHTML(sig) + "<strong>" + esc(sig.titulo) + "</strong></p>" +
      (sig.cambio ? antesChicoHTML(sig.cuandoAnterior) : "") +
      // Todo el paso en una pantalla de celular (decisión de Kathy): qué hacer, el botón y lo demás plegado
      '<p class="texto-paso">' + esc(sig.texto_simple || "") + "</p>" + madrugadaHTML(sig) +
      // "Ya lo hice" y "Escuchar" en la misma fila para que la tarjeta ocupe menos alto (Kathy: "compactar"); con texto grande se ponen uno bajo el otro
      '<div class="sig-botones"><button type="button" class="ancho" data-hecho="' + esc(sig.id) + '">' + (sigEsLlegada && esDiaIntervencion ? "Ya llegué al centro" : "Ya lo hice") + "</button>" +
      (puedeHablar() ? '<button type="button" class="secundario" id="escuchar" aria-pressed="false"><span aria-hidden="true">🔊</span> Escuchar</button>' : "") + "</div>" +
      (sigEsLlegada && esDiaIntervencion && !llego && !ingresoSi ? atrasoHTML(est) : "") +
      porQueCortoHTML(sig, est) + notaHTML(sig, est.paciente.id) + detalleHTML(sig, est.paciente.id, est) +
      "</section>";
  }

  html += seccionLlegada;
  if (faltanDatos) html += formAcompanante(est, true);
  if (conAviso) html += comoUsarHTML();
  html += tardes.filter(function (p) { return p.marcadoTarde.estado === "tarde"; }).map(function (p) { return preguntaTardeHTML(est, p.id); }).join("");
  // Decisión 101 (Kathy): la ayuda va justo después del paso, no al final de la pantalla
  html += '<p class="acompana"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong> Si tiene una duda, puede pedir ayuda cuando quiera.</p>' +
    '<p><a class="boton ayuda-btn ancho" href="#ayuda">Tengo una duda o necesito ayuda</a></p>';

  html += '<label for="avance">Avance: ' + av.hechos + " de " + av.total + " pasos listos</label>" +
    '<progress id="avance" max="' + av.total + '" value="' + av.hechos + '">' + av.hechos + " de " + av.total + "</progress>";
  html += datosIntervencion;

  // Pasos muy importantes sin marcar a menos de 24 h: se avisa al paciente y aparece en la lista de enfermería (R7)
  const criticos = necesitaAyuda(est.fechaCirugia, est.plan, ahora()).filter(function (f) { return !esLlegada(f); });
  if (criticos.length) {
    html += '<div class="recordatorio"><p><strong>Falta poco para ' + palabraPaciente(est).su + '.</strong> Todavía no ha marcado ' +
      (criticos.length === 1 ? "este paso importante:" : "estos pasos importantes:") + "</p><ul>" +
      criticos.map(function (c) { return "<li>" + esc(c.titulo) + "</li>"; }).join("") + "</ul>" +
      "<p>Son clave para que " + palabraPaciente(est).su + " se pueda hacer el día indicado. Ya le avisamos a enfermería, que podría llamarle. Si ya los hizo, márquelos. Si tiene dudas, estamos para ayudarle.</p>" +
      '<p><a class="boton ancho" href="#ayuda">Pedir ayuda</a></p></div>';
  }

  // Decisión 163 (revisión como adulto mayor): sin la tarjeta que repetía la intervención (ya está arriba y en
  // "¿Dónde me van a operar?") ni los botones "Ver todo mi plan" (= pestaña Pasos) y "Compartir con mi acompañante" (= WhatsApp)
  html += enviarPlanHTML(est);

  // Decisión 118 (Kathy): "Ver mis datos" va al final, porque se usa poco y no debe quitar espacio a los pasos
  html += volverPasosHTML();
  html += '<details class="como"><summary>Ver mis datos</summary>' + misDatosHTML(est) + cambiarClaveHTML(est.paciente.id) + "</details>";

  // Decisión 164: en el enlace de prueba (paciente.html) no aparece "Modo demostración": confundía a quien prueba
  if (!window.MODO_PRUEBA) html += panelDemo(est);
  return html;
}

// 5c. Plan completo, agrupado por día, para marcar
function pantallaPlan(est) {
  const porEnf = recuperar("por-enf-" + est.paciente.id, {});
  // Decisión 182 (Kathy: "esto debe ir al principio, que la cirugía cambió"): el aviso de cambio también va arriba en "Pasos"
  let html = '<h1 tabindex="-1">Todo mi plan</h1>' + avisoNoRealizadaHTML(est) + avisoCambioHTML(est, true) +
    '<p class="cirugia"><strong>Su ' + palabraPaciente(est).n + ':</strong> ' + esc(est.procedimiento.nombre) + ", " + textoCirugiaMin(est.fechaCirugia) + ", " + esc(lugarLargo()) + ".</p>";
  if (intervencionNoRealizada(est)) return html;   // decisión 216
  html += terminoHTML(est) + "<p>Marque cada paso cuando lo haya hecho.</p>";
  let diaActual = "";
  html += '<ul class="pasos">';
  est.plan.forEach(function (p) {
    const dia = formatoDia(p.fecha);
    if (dia !== diaActual) {
      if (diaActual) html += '</ul><ul class="pasos">';
      const titulo = formatoDiaCompleto(p.fecha);
      html = html.replace(/<ul class="pasos">$/, "") + '<h2 class="dia">' + titulo.charAt(0).toUpperCase() + titulo.slice(1) + '</h2><ul class="pasos">';
      diaActual = dia;
    }
    html += '<li class="paso' + (p.hecho ? " hecho" : "") + (p.cambio ? " cambio" : "") + '">' +
      '<label class="marcar"><input type="checkbox" data-paso="' + esc(p.id) + '"' + (p.hecho ? " checked" : "") + ">" +
      "<span><span class=\"titulo\">" + iconoHTML(p) + esc(p.titulo) + "</span>" +
      '<span class="cuando-lista">' + esc(horaClara(p.cuando)) + "</span></span></label>" +
      "<p>" + esc(p.texto_simple || "") + "</p>" + madrugadaHTML(p) + porQueCortoHTML(p, est) + notaHTML(p, est.paciente.id) + detalleHTML(p, est.paciente.id, est) +
      // Decisión 102 (Kathy): sin etiqueta de tipo ("Hacer / No hacer / Llevar"); parecía botón y repetía lo que dice la hora
      (p.critico || p.hecho ? "<p>" + (p.critico ? '<span class="etiqueta critico">Muy importante</span> ' : "") +
        (p.hecho ? '<span class="estado-hecho">✔ Hecho</span>' : "") + "</p>" : "") +
      (p.hecho && porEnf[p.id] ? '<p class="por-enfermeria">✔ Lo marcó enfermería: ' + esc(porEnf[p.id].detalle) + "</p>" : "") +
      (p.hecho ? preguntaTardeHTML(est, p.id) : "") +   // decisión 220
      // Decisión 162: el aviso de paso clave ya no se repite en cada paso; queda dentro de "¿Por qué es importante?"
      (p.cambio ? '<p class="ahora-grande"><strong>Cambió. Ahora: ' + esc(horaClara(p.cuando)) + "</strong></p>" + antesChicoHTML(p.cuandoAnterior) : "") +
      "</li>";
  });
  html += "</ul>";
  return html;
}

// 5d. Vista simple para el acompañante (y sus datos de contacto)
function pantallaSimple(est) {
  // Decisión 240 (Kathy: "en la parte de acompañante cámbiale el título: compartir con mi acompañante"). Quien abre el
  // enlace del plan como acompañante sigue viendo "Plan para…", porque para esa persona el título nuevo no tiene sentido
  let html = '<h1 tabindex="-1">' + (entroComoAcompanante() ? "Plan para la " + esc(est.procedimiento.nombre.charAt(0).toLowerCase() + est.procedimiento.nombre.slice(1)) : "Compartir con mi acompañante") + "</h1>" +
    avisoNoRealizadaHTML(est) + avisoCambioHTML(est) +
    pacienteHTML(est) +
    '<p class="cirugia"><strong>Cuándo:</strong> ' + textoCirugia(est.fechaCirugia) + "</p>" + procedimientoHTML(est) + lugarHTML() +
    "<p><strong>Acompañante:</strong> " + (nombreAcompanante(est.paciente) || "No registrado") + "</p>";   // decisión 257: no queda en blanco
  if (intervencionNoRealizada(est)) return html + '<details class="como cambiar-datos"><summary>Cambiar datos de contacto</summary>' + formAcompanante(est, false) + "</details>";   // decisión 216
  html +=
    // Decisión 167 (Kathy, 2.ª revisión como adulto mayor): cada paso dice si está realizado o pendiente, como el mensaje
    // de WhatsApp; ya no repite "(cambió)" en todos (el aviso de arriba dice el cambio, y "Pasos" muestra el antes y el ahora)
    '<p><strong>Preparación:</strong> ' + est.plan.filter(function (p) { return p.hecho; }).length + " de " + est.plan.length + " pasos realizados</p>" +
    '<ol class="simple">';
  est.plan.forEach(function (p) {
    html += '<li><span class="' + (p.hecho ? "estado-hecho" : "estado-pendiente") + '">' + (p.hecho ? "✔ Realizado" : "○ Pendiente") + "</span> · " +
      "<strong>" + esc(horaClara(p.cuando)) + ":</strong> " + esc(p.titulo) + "</li>";
  });
  html += "</ol>" + enviarPlanHTML(est) +
    // Decisión 232 (Kathy, prueba con una persona mayor: "le costó encontrar nuevamente los pasos después de compartir el plan";
    // "quizás añadir un botón que diga volver a mis pasos"): justo debajo de WhatsApp, un botón que lleva a la pestaña Pasos
    volverPasosHTML();
  // El formulario queda plegado; se abre solo si falta el teléfono del acompañante (para poder enviar por WhatsApp)
  html += '<details class="como cambiar-datos"' + (acompanante(est.paciente).telefono ? "" : " open") + '><summary>Cambiar datos de contacto</summary>' +
    formAcompanante(est, false) + "</details>";
  return html;
}

// Nombre del paciente (si lo escribió) y su número de historia clínica, para la vista del acompañante
function pacienteHTML(est) {
  const nombre = recuperar("nombre-" + est.paciente.id, "");
  const tipoId = datos.listas.tipo_identificador[String(est.paciente.tipo_identificador)] || "Identificador";
  return '<p class="cirugia"><strong>Paciente:</strong> ' + (nombre ? esc(nombre) : "Nombre no registrado (puede escribirlo en \"Cambiar datos de contacto\")") +
    "<br>" + esc(tipoId) + ': <span class="sin-corte">' + esc(est.paciente.id) + "</span></p>";
}

// Datos personales del paciente (solo los que traen los archivos del desafío; no se inventa ninguno)
function misDatosHTML(est) {
  const p = est.paciente;
  const nombre = recuperar("nombre-" + p.id, "");
  const tipoId = datos.listas.tipo_identificador[String(p.tipo_identificador)] || "Identificador";
  const esp = datos.listas.especialidad[String(est.procedimiento.especialidad_codigo)];
  const d = direccionN231(datos.establecimiento.direccion, datos.listas);
  const fila = function (t, v) { return v ? "<dt>" + t + "</dt><dd>" + v + "</dd>" : ""; };
  return '<dl class="datos">' +
    fila("Nombre", esc(nombre)) +
    fila("Teléfono", recuperar("telefono-" + p.id, "") ? esc(recuperar("telefono-" + p.id, "")) : "") +
    fila(esc(tipoId), esc(p.id)) +
    fila("Código de " + palabraPaciente(est).su, esc(p.codigo)) +
    fila(palabraPaciente(est).Nombre, esc(est.procedimiento.nombre) + (esp ? " (" + esc(esp) + ")" : "")) +
    fila("Día y hora", esc(textoCirugia(est.fechaCirugia))) +
    fila("Lugar", esc(datos.establecimiento.nombre) + ", " + esc(d.calle) + ", " + esc(d.comuna)) +
    fila("Acompañante", nombreAcompanante(p)) +
    "</dl>";
}

// Formulario del acompañante: se pide desde el primer momento (inicio) y se puede cambiar en la vista del acompañante
// Decisión 82 (Kathy): primero los datos de contacto del paciente (nombre completo y teléfono),
// después quién le acompañará el día de la intervención. El acompañante viene escrito desde los datos para confirmarlo.
function formAcompanante(est, primeraVez) {
  const a = acompanante(est.paciente);
  return (primeraVez
      ? '<section class="tarjeta principal" aria-labelledby="titulo-ac"><h2 id="titulo-ac"><span class="icono" aria-hidden="true">📞</span> Antes de empezar: sus datos de contacto</h2>' +
        "<p>Así enfermería puede llamarle si es necesario.</p>"
      : "<h2>Datos del paciente y su acompañante</h2><p>Así enfermería sabe a quién llamar si lo necesita.</p>") +
    '<form id="form-acompanante" novalidate' + (primeraVez ? ' data-primera="si"' : "") + ">" +
    '<fieldset class="grupo-datos"><legend>' + (primeraVez ? "1. Sus datos" : "Paciente") + "</legend>" +
    '<label for="pac-nombre">' + (primeraVez ? "Su nombre completo" : "Nombre completo del paciente") + "</label>" +
      '<input type="text" id="pac-nombre" autocomplete="off" autocapitalize="words" class="campo-nombre solo-letras" value="' + esc(recuperar("nombre-" + est.paciente.id, "")) + '">' +
    campoTelefonoHTML("pac-telefono", primeraVez ? "Escriba su teléfono" : "Escriba el teléfono del paciente", "", recuperar("telefono-" + est.paciente.id, "")) +
    "</fieldset>" +
    '<fieldset class="grupo-datos"><legend>' + (primeraVez ? "2. Su acompañante el día " : "Acompañante el día ") + palabraPaciente(est).dela + "</legend>" +
    (primeraVez ? '<p class="ayuda">Debe venir con un adulto que le acompañe y le lleve de vuelta a casa. Revise si estos datos son correctos.</p>' : "") +
    '<label for="ac-nombre">Nombre completo del acompañante</label><input type="text" id="ac-nombre" autocomplete="off" autocapitalize="words" class="campo-nombre solo-letras" value="' + esc(a.nombre) + '">' +
    '<label for="ac-parentesco">Parentesco</label><p class="ayuda" id="ac-parentesco-ayuda">Por ejemplo: hija, esposo, vecina.</p>' +
    '<input type="text" id="ac-parentesco" aria-describedby="ac-parentesco-ayuda" autocomplete="off" autocapitalize="sentences" class="campo-parentesco solo-letras" value="' + esc(a.parentesco) + '">' +
    campoTelefonoHTML("ac-telefono", "Escriba el teléfono del acompañante", "", a.telefono) +
    "</fieldset>" +
    '<p id="ac-estado" role="status" class="error"></p>' +
    '<p><button type="submit" class="ancho">Guardar datos</button></p>' +
    // Decisión 247 (Kathy: "elimina el botón de lo completo después, genera ruido extra"): sin ese botón; "Mi plan" sigue en el menú
    "</form>" + (primeraVez ? "</section>" : "");
}

// Aviso al paciente: lo que enfermería marcó por usted desde la última vez que tocó "Entendido"
function avisoEnfermeriaHTML(est) {
  const m = recuperar("por-enf-" + est.paciente.id, {});
  const visto = recuperar("visto-enf-" + est.paciente.id, "");
  const nuevos = est.plan.filter(function (p) { return p.hecho && m[p.id] && (!visto || m[p.id].hora > visto); });
  if (!nuevos.length) return "";
  // Decisión 220 (R2): en Inicio va corto (qué pasos marcó); lo que registró enfermería se lee en Pasos. Antes la fecha del paso quedaba a 772 px
  return '<div class="recordatorio enf-actualizo"><p><strong>Enfermería actualizó su plan.</strong> Marcó: ' +
    nuevos.map(function (p) { return esc(p.titulo); }).join(", ") + '. <a href="#plan">Ver qué registró</a> ' +
    '<button type="button" class="secundario" id="visto-enf">Entendido</button></p></div>';
}

// 5d-bis. Pedir ayuda: llamar o pedir que enfermería llame
function pantallaAyuda(est) {
  let pedido = recuperar("ayuda-" + est.paciente.id, null);
  if (typeof pedido === "string") pedido = { hora: pedido, quien: "paciente", duda: "" };
  let html = '<h1 tabindex="-1">Pedir ayuda</h1>' +
    "<p class=\"acompana\"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong> Ninguna pregunta es demasiado pequeña. Si tiene una duda sobre su preparación, hable con enfermería.</p>" +
    '<div class="ayuda-caja"><h2>Que enfermería me llame</h2>';
  const llamadoEnf = recuperar("llamado-" + est.paciente.id, null);
  if (pedido && llamadoEnf && new Date(llamadoEnf) >= new Date(pedido.hora)) {
    // Decisión 219 (revisión del paciente, falla 4): si enfermería ya registró la llamada, no se sigue diciendo "Le llamarán pronto"
    const fl = new Date(llamadoEnf);
    html += '<p class="confirmado" role="status"><strong>✔ Enfermería registró que le llamó</strong> a las ' + horaHoras(fl) + " del " + formatoDia(fl) + ".</p>" +
      (pedido.duda ? "<p><strong>Su duda:</strong> " + esc(pedido.duda) + "</p>" : "") +
      '<p><button type="button" class="secundario ancho" id="cancelar-ayuda">Necesito que me llamen de nuevo</button></p>';
  } else if (pedido) {
    const f = new Date(pedido.hora);
    html += '<p class="confirmado" role="status"><strong>Listo.</strong> Enfermería ya recibió su aviso (' +
      formatoHora(f) + " del " + formatoDia(f) + "). " +
      (pedido.quien === "acompanante" ? "Llamarán a su acompañante pronto." : "Le llamarán pronto.") + "</p>" +
      (pedido.duda ? "<p><strong>Su duda:</strong> " + esc(pedido.duda) + "</p>" : "") +
      '<p><button type="button" class="secundario ancho" id="cancelar-ayuda">Ya no necesito que me llamen</button></p>';
  } else {
    const ac = acompanante(est.paciente);
    html += '<form id="form-ayuda"><fieldset><legend>¿A quién llamamos?</legend>' +
      '<label class="opcion"><input type="radio" name="quien" value="paciente" checked> <span>A mí</span></label>' +
      '<label class="opcion"><input type="radio" name="quien" value="acompanante"> <span>A mi acompañante' +
      (ac.nombre ? " (" + esc(ac.nombre) + ")" : "") + "</span></label></fieldset>" +
      // Decisión 219 (revisión del paciente, falla 2): si falta el teléfono, se pide aquí; sin él, enfermería no puede llamar
      (recuperar("telefono-" + est.paciente.id, "") && ac.telefono ? "" :
        campoTelefonoHTML("ayuda-tel", "Escriba su teléfono", "", "")) +
      '<label for="duda">¿Cuál es su duda? (no es obligatorio)</label>' +
      '<p class="ayuda" id="duda-ayuda">Por ejemplo: no sé qué medicamento debo dejar de tomar.</p>' +
      '<textarea id="duda" rows="3" aria-describedby="duda-ayuda"></textarea>' +
      '<p><button type="submit" class="ancho" id="pedir-ayuda">Pedir que me llamen</button></p><p id="ayuda-estado" role="status"></p></form>';
  }
  html += "</div>" + volverPasosHTML();   // decisión 239
  return html;
}

// 5e. Enfermera: quién necesita ayuda (R7, CA7)
function revisarPacientes(momento) {
  const necesitan = [];
  const alDia = [];
  datos.pacientes.forEach(function (pac) {
    const est = estadoPaciente(pac);
    // R7 tal cual está en logica.js (las pruebas de CA7 la usan). Decisión 89: quien entra solo por "Llegar al centro"
    // aparece en "Necesita ayuda" (cumple CA7) con una etiqueta gris, sin alerta roja ni aviso; el mismo día mandan las alertas de atraso.
    // Decisión 267 (Kathy): si enfermería registró "Ingresó" o el paciente avisó que llegó, "Llegar al centro" ya no lo deja en "Necesita ayuda"
    const yaLlego = ((recuperar("ingreso-" + pac.id, null) || {}).estado === "si") || !!recuperar("llegada-" + pac.id, null);
    const faltanR7 = necesitaAyuda(est.fechaCirugia, est.plan, momento).filter(function (f) { return !(yaLlego && esLlegada(f)); });
    const faltan = faltanR7.filter(function (f) { return !esLlegada(f); });
    const soloLlegada = faltanR7.length > 0 && faltan.length === 0;
    let pidio = recuperar("ayuda-" + pac.id, null);
    if (typeof pidio === "string") pidio = { hora: pidio, quien: "paciente", duda: "" };   // formato anterior
    const llamado = recuperar("llamado-" + pac.id, null);
    let vencidos = pasosVencidos(est.fechaCirugia, est.plan, momento).filter(function (f) { return !esLlegada(f); });
    // Decisión 217: si la intervención no se realizó o no se realizará en esa fecha, no genera alertas ni llamadas
    const noRealizada = !!intervencionNoRealizada(est);
    if (noRealizada) { faltan.length = 0; vencidos = []; }
    // Decisión 220: el paso marcado tarde sigue en la alerta hasta que enfermería confirme desde cuándo
    else if (momento < est.fechaCirugia) pasosMarcadosTarde(est).forEach(function (f) { if (!esLlegada(f) && !vencidos.some(function (v) { return v.id === f.id; })) vencidos.push(f); });
    // Decisión 221 (revisión v54, falla 7): una llamada registrada ANTES de que apareciera el paso pendiente no lo cubre
    // (por ejemplo, llamado el 8-01 y la última comida sin confirmar el 11-01)
    const inicios = faltan.map(function () { return est.fechaCirugia.getTime() - 24 * UNA_HORA; })
      .concat(vencidos.map(function (v) { return v.marcadoTarde ? new Date(v.marcadoTarde.hora).getTime() : v.fecha.getTime(); }));
    const llamadoVigente = llamado && (!inicios.length || new Date(llamado).getTime() >= Math.max.apply(null, inicios)) ? llamado : null;
    (faltan.length || pidio ? necesitan : alDia).push({ noRealizada: noRealizada, est: est, faltan: faltan, pidio: pidio, llamado: llamado, llamadoVigente: llamadoVigente, vencidos: vencidos,
      soloLlegada: soloLlegada && !noRealizada, llegadaR7: faltanR7.filter(esLlegada)[0] || null });
  });
  return { necesitan: necesitan, alDia: alDia };
}

// Observaciones de la enfermera por paciente (ej. "Consultar con el médico", "Volver a llamar")
const OBS_RAPIDAS = ["Volver a llamar al paciente", "Volver a llamar al acompañante"];
function obsHTML(id, sufijo) {
  const lista = recuperar("obs-" + id, []);
  const idCampo = "obs-" + id + (sufijo || "");
  const pendientes = lista.filter(function (o) { return esConsulta(o) && !o.resuelta; }).length;
  return '<details class="como"><summary>Observaciones' + (lista.length ? " (" + lista.length + ")" : "") +
    (pendientes ? ' <span class="etiqueta leve">' + pendientes + (pendientes === 1 ? " consulta pendiente" : " consultas pendientes") + "</span>" : "") + "</summary>" +
    (lista.length ? "<ul>" + lista.map(function (o, i) {
      const f = new Date(o.hora);
      return "<li>" + fechaHoraEnf(f) + ": " + esc(o.texto) + (esConsulta(o) ? estadoConsultaHTML(id, o, i, idCampo) : "") + "</li>"; }).join("") + "</ul>" : "") +
    '<div class="botones">' + OBS_RAPIDAS.map(function (t) {
      return '<button type="button" class="secundario" data-obs-rapida="' + esc(t) + '" data-obs-id="' + esc(id) + '">' + esc(t) + "</button>"; }).join("") + "</div>" +
    consultaMedicoHTML(id, idCampo) +
    '<form class="form-obs" data-obs="' + esc(id) + '"><label for="' + idCampo + '">Otra observación</label>' +
    '<textarea id="' + idCampo + '" rows="2"></textarea>' +
    '<p><button type="submit" class="secundario">Guardar observación</button></p></form></details>';
}
// Decisión 129 (Kathy: "debe haber un indicador que diga que esa duda se resolvió y se notificó al paciente o acompañante"):
// cada consulta al médico queda "Pendiente" hasta que la enfermera marca a quién avisó (y, si quiere, qué se le respondió)
function esConsulta(o) { return /^Consultar con /.test(o.texto); }
// Decisión 139 (Kathy): pestaña "Dudas pendientes" = todas las consultas al médico sin resolver, de todos los pacientes,
// para no tener que abrir paciente por paciente. Se resuelven ahí mismo: qué indicó el médico y a quién se le avisó.
function consultasDe(todos) {
  const lista = [];
  todos.forEach(function (n) {
    const id = n.est.paciente.id;
    recuperar("obs-" + id, []).forEach(function (o, i) { if (esConsulta(o)) lista.push({ n: n, o: o, i: i }); });
  });
  return lista.sort(function (a, b) { return new Date(a.o.hora) - new Date(b.o.hora); });
}
// Kathy: si no se logra contactar, tiene que quedar registrado por qué no se pudo resolver la duda
function noContactoDudaHTML(id) {
  const c = contactoRegistro("duda", id);
  if (c && c.estado === "no") return '<p class="sin-contacto" id="contacto-duda-' + esc(id) + '" tabindex="-1"><strong>✖ No se pudo contactar</strong> al paciente ni al acompañante (' +
    formatoHora(new Date(c.hora)) + " horas). Vuelva a intentar.</p>" +
    '<p><button type="button" class="secundario" data-contacto="duda" data-id="' + esc(id) + '" data-estado="deshacer">Deshacer</button></p>';
  return '<p><button type="button" class="secundario" data-contacto="duda" data-id="' + esc(id) + '" data-estado="no">No se pudo contactar al paciente ni al acompañante</button></p>';
}
function registroDudaHTML(id, i, idCampo) {
  const b = idCampo + "-r" + i;
  const radio = function (v, t) { return '<label class="opcion"><input type="radio" name="' + b + '-aviso" value="' + v + '"> <span>' + t + "</span></label>"; };
  const c = contactoRegistro("duda", id);
  const sinContacto = c && c.estado === "no";
  return '<form class="form-obs-resuelta form-duda" data-obs-id="' + esc(id) + '" data-obs-i="' + i + '" novalidate>' +
    '<p class="form-titulo"><strong>Registrar la respuesta del médico</strong></p>' +
    (sinContacto ? '<p class="sin-contacto" id="contacto-duda-' + esc(id) + '" tabindex="-1"><strong>✖ No se pudo contactar</strong> al paciente ni al acompañante (' +
      formatoHora(new Date(c.hora)) + " horas). Vuelva a intentar.</p>" : "") +
    '<label for="' + b + '-resp">¿Qué indicó el médico? (opcional)</label><textarea id="' + b + '-resp" rows="2"></textarea>' +
    "<fieldset><legend>¿A quién le avisó la respuesta?</legend>" + radio("paciente", "Al paciente") + radio("acompanante", "Al acompañante") + "</fieldset>" +
    '<div class="botones"><button type="submit">Guardar</button>' +
    '<button type="button" class="secundario" data-contacto="duda" data-id="' + esc(id) + '" data-estado="' + (sinContacto ? "deshacer" : "no") + '">' +
    (sinContacto ? "Deshacer" : "No se pudo contactar al paciente ni al acompañante") + "</button></div>" +
    '<p role="status"></p></form>';
}
function dudasPendientes(todos) { return consultasDe(todos).filter(function (c) { return !c.o.resuelta; }); }
function dudasHTML(todos) {
  const todas = consultasDe(todos);
  const pend = todas.filter(function (c) { return !c.o.resuelta; });
  const res = todas.filter(function (c) { return c.o.resuelta; });
  const item = function (c) {
    const p = c.n.est.paciente; const f = new Date(c.o.hora);
    // Decisión 199: "Pendiente" chico junto al código; a la derecha, el registro de la respuesta con Guardar y "No se pudo contactar" juntos
    return '<li><p class="med-titulo"><strong>' + esc(p.id) + nombrePaciente(p) + "</strong>" + (c.o.resuelta ? "" : ' <span class="etiqueta leve">Pendiente</span>') + " · Intervención: " + fechaCorta(c.n.est.fechaCirugia) + "</p>" +
      '<ul class="med-datos"><li><strong>Duda:</strong> ' + esc(c.o.texto) + "</li>" +
      "<li><strong>Anotada:</strong> a las " + fechaHoraEnf(f) + "</li>" +
      "<li><strong>Llamar a:</strong> " + contactoHTML(p) + "</li></ul>" +
      (c.o.resuelta ? estadoConsultaHTML(p.id, c.o, c.i, "dudas-" + p.id) : registroDudaHTML(p.id, c.i, "dudas-" + p.id)) + "</li>";
  };
  return '<h2 id="titulo-dudas" tabindex="-1">Dudas pendientes por resolver (' + pend.length + ")</h2>" +
    "<p>Consultas al médico que anotó enfermería y que todavía no se resuelven. Cuando el médico responda, anote qué indicó y a quién le avisó.</p>" +
    (pend.length ? '<ul class="resumen-ayuda prioridad">' + pend.map(item).join("") + "</ul>" : "<p>No hay dudas pendientes.</p>") +
    (res.length ? '<details class="como"><summary>Dudas resueltas (' + res.length + ")</summary>" +
      '<ul class="resumen-ayuda">' + res.map(item).join("") + "</ul></details>" : "");
}
function estadoConsultaHTML(id, o, i, idCampo) {
  if (o.resuelta) {
    const f = new Date(o.resuelta);
    return '<p class="obs-resuelta"><span aria-hidden="true">✔</span> <strong>Resuelta y avisada ' + (o.aviso === "acompanante" ? "al acompañante" : "al paciente") + "</strong> · " +
      fechaHoraEnf(f) + (o.respuesta ? ". El médico indicó: " + esc(o.respuesta) : "") + "</p>";
  }
  const b = idCampo + "-r" + i;
  const radio = function (v, t) { return '<label class="opcion"><input type="radio" name="' + b + '-aviso" value="' + v + '"> <span>' + t + "</span></label>"; };
  return ' <span class="etiqueta leve">Pendiente</span>' +
    // Decisión 197: en "Dudas pendientes" el formulario queda abierto, para que se vea dónde anotar la respuesta del médico
    '<details class="como"' + (idCampo.indexOf("dudas-") === 0 ? " open" : "") + '><summary>Marcar la duda como resuelta</summary>' +
    '<form class="form-obs-resuelta" data-obs-id="' + esc(id) + '" data-obs-i="' + i + '" novalidate>' +
    "<fieldset><legend>¿A quién le avisó la respuesta?</legend>" + radio("paciente", "Al paciente") + radio("acompanante", "Al acompañante") + "</fieldset>" +
    '<label for="' + b + '-resp">¿Qué indicó el médico? (opcional)</label><textarea id="' + b + '-resp" rows="2"></textarea>' +
    '<p><button type="submit" class="secundario">Lo contacté: duda resuelta y avisada</button></p><p role="status"></p></form></details>';
}
// "Consultar con el médico": qué hay que consultar y con qué médico (decisión de Kathy).
// Los datos no traen médicos: la enfermera escribe el nombre; se sugiere la especialidad de la intervención.
// Decisión 93 (Kathy): se muestra cerrado; se abre o se cierra tocando el título (si se abre por error, no queda abierto todo el rato)
function consultaMedicoHTML(id, idCampo, abierto) {
  const pac = pacientePorId(id);
  const proc = pac ? datos.procedimientos.find(function (x) { return x.procedimiento_id === pac.procedimiento_id; }) : null;
  const esp = proc ? datos.listas.especialidad[String(proc.especialidad_codigo)] : "";
  const b = idCampo + "-med";
  return '<details class="como consulta"' + (abierto ? " open" : "") + '><summary>Consultar con el médico</summary>' +
    '<form class="form-consulta" data-consulta="' + esc(id) + '"><fieldset><legend class="solo-lector">Consultar con el médico</legend>' +
    '<label for="' + b + '-que">¿Qué hay que consultar?</label>' +
    '<p class="ayuda" id="' + b + '-que-ayuda">Por ejemplo: si puede tomar su pastilla de la presión el día de la intervención.</p>' +
    '<textarea id="' + b + '-que" rows="2" aria-describedby="' + b + '-que-ayuda"></textarea>' +
    '<label for="' + b + '-quien">¿Con qué médico?</label>' +
    '<p class="ayuda" id="' + b + '-quien-ayuda">Nombre o cargo (por ejemplo, médico tratante o anestesista).' + (esp ? " Especialidad de la intervención: " + esc(esp) + "." : "") + "</p>" +
    '<input type="text" id="' + b + '-quien" aria-describedby="' + b + '-quien-ayuda" autocomplete="off">' +
    '<p><button type="submit" class="secundario">Guardar consulta</button></p><p id="' + b + '-estado" role="status"></p></fieldset></form></details>';
}

// Decisión 221 (revisión v54, falla 8): al deshacer un registro, se quita la consulta al médico que ese registro creó (si sigue pendiente)
function quitarConsultaCreada(id, frase) {
  const lista = recuperar("obs-" + id, []);
  const queda = lista.filter(function (o) { return !(esConsulta(o) && !o.resuelta && o.texto.indexOf(frase) >= 0); });
  if (queda.length !== lista.length) guardar("obs-" + id, queda);
}
function agregarObs(id, texto) {
  if (!texto) return;
  const lista = recuperar("obs-" + id, []);
  lista.push({ hora: ahora().toISOString(), texto: texto });
  guardar("obs-" + id, lista);
}

// Llamada del día antes: a TODOS los pacientes cuya intervención es mañana, para verificar cada paso
// y recordarle lo que falta (una persona mayor puede marcar por error). Va en una sección aparte (no cambia CA7).
function nombrePaciente(p) {
  const n = recuperar("nombre-" + p.id, "");
  return n ? " · " + esc(n) : "";
}
// Atrasado: hoy es su intervención, ya pasó la hora de llegada y no ha llegado a admisión
function llegaTarde(est, momento) {
  const debe = horaLlegada(est);
  return mismoDia(est.fechaCirugia, momento) && debe && momento > debe && !recuperar("ingreso-" + est.paciente.id, null) && !recuperar("llegada-" + est.paciente.id, null);
}
// Paso "Llegar al centro" de los datos: no cuenta como "necesita ayuda" en pantalla (criterio de Kathy)
function esLlegada(f) { return f.titulo === "Llegar al centro"; }
// Decisión 85 (Kathy): alertas de llegada por tiempo de atraso, en vez de "No se ha presentado".
// Minutos desde la hora de llegada; si el paciente avisó que llegará más tarde, se le descuenta lo que avisó.
//   menos de 10 min: sin alerta · 10 a 29: atraso leve · 30 o más: prioridad alta, llamar para confirmar si viene
// Decisión 170 (Kathy): desde 30 minutos ya es problema (retrasa el pabellón, al médico y toda la distribución),
// así que no se separa "más de 1 hora": todos los de 30 minutos o más son un solo grupo de prioridad alta.
function nivelAtraso(est, momento) {
  if (!llegaTarde(est, momento)) return null;
  const debe = horaLlegada(est);
  const min = Math.floor((momento - debe) / 60000);
  const avisado = recuperar("atraso-" + est.paciente.id, null);
  const efectivo = min - (avisado ? Math.min(avisado.min, 60) : 0);
  if (efectivo < 10) return null;
  const nivel = efectivo >= 30 ? "llamar" : "leve";
  return { nivel: nivel, min: min, avisado: avisado ? avisado.min : 0 };
}
function etiquetaAtraso(na) {
  if (!na) return "";
  if (na.nivel === "leve") return '<span class="etiqueta leve">Atraso leve: ' + na.min + " min</span>";
  // Decisión 134 (Kathy): desde 30 minutos de atraso también es prioridad alta
  return '<span class="etiqueta critico">Prioridad alta: atraso de ' + na.min + " min, llamar para confirmar si viene</span>";
}
// Ya hubo contacto por la llegada: confirmó que viene en camino
function vieneEnCamino(id) { const r = contactoRegistro("llegada", id); return r && r.estado === "si"; }
function etiquetasAyuda(n) {
  return (n.faltan.length ? ' <span class="etiqueta critico">Necesita ayuda</span>' : "") +
    (n.pidio ? ' <span class="etiqueta critico">Pidió que le llamen</span>' : "");
}

function mismoDia(a, b) {
  return a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();
}
// Hora en que el paciente debe llegar al centro (paso "Llegar al centro" de los datos)
function horaLlegada(est) {
  const paso = est.plan.find(function (x) { return x.titulo === "Llegar al centro"; });
  return paso ? paso.fecha : null;
}

function esManana(fecha, momento) {
  const manana = new Date(momento.getFullYear(), momento.getMonth(), momento.getDate() + 1);
  return fecha.getFullYear() === manana.getFullYear() && fecha.getMonth() === manana.getMonth() && fecha.getDate() === manana.getDate();
}

let semanaEnf = 0;
let diaSemanaEnf = null;
const fichasAyudaAbiertas = {};   // decisión 261: fichas abiertas en "Ayuda y dudas" (siguen abiertas al refrescar)
document.addEventListener("toggle", function (e) { const d = e.target; if (d.classList && d.classList.contains("ficha-ayuda")) fichasAyudaAbiertas[d.dataset.ficha] = d.open; }, true);   // decisión 260: día elegido en el calendario (0 = lunes … 6 = domingo); null = ninguno
function indiceDia(f) { return (f.getDay() + 6) % 7; }
let detalleSemanaAbierto = false;   // decisión 215: se recuerda al refrescar la pantalla
document.addEventListener("toggle", function (e) { if (e.target.classList && e.target.classList.contains("detalle-semana")) detalleSemanaAbierto = e.target.open; }, true);   // decisión 213: semana que muestra el calendario de Próximas (0 = esta semana)
function lunesDe(f) { const d = new Date(f.getFullYear(), f.getMonth(), f.getDate()); const k = (d.getDay() + 6) % 7; return new Date(d.getFullYear(), d.getMonth(), d.getDate() - k); }
// Decisión 213 (Kathy: "piensa que yo voy a ver como un calendario por semana… cuando un procedimiento es reprogramado, se podría dejar
// en el calendario de próximas intervenciones… con una notita o con un color distintivo"). Calendario de lunes a domingo; la reprogramada
// lleva color y además la palabra "Reprogramada" (no depende solo del color). Debajo, el detalle de cada paciente de esa semana.
function calendarioSemanaHTML(todos, momento) {
  const lunes = lunesDe(momento); lunes.setDate(lunes.getDate() + 7 * semanaEnf);
  const fin = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + 7);
  const sem = todos.filter(function (n) { return n.est.fechaCirugia >= lunes && n.est.fechaCirugia < fin; })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const domingo = new Date(fin.getTime() - 86400000);
  let h = '<h2 id="titulo-semana" tabindex="-1">Próximas intervenciones: semana del ' + esc(formatoDia(lunes)) + " al " + esc(formatoDia(domingo)) + " de " + domingo.getFullYear() + "</h2>" +
    '<p class="semana-nav"><button type="button" class="secundario chico" id="semana-ant">← Semana anterior</button> ' +
    (semanaEnf ? '<button type="button" class="secundario chico" id="semana-hoy">Esta semana</button> ' : "") +
    '<button type="button" class="secundario chico" id="semana-sig">Semana siguiente →</button></p>' +
    '<p class="ayuda">' + sem.length + (sem.length === 1 ? " intervención" : " intervenciones") + ' esta semana. <span class="etiqueta reprogramada">↻ Reprogramada</span> marca las que cambiaron de fecha.</p>';
  h += '<div class="calendario" role="list">';
  for (let i = 0; i < 7; i++) {
    const d = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + i);
    const delDia = sem.filter(function (n) { return mismoDia(n.est.fechaCirugia, d); });
    const fd = formatoDiaCompleto(d).replace(/ de \d{4}$/, "");
    // Decisión 260 (Kathy: "debería verse como una agenda por día… si yo quiero ver el detalle, selecciono el día"):
    // cada día es un botón; abajo se ve solo el detalle de los pacientes del día elegido
    const elegido = diaSemanaEnf === i;
    h += '<div class="cal-dia' + (mismoDia(d, momento) ? " cal-hoy" : "") + (elegido ? " cal-elegido" : "") + '" role="listitem"><h3>' +
      '<button type="button" class="cal-dia-btn" data-dia="' + i + '" aria-pressed="' + (elegido ? "true" : "false") + '">' +
      (elegido ? '<span aria-hidden="true">✔ </span>' : "") + esc(fd.charAt(0).toUpperCase() + fd.slice(1)) + (mismoDia(d, momento) ? " (hoy)" : "") +
      '<span class="chico-texto"> · ' + (delDia.length ? delDia.length + (delDia.length === 1 ? " paciente" : " pacientes") : "sin pacientes") + "</span></button></h3>" +
      (delDia.length ? "<ul>" + delDia.map(function (n) { const p = n.est.paciente; const rep = !!n.est.cambio;
        const anul = n.noRealizada;   // decisión 217: no se muestra como intervención vigente
        return '<li class="cal-item' + (anul ? " cal-anulada" : rep ? " cal-reprog" : "") + '"><a href="#pac-' + esc(p.id) + '" data-ir="' + esc(p.id) + '"><strong>' + formatoHora(n.est.fechaCirugia) + "</strong> " + esc(p.id) + "</a><br>" +
          '<span class="chico-texto">' + esc(n.est.procedimiento.nombre) + "</span>" +
          (anul ? '<br><span class="etiqueta critico">✖ ' + esc(recuperar("no-se-realiza-" + p.id, null) ? "No se realizará" : textoNoRealizo(recuperar("ingreso-" + p.id, null))) + "</span>" : "") +
          (rep && !anul ? '<br><span class="etiqueta reprogramada">↻ Reprogramada</span> <span class="chico-texto">antes: ' + esc(formatoDia(n.est.fechaOriginal)) + ", " + formatoHora(n.est.fechaOriginal) + "</span>" : "") +
          (n.faltan.length ? '<br><span class="etiqueta critico">Necesita ayuda</span>' : "") +
          (n.vencidos && n.vencidos.some(esMedicamento) ? '<br><span class="etiqueta critico">Medicamento sin confirmar</span>' : "") + "</li>"; }).join("") + "</ul>"
        : '<p class="chico-texto">Sin intervenciones</p>') + "</div>";
  }
  h += "</div>";
  // Decisión 260: el detalle es solo del día elegido (antes, decisión 215: un desplegable con toda la semana)
  if (diaSemanaEnf === null) {
    h += '<p class="ayuda" id="titulo-dia" tabindex="-1">Toque un día para ver el detalle de sus pacientes.</p>';
  } else {
    const dSel = new Date(lunes.getFullYear(), lunes.getMonth(), lunes.getDate() + diaSemanaEnf);
    const delSel = sem.filter(function (n) { return mismoDia(n.est.fechaCirugia, dSel); });
    h += '<h3 id="titulo-dia" tabindex="-1">Pacientes del ' + esc(formatoDiaCompleto(dSel)) + (mismoDia(dSel, momento) ? " (hoy)" : "") + " (" + delSel.length + ")</h3>" +
      (delSel.length ? '<ul class="pasos agenda">' + delSel.map(function (n) { return tarjetaAgenda(n, momento); }).join("") + "</ul>"
        : "<p>Ese día no hay intervenciones.</p>");
  }
  return h;
}
function enfocarPaciente(id) {
  let t = document.getElementById("pac-" + id);
  if (!t && document.querySelector(".calendario")) {   // decisión 260: la tarjeta está en el día del paciente; se abre ese día
    const pi = pacientePorId(id);
    if (pi) { const fc = estadoPaciente(pi).fechaCirugia; semanaEnf = Math.round((lunesDe(fc) - lunesDe(ahora())) / (7 * 86400000)); diaSemanaEnf = indiceDia(fc); mostrar(); t = document.getElementById("pac-" + id); }
  }
  if (t) { let d = t.closest("details"); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest("details"); } t.focus(); }
}

const PESTANAS_ENF = [
  { id: "hoy", texto: "Hoy" },
  { id: "alertas", texto: "Alertas" },        // lo clínico: medicamento, Necesita ayuda (R7), pasos vencidos
  { id: "llamar", texto: "Confirmar mañana" },
  { id: "verif", texto: "Próximas intervenciones" },
  { id: "reagendar", texto: "Por reagendar" },   // decisiones 212 y 213: no se presentaron + nueva fecha sin confirmar
  { id: "ayuda", texto: "Ayuda y dudas" }    // pedidos de ayuda + dudas pendientes con el médico (decisión 143: antes eran dos pestañas)
];

function pantallaEnfermera() {
  document.getElementById("menu").hidden = true;
  const momento = ahora();
  const revision = revisarPacientes(momento);
  const necesitan = revision.necesitan;
  const todos = necesitan.concat(revision.alDia);
  const porHora = function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; };
  const solicitaron = necesitan.filter(function (n) { return n.pidio; });
  // Decisión 193 (Kathy: "cuando yo voy verificando las alertas o voy llamando, debería ir eliminándose la alerta"):
  // quien ya fue llamado deja de contar en los avisos y en los números de las pestañas. Sigue en su lista, marcado "✔ Llamado"
  // (la lista "Necesita ayuda" de R7/CA7 no cambia). Si pide ayuda otra vez después de la llamada, vuelve a contar.
  const atendido = function (n) { return !!n.llamado && (!n.pidio || !n.pidio.hora || new Date(n.llamado) >= new Date(n.pidio.hora)); };
  const ayudaPendiente = solicitaron.filter(function (n) { return !atendido(n); });
  const ayudaLlamados = solicitaron.filter(atendido);
  const deLista = necesitan.filter(function (n) { return n.faltan.length && n.est.paciente.deLista; });
  // Lo que se ve en "Necesita ayuda": la regla R7 completa (CA7), incluidos quienes solo no han marcado "Llegar al centro"
  const deListaPantalla = todos.filter(function (n) { return n.est.paciente.deLista && (n.faltan.length || n.soloLlegada); });
  const deGuia = necesitan.filter(function (n) { return n.faltan.length && !n.est.paciente.deLista; });
  // Extra: pasos muy importantes vencidos sin marcar con más de 24 h de anticipación (los de "Necesita ayuda" no se repiten)
  const vencidosAparte = todos.filter(function (n) { return n.vencidos.length && !n.faltan.length; })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  // Prioridad alta (decisión de Kathy): suspender el medicamento vencido sin marcar. Se avisa desde que pasa la hora del paso,
  // no recién a 24 h de la intervención, porque si no se suspendió a tiempo la intervención no se puede hacer.
  const prioridadMed = todos.filter(function (n) { return n.vencidos.some(esMedicamento); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  // Decisión 133 (Kathy: "sin ayuno no hay intervención"): la "Última comida" vencida sin marcar también es prioridad alta
  const prioridadAyuno = todos.filter(function (n) { return n.vencidos.some(esAyuno); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  // Decisión 138 (Kathy, tarjeta): la "Preparación de limpieza" vencida sin marcar también es prioridad alta, igual que el ayuno
  const prioridadLimpieza = todos.filter(function (n) { return n.vencidos.some(esLimpieza); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const reprogramadas = todos.filter(function (n) { return n.est.cambio; })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const atraso30 = todos.filter(function (n) { const na = nivelAtraso(n.est, momento);
    return na && na.nivel !== "leve" && !vieneEnCamino(n.est.paciente.id); });   // decisión 134
  const sinLlamar = function (n) { return !n.llamadoVigente; };   // decisión 221
  const totalAlertas = new Set(prioridadMed.filter(function (n) { const r = contactoRegistro("med", n.est.paciente.id); return !r || r.estado !== "si"; })
    .concat(prioridadAyuno.filter(function (n) { return !recuperar("ayuno-" + n.est.paciente.id, null); }),
      prioridadLimpieza.filter(function (n) { return !recuperar("limpieza-" + n.est.paciente.id, null); }), atraso30,
      necesitan.filter(function (n) { return n.faltan.length && sinLlamar(n); }), vencidosAparte.filter(sinLlamar))
    .map(function (n) { return n.est.paciente.id; })).size;   // decisión 193: lo ya resuelto o llamado no suma
  let activa = recuperar("pestana-enf", "hoy");
  if (activa === "dudas") activa = "ayuda";
  if (activa === "reprog") activa = "reagendar";   // decisión 213: Reprogramadas quedó dentro de "Por reagendar" y en el calendario   // decisión 143: la antigua pestaña "Dudas pendientes" ahora está dentro de "Ayuda y dudas"
  if (!PESTANAS_ENF.some(function (t) { return t.id === activa; })) activa = "hoy";

  // Decisión 110 (Kathy): botón "Finalizar sesión" bien visible, arriba a la derecha en computador
  let html = '<div class="sesion-enf"><p>Sesión de enfermería (simulada): <strong>' + esc(NOMBRE_ENFERMERA) + '</strong></p><button type="button" class="secundario" id="cerrar-sesion-enf">Finalizar sesión</button></div>' +
    '<h1 tabindex="-1">Enfermería: agenda de intervenciones</h1>' +
    '<p class="reloj"><span class="reloj-etiqueta">Hora actual' + (recuperar("ahora-demo", null) ? " (simulada)" : "") + '</span> ' +
    '<strong id="reloj-hora">' + formatoHora(momento) + "</strong> horas · " + formatoDiaCompleto(momento) + "</p>";

  // Avisos con campana (simulan la notificación: el envío real está fuera de alcance). Se ven en cualquier pestaña.
  // G. Un solo aviso arriba que junta todo (llegadas, pedidos de ayuda, pasos pendientes y vencidos)
  const sinCriticos = deLista.filter(sinLlamar).length + deGuia.filter(sinLlamar).length;   // decisión 193
  // Aviso compacto (decisión de Kathy: "es demasiado"): una línea por tipo y un botón a la pestaña con el detalle y los teléfonos
  const medSinResolver = prioridadMed.filter(function (n) { const r = contactoRegistro("med", n.est.paciente.id); return !r || r.estado !== "si"; });
  const medNoContesta = medSinResolver.filter(function (n) { const r = contactoRegistro("med", n.est.paciente.id); return r && r.estado === "no"; });
  const conNivel = function (niveles) { return todos.filter(function (n) { const na = nivelAtraso(n.est, momento);
    return na && niveles.indexOf(na.nivel) >= 0 && !vieneEnCamino(n.est.paciente.id); }); };
  const atrasoLeve = conNivel(["leve"]);
  const noLlegan = conNivel(["llamar"]);
  const llegaron = todos.filter(function (n) { const id = n.est.paciente.id;
    return mismoDia(n.est.fechaCirugia, momento) && recuperar("llegada-" + id, null) && !recuperar("ingreso-" + id, null); });
  const atrasados = todos.filter(function (n) { const id = n.est.paciente.id;
    return mismoDia(n.est.fechaCirugia, momento) && recuperar("atraso-" + id, null) && !recuperar("llegada-" + id, null) && !recuperar("ingreso-" + id, null) &&
      // Decisión 194: si avisa su atraso después de la hora de llegada, el aviso también le llega a enfermería (antes se perdía
      // porque se descuenta lo avisado); solo no se repite si ya hay una alerta de atraso para ese paciente
      !(llegaTarde(n.est, momento) && nivelAtraso(n.est, momento) && !vieneEnCamino(id)); });
  const otrosVencidos = vencidosAparte.filter(function (n) { return !n.vencidos.some(esMedicamento) && !n.vencidos.some(esAyuno) && !n.vencidos.some(esLimpieza) && sinLlamar(n); });
  const limpiezaSinResolver = prioridadLimpieza.filter(function (n) { return !recuperar("limpieza-" + n.est.paciente.id, null); });
  const limpiezaNoContesta = limpiezaSinResolver.filter(function (n) { const r = contactoRegistro("limpieza", n.est.paciente.id); return r && r.estado === "no"; });
  const ayunoSinResolver = prioridadAyuno.filter(function (n) { return !recuperar("ayuno-" + n.est.paciente.id, null); });
  const ayunoNoContesta = ayunoSinResolver.filter(function (n) { const r = contactoRegistro("ayuno", n.est.paciente.id); return r && r.estado === "no"; });
  const ids = function (g) { return g.map(function (n) { return esc(n.est.paciente.id); }).join(", "); };
  const plural = function (k, uno, varios) { return k + " " + (k === 1 ? uno : varios); };
  const items = [];
  const linea = function (prioridad, texto, pestana, boton, irA) {
    // Decisión 221 (revisión v54, falla 2): el botón lleva a la lista que nombra, aunque ya se esté en esa pestaña
    if (!irA && pestana === "alertas" && prioridad) irA = "titulo-prioridad";
    items.push((prioridad ? '<span class="etiqueta critico">Prioridad alta</span> ' : "") + texto +
      ' <button type="button" class="secundario chico" data-pestana="' + pestana + '"' + (pestana === "hoy" ? ' data-abrir="detalle"' : "") + (irA ? ' data-ir-a="' + irA + '"' : "") + ">" +
      (pestana === "hoy" ? "Ver llegadas de hoy" : boton) + "</button>");
  };
  if (medSinResolver.length) linea(true, "<strong>" + plural(medSinResolver.length, "paciente", "pacientes") + " sin confirmar la suspensión del medicamento</strong> (" + ids(medSinResolver) + ")" +
    (medNoContesta.length ? ". " + plural(medNoContesta.length, "no contestó", "no contestaron") : "") + ".", "alertas", "Ver y llamar");
  if (ayunoSinResolver.length) linea(true, "<strong>" + plural(ayunoSinResolver.length, "paciente no ha", "pacientes no han") + " confirmado el ayuno</strong> (" + ids(ayunoSinResolver) + "). Sin ayuno no se puede hacer la intervención" +
    (ayunoNoContesta.length ? ". " + plural(ayunoNoContesta.length, "no contestó", "no contestaron") : "") + ".", "alertas", "Ver y llamar");
  if (limpiezaSinResolver.length) linea(true, "<strong>" + plural(limpiezaSinResolver.length, "paciente no ha", "pacientes no han") + " confirmado la preparación de limpieza</strong> (" + ids(limpiezaSinResolver) + ")" +
    (limpiezaNoContesta.length ? ". " + plural(limpiezaNoContesta.length, "no contestó", "no contestaron") : "") + ".", "alertas", "Ver y llamar");
  if (noLlegan.length) linea(true, "<strong>" + plural(noLlegan.length, "paciente lleva", "pacientes llevan") + " 30 minutos o más de atraso</strong> (" + ids(noLlegan) + "). Llame para confirmar si viene o no viene, y avise al equipo de enfermería.", "hoy", "Ver y llamar");
  if (atrasoLeve.length) linea(false, plural(atrasoLeve.length, "paciente con", "pacientes con") + " atraso leve, de 10 a 29 minutos (" + ids(atrasoLeve) + ").", "hoy", "Ver agenda de hoy");
  // Decisión 141 (Kathy): la llegada al centro va como alerta propia, más abajo, no como una línea más de Avisos
  if (atrasados.length) linea(false, plural(atrasados.length, "paciente avisó que llegará", "pacientes avisaron que llegarán") + " más tarde (" + ids(atrasados) + ").", "hoy", "Ver agenda de hoy");
  const sinCerrar = sinCerrarAnteriores(todos, momento);
  if (sinCerrar.length) linea(false, plural(sinCerrar.length, "intervención de días anteriores", "intervenciones de días anteriores") + " sin registro de ingreso (" + ids(sinCerrar) + ").", "reagendar", "Ver en Por reagendar");
  // Decisión 208: si el paciente dice "No puedo ese día", enfermería lo ve arriba
  const noAceptan = reprogramadas.filter(function (n) { return n.est.cambio && n.est.cambio.confirmacion === "no-acepta"; });
  if (noAceptan.length) linea(true, "<strong>" + plural(noAceptan.length, "paciente no puede", "pacientes no pueden") + " venir en la nueva fecha</strong> (" + ids(noAceptan) + "). Consulte con el médico y busque otro día.", "reagendar", "Ver en Por reagendar");
  if (ayudaPendiente.length) linea(false, plural(ayudaPendiente.length, "paciente solicitó", "pacientes solicitaron") + " ayuda y falta llamar" + (ayudaPendiente.length === 1 ? "le" : "les") + ".", "ayuda", "Ver en Ayuda");
  if (sinCriticos) linea(false, plural(sinCriticos, "paciente no ha", "pacientes no han") + " marcado pasos muy importantes y su intervención es en menos de 24 horas.", "alertas", "Ver la lista", "titulo-necesita");
  if (otrosVencidos.length) linea(false, plural(otrosVencidos.length, "paciente tiene", "pacientes tienen") + " otro paso muy importante vencido sin marcar.", "alertas", "Ver la lista", "titulo-vencidos");
  // Decisión 141 (Kathy): "que le dé una alerta a la enfermera: el paciente ya ingresó al centro".
  // Aparece solo cuando el paciente toca "Ya llegué al centro" (si no lo marca, no hay aviso) y se va al marcar "Ingresó".
  // Decisión 210: primero las de prioridad alta y, dentro de cada grupo, primero lo de hoy (llegadas)
  const orden = function (t) { return (/Prioridad alta/.test(t) ? 0 : 2) + (/data-abrir="detalle"/.test(t) ? 0 : 1); };
  items.sort(function (a, b) { return orden(a) - orden(b); });
  let bloqueAvisos = "";
  if (llegaron.length) {
    bloqueAvisos += '<div class="alerta llegada-centro" role="status"><p><span aria-hidden="true">✅</span> <strong>' +
      (llegaron.length === 1 ? "Un paciente llegó al centro" : llegaron.length + " pacientes llegaron al centro") + "</strong></p><ul>" +
      llegaron.map(function (n) { const p = n.est.paciente; const h = new Date(recuperar("llegada-" + p.id));
        const porEnf = recuperar("llegada-por-" + p.id, "") === "enfermeria";
        return "<li><strong>" + esc(p.id) + "</strong>" + nombrePaciente(p) + " · intervención a las " + formatoHora(n.est.fechaCirugia) + " horas. " +
          (porEnf ? "Enfermería confirmó por teléfono que llegó" : "Avisó desde su celular que llegó") + " a las " + formatoHora(h) + " horas. " +
          '<button type="button" class="chico" data-ingreso="si" data-desde="alerta" data-id="' + esc(p.id) + '">Ingresó</button></li>'; }).join("") +
      "</ul></div>";
  }
  if (items.length) {
    bloqueAvisos += '<div class="alerta aviso-unico" role="alert"><p><span aria-hidden="true">🔔</span> <strong>Avisos (' + items.length + ")</strong></p><ul>" +
      items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>";
  }

  // E. Buscar un paciente por su código (extra)
  html += '<form id="form-buscar" class="buscar" role="search"><label for="buscar-codigo">Buscar paciente por código</label>' +
    '<p class="ayuda" id="buscar-ayuda">Por ejemplo: PAC-063 o 063.</p>' +
    '<div class="buscar-fila"><input type="text" id="buscar-codigo" aria-describedby="buscar-ayuda" autocomplete="off">' +
    '<button type="submit">Buscar</button></div><p id="buscar-estado" role="status"></p></form>';

  // Pestañas (patrón de pestañas accesible: flechas izquierda/derecha para moverse)
  const pendientes = todos.filter(function (n) { return esManana(n.est.fechaCirugia, momento) && !n.noRealizada && !recuperar("verificado-" + n.est.paciente.id, null); }).length;   // decisión 221
  html += '<div class="pestanas" role="tablist" aria-label="Secciones de enfermería">' + PESTANAS_ENF.map(function (t) {
    const sel = t.id === activa;
    const extra = t.id === "alertas" && totalAlertas
      ? ' <span class="campana"><span aria-hidden="true">⚠️</span> ' + totalAlertas + '<span class="solo-lector"> pacientes con alertas</span></span>'
      : t.id === "ayuda" && (ayudaPendiente.length || dudasPendientes(todos).length)
      ? (ayudaPendiente.length ? ' <span class="campana"><span aria-hidden="true">🔔</span> ' + ayudaPendiente.length + '<span class="solo-lector"> pidieron ayuda y falta llamarles</span></span>' : "") +
        (dudasPendientes(todos).length ? ' <span class="contador">' + dudasPendientes(todos).length + '<span class="solo-lector"> ' + (dudasPendientes(todos).length === 1 ? "duda pendiente" : "dudas pendientes") + '</span></span>' : "")
      : t.id === "reagendar" && totalReagendar(todos, reprogramadas, momento) ? ' <span class="contador">' + totalReagendar(todos, reprogramadas, momento) + '<span class="solo-lector"> por reagendar o confirmar</span></span>'
      : false ? ' <span class="contador">' + reprogramadas.length + '<span class="solo-lector"> reprogramadas</span></span>'
      : t.id === "llamar" && pendientes ? ' <span class="contador">' + pendientes + '<span class="solo-lector"> por llamar</span></span>' : "";
    return '<button type="button" role="tab" id="tab-' + t.id + '" aria-controls="panel-' + t.id + '" aria-selected="' + sel + '"' +
      (sel ? "" : ' tabindex="-1"') + ' data-pestana="' + t.id + '">' + t.texto + extra + "</button>"; }).join("") + "</div>";

  // Pestaña 1: agenda de hoy (llegada a admisión)
  html += panelPestana("hoy", activa, function () { return panelHoyHTML(todos, momento); });

  // Pestaña 2: verificación de las próximas intervenciones, por día y por hora.
  // Decisión 122 (revisión B1): desde ayer y por tramos de 7 días ("Mostrar 7 días más"), para que no se ponga lenta con muchos pacientes
  html += panelPestana("verif", activa, function () { return calendarioSemanaHTML(todos, momento); });

  // Pestaña 3: llamadas del día antes para verificar los pasos previos
  html += panelPestana("llamar", activa, function () { return verificarPasosHTML(todos, momento); });

  // Pestaña 3: quienes solicitaron ayuda y quienes necesitan ayuda (R7 / CA7). La lista oficial va separada de la demostración.
  function resumen(grupo) {
    return '<ul class="resumen-ayuda">' + grupo.slice().sort(porHora).map(function (n) {
      const p = n.est.paciente;
      return '<li><a href="#pac-' + esc(p.id) + '" data-ir="' + esc(p.id) + '"><strong>' + esc(p.id) + "</strong></a> · " +
        fechaHoraEnf(n.est.fechaCirugia) +
        (n.pidio ? " · Pidió que le llamen" + (n.pidio.quien === "acompanante" ? " (a su acompañante)" : "") + (n.pidio.duda ? ". Duda: " + esc(n.pidio.duda) : "") : "") +
        (n.faltan.length ? " · No ha marcado: " + n.faltan.map(function (f) {
          return esc(f.titulo) + (f.fecha > momento ? " (aún no es la hora: " + formatoHora(f.fecha) + ")" : ""); }).join(", ") : "") +
        (n.soloLlegada && !n.faltan.length ? ' · <span class="etiqueta suave">Solo falta llegar al centro (se marca el mismo día, a las ' +
          formatoHora(n.llegadaR7.fecha) + " horas)</span>" : "") +
        (n.llamadoVigente ? " · ✔ Llamado" : "") + "</li>"; }).join("") + "</ul>";
  }
  let alertas = "";
  if (activa === "alertas") {
  // Decisión 218 (coordinación, con Kathy avisada: "una tarjeta por paciente"): cada paciente con prioridad alta tiene UNA tarjeta con todo
  // lo que le falta (medicamento, ayuno, preparación de limpieza, atraso), los teléfonos una sola vez y cada formulario a la vista (decisión 195).
  // Así se hace una sola llamada por paciente. La lista "Necesita ayuda" (R7, CA7) sigue aparte, más abajo.
  const prio = [];
  [prioridadMed, prioridadAyuno, prioridadLimpieza, noLlegan].forEach(function (g) { g.forEach(function (n) { if (prio.indexOf(n) < 0) prio.push(n); }); });
  prio.sort(porHora);
  // Decisión 221 (revisión v54, falla 2): la lista "Necesita ayuda" (R7, CA7) quedaba muy abajo; arriba va en una línea
  alertas = (deListaPantalla.length ? '<p class="ca7-corto"><strong>Necesita ayuda (' + deListaPantalla.length + "):</strong> " +
      deListaPantalla.map(function (n) { return '<span class="sin-corte">' + esc(n.est.paciente.id) + "</span>"; }).join(", ") +
      '. <button type="button" class="secundario chico" data-ir-a="titulo-necesita">Ver la lista</button></p>' : "") +
    '<h2 class="prioridad-titulo" id="titulo-prioridad" tabindex="-1"><span aria-hidden="true">⚠️</span> Prioridad alta: pacientes por llamar (' + prio.length + ")</h2>" +
    '<p class="ayuda">Una tarjeta por paciente, ordenadas por la hora de la intervención. Cada tarjeta dice todo lo que falta: llame una vez y registre cada respuesta.</p>' +
    (prio.length ? '<ul class="resumen-ayuda prioridad por-paciente">' + prio.map(function (n) {
      const p = n.est.paciente; const partes = [];
      if (prioridadMed.indexOf(n) >= 0) partes.push([n.vencidos.find(esMedicamento).marcadoTarde ? "Medicamento: lo marcó tarde" : "Medicamento sin suspender", prioridadMedHTML(n, momento, true)]);
      if (prioridadAyuno.indexOf(n) >= 0) partes.push([n.vencidos.find(esAyuno).marcadoTarde ? "Ayuno: lo marcó tarde" : "Ayuno sin confirmar", prioridadAyunoHTML(n, momento, true)]);
      if (prioridadLimpieza.indexOf(n) >= 0) partes.push([n.vencidos.find(esLimpieza).marcadoTarde ? "Preparación de limpieza: la marcó tarde" : "Preparación de limpieza sin confirmar", prioridadLimpiezaHTML(n, momento, true)]);
      if (noLlegan.indexOf(n) >= 0) { const na = nivelAtraso(n.est, momento);
        partes.push(["30 minutos o más de atraso", '<ul class="med-datos"><li><strong>Debía llegar:</strong> a las ' + formatoHora(horaLlegada(n.est)) + " horas (" + na.min + " min de atraso" + (na.avisado ? "; avisó que llegaría " + na.avisado + " min tarde" : "") + ")</li></ul>" +
          '<p><button type="button" class="secundario" data-pestana="hoy">Registrar la llamada en Hoy</button></p>']); }
      return '<li id="alerta-' + esc(p.id) + '"><h3 class="med-titulo"><strong>' + esc(p.id) + nombrePaciente(p) + "</strong> · Intervención: " + fechaCorta(n.est.fechaCirugia) + "</h3>" +
        '<p class="falta-lista"><strong>Falta:</strong> ' + partes.map(function (x) { return '<span class="etiqueta critico">' + esc(x[0]) + "</span>"; }).join(" ") + "</p>" +
        '<p class="contacto-agenda"><strong>Llamar a:</strong> ' + contactoHTML(p) + "</p>" +
        partes.map(function (x, k) { return '<div class="alerta-parte"><h4>' + (k + 1) + ". " + esc(x[0]) + "</h4>" + x[1] + "</div>"; }).join("") + "</li>"; }).join("") + "</ul>"
      : "<p>No hay pacientes con prioridad alta.</p>") +
    '<h2 id="titulo-necesita" tabindex="-1">Necesita ayuda (' + deListaPantalla.length + ")</h2>" +
    '<p class="ayuda">Intervención en menos de 24 horas y un paso muy importante sin marcar.</p>' +
    (deListaPantalla.length ? resumen(deListaPantalla) : "<p>Nadie de la lista necesita ayuda en este momento.</p>") +
    (deListaPantalla.some(function (n) { return n.soloLlegada && !n.faltan.length; }) ?
      '<p class="nota-suave">La etiqueta gris no es urgente: antes de esa hora no hay nada que hacer. Si pasa la hora y no llega, aparecen las alertas de atraso en Alertas y en la fila de Hoy.</p>' : "");
  if (deGuia.length) alertas += "<h2>Pacientes que usan la guía y necesitan ayuda (" + deGuia.length + ")</h2>" + resumen(deGuia);
  alertas += '<h2 id="titulo-vencidos" tabindex="-1">Pasos muy importantes vencidos sin marcar (' + vencidosAparte.length + ")</h2>" +
    '<p class="ayuda">Extra: la hora del paso ya pasó y el paciente no lo ha marcado, aunque su intervención sea en más de 24 horas. Así enfermería puede llamar a tiempo.</p>' +
    (vencidosAparte.length ? '<ul class="resumen-ayuda">' + vencidosAparte.map(function (n) {
      const p = n.est.paciente;
      return '<li><a href="#pac-' + esc(p.id) + '" data-ir="' + esc(p.id) + '"><strong>' + esc(p.id) + "</strong></a>" + nombrePaciente(p) + " · intervención " +
        fechaHoraEnf(n.est.fechaCirugia) + " · Vencido: " +
        n.vencidos.map(function (f) { return esc(f.titulo) + " (" + esc(f.cuando.charAt(0).toLowerCase() + f.cuando.slice(1)) + ")" + (f.marcadoTarde ? " <strong>Lo marcó tarde: confirmar desde cuándo.</strong>" : ""); }).join(", ") + "</li>"; }).join("") + "</ul>"
      : "<p>No hay pasos muy importantes vencidos fuera de la lista anterior.</p>");
  alertas += "<p>Toque el código de un paciente para ver su ficha, registrar la llamada y dejar observaciones.</p>";
  }
  html += panelPestana("alertas", activa, function () { return bloqueAvisos + alertas; });   // decisión 213: todas las alertas aquí

  // Pestaña Reprogramadas: antes, ahora, motivo y quién la cambió
  html += panelPestana("reagendar", activa, function () { return porReagendarHTML(todos, momento) +
    reprogramadasHTML(porConfirmarFecha(reprogramadas)); });
  // Decisión 213: las reprogramadas confirmadas quedan solo en el calendario de Próximas, marcadas; aquí, las que falta confirmar

  // Pestaña Ayuda: solo los pacientes (o acompañantes) que pidieron que enfermería les llame
  // Decisión 143 (Kathy): "Ayuda" y "Dudas pendientes" en la misma pestaña: primero quién pidió ayuda, después las dudas con el médico
  html += panelPestana("ayuda", activa, function () {
    // Decisión 193: primero los que faltan por llamar; los ya llamados quedan abajo, como registro
    // Decisión 261 (Kathy: "al seleccionar el paciente debería desplegarse en esa misma pantalla y no derivarme a otra";
    // "que el paciente quede con un ticket, así como duda resuelta"): la ficha se abre aquí mismo, bajo el paciente
    const resumenAyuda = function (grupo, atendidos) {
      return '<ul class="resumen-ayuda">' + grupo.slice().sort(porHora).map(function (n) {
        const p = n.est.paciente;
        const consultaPend = recuperar("obs-" + p.id, []).some(function (o) { return esConsulta(o) && !o.resuelta; });
        const estado = !atendidos ? "" : '<p class="obs-resuelta"><span aria-hidden="true">✔</span> <strong>' +
          (consultaPend ? "Llamado. Consulta con el médico pendiente (abajo, en Dudas pendientes)" : n.pidio && n.pidio.duda ? "Duda resuelta" : "Ayuda atendida") +
          "</strong> · llamado a las " + fechaHoraEnf(n.llamado) + "</p>";
        return '<li id="ayuda-' + esc(p.id) + '"><p class="med-titulo"><strong class="sin-corte">' + esc(p.id) + "</strong>" + nombrePaciente(p) + " · " +
          fechaHoraEnf(n.est.fechaCirugia) + "</p>" +
          (n.pidio ? "<p>Pidió que le llamen" + (n.pidio.quien === "acompanante" ? " (a su acompañante)" : "") + " a las " + fechaHoraEnf(new Date(n.pidio.hora)) + (n.pidio.duda ? ". <strong>Duda:</strong> " + esc(n.pidio.duda) : ".") + "</p>" : "") +
          estado +
          '<details class="ficha-ayuda" data-ficha="' + esc(p.id) + '"' + (fichasAyudaAbiertas[p.id] ? " open" : "") + "><summary>" +
          (atendidos ? "Ver la ficha" : "Abrir la ficha para llamar y registrar") + '<span class="solo-lector"> de ' + esc(p.id) + "</span></summary>" +
          '<ul class="pasos agenda">' + tarjetaAgenda(n, momento, true) + "</ul></details></li>"; }).join("") + "</ul>";
    };
    return "<h2>Pacientes que solicitaron ayuda (" + ayudaPendiente.length + ")</h2>" +
      (ayudaPendiente.length ? "<p>Abra la ficha del paciente aquí mismo para llamar, registrar la llamada y dejar observaciones.</p>" + resumenAyuda(ayudaPendiente, false)
        : "<p>" + (solicitaron.length ? "No queda nadie por llamar." : "Nadie ha pedido que le llamen.") + "</p>") +
      (ayudaLlamados.length ? "<h3>Ya llamados (" + ayudaLlamados.length + ")</h3>" + resumenAyuda(ayudaLlamados, true) : "") + dudasHTML(todos);
  });

  html += panelHora() + '<p><a href="#inicio">Volver a la guía del paciente</a></p>';
  return html;
}

// Pasos clave que la enfermera revisa en la llamada del día antes (criterio de Kathy). Nombres tal como vienen en los datos.
const PASOS_CLAVE = ["Suspender el medicamento indicado", "Preparación de limpieza", "Última comida", "Ducha con jabón especial"];
function pasosClaveSinMarcar(est) {
  return est.plan.filter(function (x) { return PASOS_CLAVE.indexOf(x.titulo) !== -1 && !x.hecho; });
}
// Acompañante sin confirmar = no hay teléfono registrado (los datos no lo traen; lo escribe el paciente o la enfermera)
function acompananteSinConfirmar(p) { return !acompanante(p).telefono; }
function formAcompananteEnfHTML(p) {
  const a = acompanante(p);
  const id = esc(p.id);
  return '<details class="como"><summary>Tomar datos del acompañante</summary>' +
    '<form class="form-ac-enf" data-ac-enf="' + id + '">' +
    '<label for="acenf-nombre-' + id + '">Nombre</label><input type="text" id="acenf-nombre-' + id + '" autocomplete="off" autocapitalize="words" class="campo-nombre solo-letras" value="' + esc(a.nombre) + '">' +
    '<label for="acenf-par-' + id + '">Parentesco</label><input type="text" id="acenf-par-' + id + '" autocomplete="off" autocapitalize="sentences" class="campo-parentesco solo-letras" value="' + esc(a.parentesco) + '">' +
    campoTelefonoHTML("acenf-tel-" + id, "Teléfono", "", a.telefono) +
    '<p><button type="submit">Guardar acompañante</button></p><p id="acenf-estado-' + id + '" role="status"></p></form></details>';
}

// Decisión 214 (revisión de enfermería, falla 1): si el paciente no puede en la nueva fecha, se le propone el siguiente cupo libre
function otroCupo(n) {
  const f = n.est.fechaCirugia; const diaSig = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1);   // 2.ª revisión: no el mismo día
  const base = Math.max(cupoReagendar(n.est.paciente.id, ahora()).getTime(), diaSig.getTime());
  return primerCupoLibre(new Date(base), n.est.paciente.id);
}
function reprogramadasHTML(lista) {
  // Decisión 214: dentro de "Por reagendar"; las confirmadas quedan solo en el calendario de Próximas, marcadas "↻ Reprogramada"
  let html = '<h3 id="titulo-reprog">Nueva fecha por confirmar con el paciente (' + lista.length + ")</h3>" +
    "<p>Reprogramadas por enfermería que el paciente todavía no confirma, o que no acepta. Al confirmarla, queda en el calendario de Próximas.</p>";
  if (!lista.length) return html + "<p>No hay fechas por confirmar.</p>";
  return html + '<ul class="pasos agenda">' + lista.map(function (n) {
    const p = n.est.paciente;
    const c = n.est.cambio;
    const porEnf = esReprogramada(n.est);
    const cambiados = n.est.plan.filter(function (x) { return x.cambio; }).length;
    return '<li class="paso" id="rep-' + esc(p.id) + '" tabindex="-1">' +
      '<p class="titulo">' + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
      "<p><strong>Ahora:</strong> " + esc(textoEnf(n.est.fechaCirugia)) + "</p>" +
      "<p><del>Antes: " + esc(textoEnf(n.est.fechaOriginal)) + "</del></p>" +
      "<p><strong>Motivo:</strong> " + esc(c.motivo || "Sin motivo registrado") + "</p>" +
      motivoMedicoHTML(p.id) +
      (porEnf && c.desde ? "<p><strong>Suspende el medicamento desde:</strong> " + esc("el " + textoEnf(fechaDesdeISO(c.desde))) + "</p>" : "") +
      (porEnf && recuperar("conf-med-" + p.id, null) ? "<p><strong>Respondió:</strong> " + esc(quienTexto(recuperar("conf-med-" + p.id))) + ", a las " +
        fechaHoraEnf(recuperar("conf-med-" + p.id).hora) + "</p>" : "") +
      "<p>" + (porEnf ? '<span class="etiqueta">Reprogramada por enfermería</span>' : '<span class="etiqueta">Cambio informado por el centro</span>') +
      " " + cambiados + (cambiados === 1 ? " paso cambió de hora." : " pasos cambiaron de hora.") + "</p>" +
      (porEnf ? confirmacionReprogHTML(p.id, c) : "") +
      (porEnf && confirmacionReprog(c) === "no-acepta" ? (function () { const o = otroCupo(n); return '<p><strong>Otro cupo libre (simulado):</strong> ' + esc(formatoDiaCompleto(o)) + ", a las " + formatoHora(o) +
        ' horas.</p><div class="botones"><button type="button" data-otro-cupo="' + esc(p.id) + '" data-cupo="' + esc(aFechaLocal(o)) + '">Proponer ese cupo</button></div>'; })() : "") +
      "<p>Llamar si es necesario: " + contactoHTML(p) + "</p>" +
      (porEnf ? '<p><button type="button" class="secundario" data-deshacer-reprog="' + esc(p.id) + '">Deshacer reprogramación</button></p>' : "") +
      "</li>"; }).join("") + "</ul>";
}

// Decisión 137 (Kathy): en Reprogramadas, el motivo que dio el médico, para ver por qué se cambió y estar atenta a que no se repita.
// Lo escribe la enfermera (los datos no traen médicos). clave: motivo-medico-<id> = { texto, medico, hora }
function motivoMedicoHTML(id) {
  const r = recuperar("motivo-medico-" + id, null);
  const b = "mm-" + esc(id);
  const form = '<form class="form-motivo-medico" data-mm-id="' + esc(id) + '" novalidate>' +
    '<label for="' + b + '-texto">¿Qué motivo dio el médico?</label><textarea id="' + b + '-texto" rows="2">' + esc(r ? r.texto : "") + "</textarea>" +
    '<label for="' + b + '-medico">Médico (opcional)</label><input type="text" id="' + b + '-medico" autocomplete="off" value="' + esc(r && r.medico ? r.medico : "") + '">' +
    '<p><button type="submit" class="secundario">Guardar motivo del médico</button></p><p role="status"></p></form>';
  if (!r) return '<details class="como"><summary>Agregar el motivo del médico</summary>' + form + "</details>";
  const f = new Date(r.hora);
  return '<p id="' + b + '" tabindex="-1"><strong>Motivo del médico:</strong> ' + esc(r.texto) + (r.medico ? " (" + esc(r.medico) + ")" : "") +
    ". Registrado a las " + fechaHoraEnf(f) + ".</p>" +
    '<details class="como"><summary>Cambiar el motivo del médico</summary>' + form + "</details>";
}

// Decisión 92: ¿el paciente acepta la nueva fecha? (Pendiente / Confirmó / No acepta). Lo registra enfermería o el propio paciente en su guía.
function confirmacionReprogHTML(id, c) {
  const estado = confirmacionReprog(c);
  let html = "<p><strong>Respuesta del paciente:</strong> " + etiquetaConfirmacion(c) + "</p>";
  if (estado !== "confirmo") html += '<div class="botones"><button type="button" data-conf-reprog="' + esc(id) + '" data-estado="confirmo">Confirmó la nueva fecha</button>' +
    (estado !== "no-acepta" ? '<button type="button" class="secundario" data-conf-reprog="' + esc(id) + '" data-estado="no-acepta">No acepta la nueva fecha</button>' : "") + "</div>";
  else html += '<p><button type="button" class="secundario" data-conf-reprog="' + esc(id) + '" data-estado="pendiente">Deshacer confirmación</button></p>';
  if (estado === "no-acepta") html += '<p class="alerta-suave">No acepta la nueva fecha: consulte con el médico qué hacer y busque otro día con el paciente.</p>' +
    consultaMedicoHTML(id, "rep-obs-" + id, true);
  return html;
}

// Llamadas del día antes: todos los pacientes que se intervienen mañana, paso por paso
function verificarPasosHTML(todos, momento) {
  const manana = todos.filter(function (n) { return esManana(n.est.fechaCirugia, momento) && !n.noRealizada; })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const pendientes = manana.filter(function (n) { return !recuperar("verificado-" + n.est.paciente.id, null); });
  const hechas = manana.filter(function (n) { return recuperar("verificado-" + n.est.paciente.id, null); });
  const dia = new Date(momento.getFullYear(), momento.getMonth(), momento.getDate() + 1);
  const fd = formatoDiaCompleto(dia);
  let html = '<h2 id="titulo-llamar">Verificación de preparación: llamadas del día antes</h2>' +
    "<p>Pacientes que se intervienen mañana, " + fd + ". Llame a cada uno, revise cada paso aunque esté marcado (una persona mayor puede marcar por error) y recuérdele lo que falta.</p>" +
    "<h3>Por llamar (" + pendientes.length + ")</h3>";
  html += pendientes.length ? '<ul class="pasos agenda">' + pendientes.map(function (n) {
    const p = n.est.paciente;
    // Verificación de preparación: en vez de "Necesita ayuda", qué pasos clave faltan y si falta confirmar al acompañante (criterio de Kathy)
    const clave = pasosClaveSinMarcar(n.est);
    const sinAc = acompananteSinConfirmar(p);
    const tarde = pasosMarcadosTarde(n.est);   // decisión 222 (revisión v55): también aquí se ve lo marcado tarde
    return '<li class="paso' + (clave.length || sinAc || n.pidio || tarde.length ? " cambio" : "") + '" id="ver-' + esc(p.id) + '" tabindex="-1">' +
      '<p class="titulo"><span class="hora">' + formatoHora(n.est.fechaCirugia) + "</span> · " + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
      (n.pidio ? '<p><span class="etiqueta critico">Pidió que le llamen</span></p>' : "") +
      (clave.length
        ? "<p><strong>No ha marcado:</strong></p><ul class=\"clave\">" + clave.map(function (x) {
            return '<li><span class="etiqueta critico">' + esc(x.titulo) + "</span> " + esc(x.cuando.charAt(0).toLowerCase() + x.cuando.slice(1)) + "</li>"; }).join("") + "</ul>"
        : '<p class="confirmado">✔ Marcó los pasos clave. Confírmelos en la llamada.</p>') +
      (tarde.length ? '<ul class="clave">' + tarde.map(function (x) { return '<li><span class="etiqueta critico">' + esc(x.titulo) + "</span> <strong>Lo marcó tarde: confirmar desde cuándo.</strong> " +
        '<button type="button" class="secundario chico" data-pestana="alertas" data-ir-a="alerta-' + esc(p.id) + '">Ver en Alertas</button></li>'; }).join("") + "</ul>" : "") +
      (sinAc
        ? '<p><span class="etiqueta critico">Acompañante sin confirmar</span> Pregunte quién le acompaña y tome sus datos.</p>' + formAcompananteEnfHTML(p)
        : "") +
      // Decisión 200: teléfonos a la vista, con "Editar teléfonos", también en la llamada del día antes
      '<p class="contacto-agenda"><strong>Llamar a:</strong> ' + contactoHTML(p) + "</p>" +
      (n.pidio && n.pidio.duda ? "<p><strong>Duda:</strong> " + esc(n.pidio.duda) + "</p>" : "") +
      '<details class="como"><summary>Ver los ' + n.est.plan.length + " pasos (" + n.est.plan.filter(function (x) { return !x.hecho; }).length + " sin marcar)</summary><ul>" +
        n.est.plan.map(function (x) {
        return "<li>" + esc(x.titulo) + " (" + esc(x.cuando.charAt(0).toLowerCase() + x.cuando.slice(1)) + ") · " +
          (x.hecho ? "marcó que lo hizo: confirmar" : "<strong>sin marcar: recordar</strong>") + (x.critico ? " · muy importante" : "") + "</li>"; }).join("") + "</ul></details>" +
      (contactoRegistro("diaantes", p.id) && contactoRegistro("diaantes", p.id).estado === "no"
        ? '<p class="sin-contacto"><strong>✖ No pude contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(contactoRegistro("diaantes", p.id).hora)) + " horas). Vuelva a intentar.</p>" : "") +
      // Decisión 262 (Kathy: "deberías poder seleccionar a quién llamaste… es importante en el registro de enfermería")
      '<fieldset class="verif-quien" id="verif-quien-' + esc(p.id) + '" tabindex="-1"><legend>¿Con quién habló?</legend>' +
        '<label class="opcion"><input type="radio" name="verif-quien-' + esc(p.id) + '" value="paciente"> <span>Con el paciente</span></label>' +
        '<label class="opcion"><input type="radio" name="verif-quien-' + esc(p.id) + '" value="acompanante"> <span>Con el acompañante</span></label>' +
        '<p class="error" id="verif-quien-error-' + esc(p.id) + '" role="alert"></p></fieldset>' +
      '<div class="botones"><button type="button" data-verificado="' + esc(p.id) + '">Llamada hecha y pasos verificados</button>' +
      '<button type="button" class="secundario" data-contacto="diaantes" data-id="' + esc(p.id) + '" data-estado="no">No pude contactar</button></div>' +
      noSePresentoHTML(p.id) + obsHTML(p.id, "-ver") + "</li>"; }).join("") + "</ul>"
    : "<p>No quedan llamadas pendientes para mañana.</p>";
  html += "<h3>Llamadas hechas (" + hechas.length + ")</h3>";
  html += hechas.length ? '<ul class="lista-hoy">' + hechas.map(function (n) {
    const p = n.est.paciente;
    const f = new Date(recuperar("verificado-" + p.id)); const q = recuperar("verif-quien-" + p.id, null);
    return '<li><p class="confirmado">✔ <strong>' + formatoHora(n.est.fechaCirugia) + "</strong> · " + esc(p.id) + nombrePaciente(p) + " · llamada hecha" +
      (q ? " con " + (q === "acompanante" ? "el acompañante" : "el paciente") : "") + " a las " + formatoHora(f) + " horas del " + formatoDia(f) + " de " + f.getFullYear() + "</p>" +
      '<p><button type="button" class="secundario" data-verificado="' + esc(p.id) + '" data-deshacer="1">Deshacer</button></p></li>'; }).join("") + "</ul>"
    : "<p>Todavía no hay llamadas hechas.</p>";
  return html;
}

// Decisión 122 (revisión B1): solo se dibuja la pestaña abierta. Con 1000 pacientes, dibujar las 6 pestañas
// juntas hacía una página de 60.000 elementos que tardaba 14 s en abrir.
function panelPestana(id, activa, contenido) {
  const abierta = id === activa;
  const html = abierta ? (typeof contenido === "function" ? contenido() : contenido) : "";
  return '<div class="panel-pestana" role="tabpanel" id="panel-' + id + '" aria-labelledby="tab-' + id + '" tabindex="0"' +
    (abierta ? "" : " hidden") + ">" + html + "</div>";
}

// Teléfonos del paciente y del acompañante en el mismo lugar del aviso (decisión de Kathy: no buscar en otra pestaña).
// Los datos oficiales no traen teléfonos: solo aparecen si el paciente o su acompañante los escribieron en la guía.
function contactoHTML(p) {
  const tel = recuperar("telefono-" + p.id, "");
  const a = acompanante(p);
  const enlace = function (t) { return '<a href="tel:' + esc(t.replace(/[^\d+]/g, "")) + '">' + esc(t) + "</a>"; };   // solo números en el enlace (los de ejemplo dicen "(ficticio)")
  return '<span class="contacto"><span class="contacto-linea"><strong>Paciente:</strong> ' + (tel ? enlace(tel) : "sin teléfono registrado") + "</span>" +
    '<span class="contacto-linea"><strong>Acompañante' + (a.nombre ? " (" + esc(a.nombre) + (a.parentesco ? ", " + esc(a.parentesco) : "") + ")" : "") + ":</strong> " +
    (a.telefono ? enlace(a.telefono) : "sin teléfono registrado") + "</span>" +
    // Decisión 200 (Kathy): botón secundario pequeño para corregir los teléfonos sin salir de la tarjeta
    '<span class="contacto-linea"><button type="button" class="secundario chico editar-tel" data-editar-tel="' + esc(p.id) + '">Editar teléfonos</button></span></span>';
}
// Decisión 200: ventana para editar el teléfono del paciente y del acompañante (dialog nativo: Esc cierra y el foco vuelve)
function abrirEditarTelefonos(id) {
  const p = pacientePorId(id); if (!p) return;
  const a = acompanante(p);
  let d = document.getElementById("dialogo-tel"); if (d) d.remove();
  d = document.createElement("dialog"); d.id = "dialogo-tel"; d.setAttribute("aria-labelledby", "dialogo-tel-titulo");
  d.innerHTML = '<form id="form-editar-tel" novalidate><h2 id="dialogo-tel-titulo">Editar teléfonos de ' + esc(id) + "</h2>" +
    campoTelefonoHTML("edtel-pac", "Teléfono del paciente", "", recuperar("telefono-" + id, "")) +
    campoTelefonoHTML("edtel-ac", "Teléfono del acompañante" + (a.nombre ? " (" + esc(a.nombre) + (a.parentesco ? ", " + esc(a.parentesco) : "") + ")" : ""), "", a.telefono) +
    '<p class="ayuda">Si borra un número, queda como "sin teléfono registrado".</p>' +
    '<div class="botones"><button type="submit">Guardar</button><button type="button" class="secundario" id="edtel-cancelar">Cancelar</button></div>' +
    '<p role="status" id="edtel-estado"></p></form>';
  document.body.appendChild(d);
  const volver = function () { const b = document.querySelector('[data-editar-tel="' + id + '"]'); if (b) b.focus(); };
  d.addEventListener("close", function () { d.remove(); volver(); });
  document.getElementById("edtel-cancelar").addEventListener("click", function () { d.close(); });
  document.getElementById("form-editar-tel").addEventListener("submit", function (e) {
    e.preventDefault(); e.stopPropagation();
    const cp = document.getElementById("edtel-pac"), ca = document.getElementById("edtel-ac");
    const tp = leerTelefono(cp), ta = leerTelefono(ca);
    cp.removeAttribute("aria-invalid"); ca.removeAttribute("aria-invalid");
    if (tp === null || ta === null) {
      const malo = tp === null ? cp : ca;
      document.getElementById("edtel-estado").textContent = (tp === null ? "Paciente: " : "Acompañante: ") + mensajeTelefono(malo);
      malo.setAttribute("aria-invalid", "true"); malo.focus(); return;
    }
    guardar("telefono-" + id, tp);
    guardar("acompanante-" + id, Object.assign({}, recuperar("acompanante-" + id, {}), { nombre: a.nombre, parentesco: a.parentesco, telefono: ta }));
    // Decisión 214 (revisión de enfermería, falla 4): lo que se estaba escribiendo en otro formulario no se pierde al guardar un teléfono
    const borr = guardarBorradores(); d.close(); mostrar(); restaurarBorradores(borr); volver();
    decir("Teléfonos guardados.");
  });
  d.showModal();
  document.getElementById("edtel-pac").focus();
}
document.addEventListener("click", function (e) {
  const b = e.target.closest ? e.target.closest("[data-editar-tel]") : null;
  if (b) abrirEditarTelefonos(b.getAttribute("data-editar-tel"));
});

// Registro de la llamada: contestó o no se pudo contactar al paciente ni al acompañante (decisión de Kathy).
// clave: contacto-<motivo>-<id> = { estado: "si" | "no", hora }
function contactoRegistro(motivo, id) { return recuperar("contacto-" + motivo + "-" + id, null); }
function botonesContactoHTML(motivo, id, textoSi, textoNo) {
  const r = contactoRegistro(motivo, id);
  const ident = "contacto-" + motivo + "-" + esc(id);
  if (r && r.estado === "si") {
    return '<p class="confirmado" id="' + ident + '" tabindex="-1"><strong>✔ ' + (textoSi || "Contestó") + "</strong> a las " + formatoHora(new Date(r.hora)) + " horas.</p>" +
      '<p><button type="button" class="secundario" data-contacto="' + motivo + '" data-id="' + esc(id) + '" data-estado="deshacer">Deshacer</button></p>';
  }
  return (r && r.estado === "no"
      ? '<p class="sin-contacto" id="' + ident + '" tabindex="-1"><strong>✖ No se pudo contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(r.hora)) + " horas). Vuelva a intentar.</p>"
      : "") +
    // Decisión 98: sin "No pude contactar" en la llegada. Decisión 108 (Kathy): en el medicamento SÍ vuelve, "No se pudo contactar al paciente ni al acompañante";
    // la alerta sigue a la vista y dice "Vuelva a intentar"
    '<div class="botones"><button type="button" data-contacto="' + motivo + '" data-id="' + esc(id) + '" data-estado="si">' + (textoSi || "Contestó") + "</button>" +
    (textoNo ? '<button type="button" class="secundario" data-contacto="' + motivo + '" data-id="' + esc(id) + '" data-estado="no">' + textoNo + "</button>" : "") + "</div>";
}

// Reprogramar la intervención cuando no se cumplió la suspensión del medicamento (extra, decisión de Kathy; solo enfermería).
// La nueva fecha mínima sale de los datos: inicio de la suspensión + las horas que indica el paso (desfase_horas).
function aFechaLocal(d) {   // Date -> "2027-01-11T08:00" (formato de los datos y de <input type="datetime-local">)
  const dd = function (n) { return String(n).padStart(2, "0"); };
  return d.getFullYear() + "-" + dd(d.getMonth() + 1) + "-" + dd(d.getDate()) + "T" + dd(d.getHours()) + ":" + dd(d.getMinutes());
}
function pasoMedicamento(procedimiento) {
  return procedimiento.pasos.find(function (x) { return /medicamento/i.test(x.titulo); }) || null;
}
function esReprogramada(est) { return est.cambio && est.cambio.por === "enfermeria"; }
// Cupos de pabellón SIMULADOS: los datos no traen la agenda real. Se usan los horarios de inicio que aparecen en los datos,
// de lunes a viernes, y un cupo está ocupado si otro paciente ya tiene su intervención en ese mismo día y hora.
function cuposDelCentro() {
  const horas = {};
  datos.pacientes.forEach(function (pac) { horas[aFechaLocal(fechaDesdeISO(pac.inicio)).slice(11)] = true; });
  return Object.keys(horas).sort();
}
function primerCupoLibre(minima, idPaciente) {
  const ocupados = {};
  datos.pacientes.forEach(function (pac) { const e = estadoPaciente(pac);   // decisión 217: el cupo de una intervención que no se realizará queda libre
    if (pac.id !== idPaciente && !intervencionNoRealizada(e)) ocupados[aFechaLocal(e.fechaCirugia)] = true; });
  const horas = cuposDelCentro();
  const dia = new Date(minima.getFullYear(), minima.getMonth(), minima.getDate());
  for (let i = 0; i < 60; i++) {
    const d = new Date(dia.getFullYear(), dia.getMonth(), dia.getDate() + i);
    if (d.getDay() === 0 || d.getDay() === 6) continue;          // sin fines de semana (simulado)
    for (let k = 0; k < horas.length; k++) {
      const cupo = fechaDesdeISO(aFechaLocal(d).slice(0, 10) + "T" + horas[k]);
      if (cupo >= minima && !ocupados[aFechaLocal(cupo)]) return cupo;
    }
  }
  return minima;
}
function propuestaReprog(idPaciente, desdeTexto) {
  const est = estadoPaciente(pacientePorId(idPaciente));
  const med = pasoMedicamento(est.procedimiento);
  const desde = fechaDesdeISO(desdeTexto);
  const minima = new Date(desde.getTime() + Math.abs(med.desfase_horas) * 3600000);
  return { desde: desde, minima: minima, cupo: primerCupoLibre(minima, idPaciente), med: med };
}
// Pasos de medicamento (en los datos: "Suspender el medicamento indicado")
function esMedicamento(f) { return /medicamento/i.test(f.titulo); }
function esAyuno(f) { return /última comida/i.test(f.titulo); }
function esLimpieza(f) { return /preparación de limpieza/i.test(f.titulo); }
// Decisión 138: igual que el ayuno, para la "Preparación de limpieza" vencida sin marcar
function prioridadLimpiezaHTML(n, momento, sin) {
  const p = n.est.paciente;
  const id = esc(p.id);
  const f = n.vencidos.find(esLimpieza);
  const horas = Math.floor((momento - f.fecha) / 3600000);
  const r = recuperar("limpieza-" + p.id, null);
  const c = contactoRegistro("limpieza", p.id);
  let html = (sin ? "" : '<p class="med-titulo"><strong>' + id + nombrePaciente(p) + "</strong> · Intervención: " + fechaCorta(n.est.fechaCirugia) + "</p>") +
    '<ul class="med-datos"><li><strong>Preparación de limpieza:</strong> el ' + fechaCorta(f.fecha) + (horas >= 1 ? " (hace " + horas + (horas === 1 ? " hora" : " horas") + ")" : " (hace menos de 1 hora)") + "</li>" + lineaTardeHTML(f) +
    (sin ? "</ul>" : "<li><strong>Llamar a:</strong> " + contactoHTML(p) + "</li></ul>");
  if (r && r.estado === "no") {
    return html + '<p class="sin-contacto" id="limpieza-' + id + '" tabindex="-1"><strong>✖ No tomó la preparación de limpieza</strong> (registrado a las ' + formatoHora(new Date(r.hora)) +
      " horas). Quedó la consulta al médico en Observaciones.</p>" +
      '<p><button type="button" class="secundario" data-limpieza="deshacer" data-id="' + id + '">Deshacer</button></p>';
  }
  return html + (c && c.estado === "no" ? '<p class="sin-contacto" id="contacto-limpieza-' + id + '" tabindex="-1"><strong>✖ No se pudo contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(c.hora)) + " horas). Vuelva a intentar.</p>" : "") +
    '<div class="botones"><button type="button" data-limpieza="si" data-id="' + id + '">Confirmó que la tomó</button>' +
    '<button type="button" class="secundario" data-limpieza="no" data-id="' + id + '">No la tomó</button>' +
    '<button type="button" class="secundario" data-contacto="limpieza" data-id="' + id + '" data-estado="no">No se pudo contactar al paciente ni al acompañante</button></div>';
}
// Decisión 133: tarjeta del ayuno vencido sin marcar (enfermería llama y registra si está en ayuno)
function prioridadAyunoHTML(n, momento, sin) {
  const p = n.est.paciente;
  const id = esc(p.id);
  const f = n.vencidos.find(esAyuno);
  const horas = Math.floor((momento - f.fecha) / 3600000);
  const r = recuperar("ayuno-" + p.id, null);
  const c = contactoRegistro("ayuno", p.id);
  let html = (sin ? "" : '<p class="med-titulo"><strong>' + id + nombrePaciente(p) + "</strong> · Intervención: " + fechaCorta(n.est.fechaCirugia) + "</p>") +
    '<ul class="med-datos"><li><strong>Última comida:</strong> hasta el ' + fechaCorta(f.fecha) + (horas >= 1 ? " (hace " + horas + (horas === 1 ? " hora" : " horas") + ")" : " (hace menos de 1 hora)") + "</li>" + lineaTardeHTML(f) +
    (sin ? "</ul>" : "<li><strong>Llamar a:</strong> " + contactoHTML(p) + "</li></ul>");
  if (r && r.estado === "no") {
    const cf = recuperar("conf-ayuno-" + p.id, null);
    const detalle = cf ? " Respondió " + esc(quienTexto(cf)) + (cf.esta === "si" && cf.desde ? ": en ayuno desde el " + esc(fechaCorta(fechaDesdeISO(cf.desde))) + " horas" : ": no está en ayuno") + "." : "";
    return html + '<p class="sin-contacto" id="ayuno-' + id + '" tabindex="-1"><strong>✖ No cumple el ayuno</strong> (registrado a las ' + formatoHora(new Date(r.hora)) +
      " horas)." + detalle + " Quedó la consulta al médico en Observaciones.</p>" +
      '<p><button type="button" class="secundario" data-ayuno="deshacer" data-id="' + id + '">Deshacer</button></p>';
  }
  return html + (c && c.estado === "no" ? '<p class="sin-contacto" id="contacto-ayuno-' + id + '" tabindex="-1"><strong>✖ No se pudo contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(c.hora)) + " horas). Vuelva a intentar.</p>" : "") +
    ayunoFlujoHTML(n, f);
}
// Decisión 175 (Kathy: "debemos confirmar desde cuándo está en ayuno, la fecha y la hora. Lo mismo que hacemos con el tema del medicamento"):
// 1. Quién respondió 2. ¿Está en ayuno? 3. Desde qué día y hora. Cumple si empezó el ayuno a la hora de la "Última comida" o antes.
function ayunoFlujoHTML(n, f) {
  const p = n.est.paciente;
  const id = esc(p.id);
  const a = acompanante(p);
  const radio = function (nombre, valor, texto) {
    return '<label class="opcion"><input type="radio" name="' + nombre + "-" + id + '" value="' + valor + '"> <span>' + texto + "</span></label>";
  };
  return '<details class="como med-flujo" open><summary>Registrar lo que respondió</summary>' +
    '<form class="form-ayuno" data-ayuno-form="' + id + '" novalidate>' +
    '<div class="med-preguntas">' +
    "<fieldset><legend>1. ¿Quién respondió?</legend>" + radio("ay-quien", "paciente", "El paciente") +
      radio("ay-quien", "acompanante", (a.nombre ? esc(a.nombre) + (a.parentesco ? " (" + esc(a.parentesco) + ")" : "") + ", acompañante" : "El acompañante") +
        "") + "</fieldset>" +   // decisión 202 (Kathy): sin el teléfono aquí; ya está a la izquierda, en "Llamar a"
    "<fieldset><legend>2. ¿Está en ayuno?</legend>" + radio("ay-esta", "si", "Sí, está en ayuno") + radio("ay-esta", "no", "No está en ayuno") + "</fieldset></div>" +
    '<label for="ay-desde-' + id + '">3. ¿Desde qué día y hora está en ayuno?</label>' +
    '<p class="ayuda" id="ay-desde-ayuda-' + id + '">Debía empezar el ayuno a más tardar el ' + fechaCorta(f.fecha) + " horas. Si no está en ayuno, déjelo vacío.</p>" +
    '<input type="datetime-local" id="ay-desde-' + id + '" aria-describedby="ay-desde-ayuda-' + id + '" value="">' +
    // Decisión 195 (Kathy: "y lo mismo con el ayuno"): "Guardar" y "No se pudo contactar" en la misma fila, al final
    '<div class="botones"><button type="submit">Guardar</button>' +
      '<button type="button" class="secundario" data-contacto="ayuno" data-id="' + id + '" data-estado="no">No se pudo contactar al paciente ni al acompañante</button></div>' +
    '<p id="ay-estado-' + id + '" role="status"></p></form></details>';
}
// Decisión 104 (Kathy: "mucha información"): datos clave en líneas cortas, sin repetir "Prioridad alta" (ya lo dice el título)
function fechaCorta(f) { return formatoDiaCompleto(f) + ", " + formatoHora(f); }
function prioridadMedHTML(n, momento, sin) {
  const p = n.est.paciente;
  const pasoDatos = pasoMedicamento(n.est.procedimiento);
  return n.vencidos.filter(esMedicamento).map(function (f) {
    // Días de calendario (no períodos de 24 h): el 11 a las 09:00, un plazo del 10 a las 09:30 es "ayer", no "hoy"
    const dias = Math.round((new Date(momento.getFullYear(), momento.getMonth(), momento.getDate()) - new Date(f.fecha.getFullYear(), f.fecha.getMonth(), f.fecha.getDate())) / 86400000);
    const plazo = pasoDatos ? Math.abs(pasoDatos.desfase_horas) : 0;
    return (sin ? "" : '<p class="med-titulo"><strong>' + esc(p.id) + nombrePaciente(p) + "</strong> · Intervención: " + fechaCorta(n.est.fechaCirugia) + "</p>") +
      '<ul class="med-datos">' +
      "<li><strong>Debía suspender:</strong> desde el " + fechaCorta(f.fecha) + (dias >= 2 ? " (hace " + dias + " días)" : dias === 1 ? " (ayer)" : " (hoy)") +
        (plazo ? " · " + (plazo % 24 === 0 ? plazo / 24 + " días antes" : plazo + " horas antes") : "") + "</li>" + lineaTardeHTML(f) +
      (recuperar("nota-" + p.id + "-" + f.id, "") ? "<li><strong>Anotó el paciente:</strong> " + esc(recuperar("nota-" + p.id + "-" + f.id, "")) + "</li>" : "") +   // decisión 221
      (sin ? "</ul>" : "<li><strong>Llamar a:</strong> " + contactoHTML(p) + "</li></ul>");
  }).join("") + medContactoHTML(p.id) + medFlujoHTML(n, momento);
}
// Decisión 195 (Kathy: "elimina el botón Contestó: lo hablamos"): lo que respondió se registra en el formulario.
// Si no contestó, queda la nota y el formulario sigue abierto para volver a intentar.
function medContactoHTML(id) {
  const r = contactoRegistro("med", id);
  const ident = "contacto-med-" + esc(id);
  if (r && r.estado === "si") {   // registros anteriores a la decisión 195
    return '<p class="confirmado" id="' + ident + '" tabindex="-1"><strong>✔ Contestó</strong> a las ' + formatoHora(new Date(r.hora)) + " horas.</p>";
  }
  return r && r.estado === "no" ? '<p class="sin-contacto" id="' + ident + '" tabindex="-1"><strong>✖ No se pudo contactar</strong> al paciente ni al acompañante (' +
    formatoHora(new Date(r.hora)) + " horas). Vuelva a intentar.</p>" : "";
}
// Decisión 92 (Kathy): un solo recorrido para el medicamento vencido sin marcar.
// 1. Quién respondió (paciente o acompañante) 2. ¿Lo suspendió? 3. Desde cuándo.
// Si cumple el tiempo de suspensión se mantiene la fecha; si no, recién ahí se reprograma (cupo automático u otro día y hora).
function quienTexto(conf) {
  if (!conf) return "";
  return conf.quien === "acompanante" ? (conf.nombre ? conf.nombre + (conf.parentesco ? " (" + conf.parentesco + ")" : "") + ", acompañante" : "el acompañante") : "el paciente";
}
function medFlujoHTML(n, momento) {
  const p = n.est.paciente;
  const med = n.est.plan.find(esMedicamento);
  const pasoDatos = pasoMedicamento(n.est.procedimiento);
  if (!med || !pasoDatos) return "";
  const id = esc(p.id);
  const a = acompanante(p);
  const radio = function (nombre, valor, texto) {
    return '<label class="opcion"><input type="radio" name="' + nombre + "-" + id + '" value="' + valor + '" data-med-flujo="' + id + '"> <span>' + texto + "</span></label>";
  };
  // Decisión 195 (Kathy): el registro queda abierto (también después de "No se pudo contactar", para volver a intentar),
  // la opción del acompañante muestra su teléfono y, si ya está escrito, no se pide de nuevo
  // Decisión 202 (Kathy): sin repetir el teléfono en la opción; ya está a la izquierda, en "Llamar a"
  const telAc = "";
  return '<details class="como med-flujo" open><summary>Registrar lo que respondió</summary>' +
    '<form class="form-med" data-med="' + id + '" novalidate>' +
    '<div class="med-preguntas">' +
    "<fieldset><legend>1. ¿Quién respondió?</legend>" + radio("med-quien", "paciente", "El paciente") +
      radio("med-quien", "acompanante", (a.nombre ? esc(a.nombre) + (a.parentesco ? " (" + esc(a.parentesco) + ")" : "") + ", acompañante" : "El acompañante") + telAc) + "</fieldset>" +
    "<fieldset><legend>2. ¿Suspendió el medicamento?</legend>" + radio("med-susp", "si", "Sí, ya lo suspendió") + radio("med-susp", "no", "Todavía no lo suspende") + "</fieldset></div>" +
    // Decisión 128 (Kathy: "aquí debería poder también registrar al acompañante"): si respondió el acompañante,
    // la enfermera anota o corrige su nombre, parentesco y teléfono en la misma llamada (es opcional)
    (a.telefono ? "" : '<div id="med-ac-box-' + id + '" class="med-ac" hidden><p class="ayuda">Datos del acompañante (opcional, si los da en la llamada):</p>' +
      '<label for="med-ac-nombre-' + id + '">Nombre</label><input type="text" id="med-ac-nombre-' + id + '" autocomplete="off" autocapitalize="words" class="campo-nombre solo-letras" value="' + esc(a.nombre) + '">' +
      '<label for="med-ac-par-' + id + '">Parentesco</label><input type="text" id="med-ac-par-' + id + '" autocomplete="off" autocapitalize="sentences" class="campo-parentesco solo-letras" value="' + esc(a.parentesco) + '">' +
      campoTelefonoHTML("med-ac-tel-" + id, "Teléfono del acompañante", "", a.telefono) + "</div>") +
    '<div id="med-desde-box-' + id + '" hidden><label for="med-desde-' + id + '" id="med-desde-label-' + id + '">3. ¿Desde qué día y hora lo suspendió?</label>' +
      '<input type="datetime-local" id="med-desde-' + id + '" data-med-flujo="' + id + '" value=""></div>' +
    '<div id="med-resultado-' + id + '" class="med-resultado" aria-live="polite"></div>' +
    '<div id="med-reprog-box-' + id + '" hidden>' +
      '<fieldset><legend>4. Nueva fecha de la intervención</legend>' + radio("med-fecha", "auto", "Usar el cupo propuesto") + radio("med-fecha", "otra", "Proponer otro día y hora") + "</fieldset>" +
      '<div id="med-otra-box-' + id + '" hidden><label for="med-otra-' + id + '">Otro día y hora</label>' +
        '<p class="ayuda" id="med-otra-ayuda-' + id + '"></p>' +
        '<input type="datetime-local" id="med-otra-' + id + '" aria-describedby="med-otra-ayuda-' + id + '"></div>' +
      '<p class="nota-suave">Cupos simulados: los datos del desafío no traen la agenda de pabellón. Se usan los horarios de los datos, de lunes a viernes, sin topar con otro paciente.</p>' +
    "</div>" +
    // Decisión 195: "Guardar" y "No se pudo contactar" en la misma fila, al final (sin "Contestó: lo hablamos")
    '<div class="botones"><button type="submit" id="med-boton-' + id + '">Guardar</button>' +
      '<button type="button" class="secundario" data-contacto="med" data-id="' + id + '" data-estado="no">No se pudo contactar al paciente ni al acompañante</button></div>' +
    '<p id="med-estado-' + id + '" role="status"></p></form></details>';
}
// Lee el formulario y dice si cumple el tiempo de suspensión
function evaluarMed(id) {
  const est = estadoPaciente(pacientePorId(id));
  const med = est.plan.find(esMedicamento);
  const f = document.querySelector('form[data-med="' + id + '"]');
  const val = function (nombre) { const r = f.querySelector('input[name="' + nombre + "-" + id + '"]:checked'); return r ? r.value : ""; };
  const campo = document.getElementById("med-desde-" + id);
  const r = { est: est, med: med, quien: val("med-quien"), susp: val("med-susp"), fecha: val("med-fecha") || "auto", desdeTexto: campo.value };
  if (!r.susp || !r.desdeTexto) return r;
  r.desde = fechaDesdeISO(r.desdeTexto);
  r.cumple = r.susp === "si" && r.desde <= med.fecha;
  if (!r.cumple) r.pr = propuestaReprog(id, r.desdeTexto);
  return r;
}
// Decisión 221 (revisión v54, falla 6): si todavía no lo suspende, la fecha en que lo suspenderá no puede haber pasado
const FECHA_MED_PASADA = "Esa fecha ya pasó. Si todavía no lo suspende, escriba desde cuándo lo va a suspender, de ahora en adelante.";
function fechaMedPasada(r) { return r.susp === "no" && !!r.desde && r.desde.getTime() < ahora().getTime() - UNA_HORA; }
function actualizarMed(id) {
  const r = evaluarMed(id);
  const caja = document.getElementById("med-desde-box-" + id);
  const res = document.getElementById("med-resultado-" + id);
  const rep = document.getElementById("med-reprog-box-" + id);
  const boton = document.getElementById("med-boton-" + id);
  const campo = document.getElementById("med-desde-" + id);
  caja.hidden = !r.susp;
  const cajaAc = document.getElementById("med-ac-box-" + id);
  if (cajaAc) cajaAc.hidden = r.quien !== "acompanante";
  if (r.susp) {
    document.getElementById("med-desde-label-" + id).textContent = r.susp === "si" ? "3. ¿Desde qué día y hora lo suspendió?" : "3. ¿Desde qué día y hora lo va a suspender?";
    if (r.susp === "no" && campo.dataset.tipo !== "no") { campo.value = aFechaLocal(ahora()); campo.dataset.tipo = "no"; return actualizarMed(id); }
    if (r.susp === "si" && campo.dataset.tipo === "no") { campo.value = aFechaLocal(r.med.fecha); campo.dataset.tipo = "si"; return actualizarMed(id); }
  }
  rep.hidden = true; boton.textContent = "Guardar"; res.innerHTML = "";
  if (!r.desde) return;
  if (fechaMedPasada(r)) { res.innerHTML = '<p class="alerta-suave"><strong>' + FECHA_MED_PASADA + "</strong></p>"; return; }   // decisión 221
  if (r.cumple) {
    res.innerHTML = '<p class="confirmado"><strong>✔ Cumple el tiempo de suspensión.</strong> Se mantiene la fecha de la intervención.</p>';
    boton.textContent = "Marcar como suspendido y mantener la fecha";
    return;
  }
  const min = Math.round((r.desde - r.med.fecha) / 60000);
  const h = Math.floor(min / 60), m = min % 60;
  const atraso = (h ? h + (h === 1 ? " hora" : " horas") : "") + (h && m ? " y " : "") + (m || !h ? m + (m === 1 ? " minuto" : " minutos") : "");
  res.innerHTML = '<p class="alerta-suave"><strong>✖ No cumple el tiempo de suspensión</strong> ' +
    (r.susp === "si" ? "(lo suspendió " + atraso + " tarde)." : "(todavía no lo suspende).") +
    "<br>La intervención puede ser desde el " + fechaCorta(r.pr.minima) + ".</p>" +
    "<p><strong>Cupo propuesto:</strong> " + fechaCorta(r.pr.cupo) + " (primer cupo libre).</p>";
  document.getElementById("med-otra-ayuda-" + id).textContent = "Debe ser desde el " + formatoDiaCompleto(r.pr.minima) + " a las " + formatoHora(r.pr.minima) + " horas.";
  document.getElementById("med-otra-box-" + id).hidden = r.fecha !== "otra";
  const otra = document.getElementById("med-otra-" + id);
  if (!otra.value) otra.value = aFechaLocal(r.pr.cupo);
  rep.hidden = false;
  boton.textContent = "Reprogramar y avisar al paciente";
}
// Estado de la nueva fecha: pendiente (aún no responde), confirmo o no-acepta
function confirmacionReprog(cambio) { return (cambio && cambio.confirmacion) || "pendiente"; }
function etiquetaConfirmacion(cambio) {
  const c = confirmacionReprog(cambio);
  if (c === "confirmo") return '<span class="etiqueta">✔ El paciente confirmó la nueva fecha' + (cambio.confirmadoPor ? " (" + esc(cambio.confirmadoPor) + ")" : "") + "</span>";
  if (c === "no-acepta") return '<span class="etiqueta critico">El paciente no acepta la nueva fecha</span>';
  return '<span class="etiqueta leve">Nueva fecha pendiente de confirmar</span>';
}

// Decisión 94 (Kathy): "No se presentó" en vez de "No ingresó", y se pide el motivo
// Decisión 212 (Kathy: "cuando marcas no se presentó… se genere como una pestaña nueva… pacientes por reagendar o pendientes de reagendar
// procedimiento. Y si definitivamente desisten…"): quien no se presentó queda "Por reagendar" hasta que se le dé otra fecha
// (cupo simulado) o se cierre como "No se realizará", con el motivo.
const MOTIVOS_NO_SE_REALIZA = ["No quiere el procedimiento", "Lo suspendió el médico tratante", "Se operó en otro centro", "Otro motivo"];
function porConfirmarFecha(reprogramadas) {
  return reprogramadas.filter(function (n) { return esReprogramada(n.est) && confirmacionReprog(n.est.cambio) !== "confirmo"; });
}
function totalReagendar(todos, reprogramadas, momento) {
  return porReagendar(todos).length + sinCerrarAnteriores(todos, momento).length + porConfirmarFecha(reprogramadas).length;
}
function porReagendar(todos) {
  return todos.filter(function (n) { const ing = recuperar("ingreso-" + n.est.paciente.id, null);
    return ing && ing.estado === "no" && !recuperar("no-se-realiza-" + n.est.paciente.id, null); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
}
// Nueva fecha: el primer cupo libre (simulado) que deja tiempo para toda la preparación (el paso más anticipado)
function cupoReagendar(idPaciente, momento) {
  const est = estadoPaciente(pacientePorId(idPaciente));
  const horas = Math.max.apply(null, est.procedimiento.pasos.map(function (x) { return Math.abs(x.desfase_horas || 0); }).concat([24]));
  // Decisión 221 (revisión v54, falla 5): si se suspendió antes del día, la nueva fecha no puede quedar antes de la original
  const f = est.fechaCirugia; const diaSig = new Date(f.getFullYear(), f.getMonth(), f.getDate() + 1);
  return primerCupoLibre(new Date(Math.max(momento.getTime() + horas * 3600000, diaSig.getTime())), idPaciente);
}
function porReagendarHTML(todos, momento) {
  const lista = porReagendar(todos);
  const cerrados = todos.filter(function (n) { return recuperar("no-se-realiza-" + n.est.paciente.id, null); });
  let h = '<h2 id="titulo-reagendar" tabindex="-1">Por reagendar</h2>' +
    "<p>Cada caso queda aquí hasta que enfermería le dé otra fecha o lo cierre porque la intervención no se realizará.</p>" +
    sinCerrarHTML(sinCerrarAnteriores(todos, momento)) +
    "<h3>No se realizó o no se realizará en su fecha (" + lista.length + ")</h3>";
  h += lista.length ? '<ul class="pasos agenda">' + lista.map(function (n) {
    const p = n.est.paciente; const id = esc(p.id); const ing = recuperar("ingreso-" + p.id); const cupo = cupoReagendar(p.id, momento);
    return '<li class="paso" id="reag-' + id + '" tabindex="-1"><p class="titulo">' + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
      "<p>" + (ing.antes ? "Estaba para el " : "Era el ") + esc(formatoDiaCompleto(n.est.fechaCirugia)) + ", a las " + formatoHora(n.est.fechaCirugia) + ' horas. <span class="etiqueta critico">' + textoNoRealizo(ing) + "</span>" +
      (ing.motivo ? " · Motivo: " + esc(ing.motivo) + (ing.detalle ? ". " + esc(ing.detalle) : "") : "") + "</p>" +
      '<p class="contacto-agenda"><strong>Llamar a:</strong> ' + contactoHTML(p) + "</p>" +
      (medSuspendidoOVencido(n.est) ? '<p class="aviso-motivo"><strong>Medicamento:</strong> ' + (n.est.plan.find(esMedicamento).hecho ? "lo marcó como suspendido" : "debía suspenderlo desde el " + esc(fechaCorta(n.est.plan.find(esMedicamento).fecha))) +
        ".</p>" : "") +   // decisiones 221 y 243 (sin instrucción sobre el medicamento)
      // Decisión 214 (revisión de enfermería, falla 3): según el motivo, no se ofrece el cupo de inmediato
      (ing.motivo === "No quiere operarse" || ing.motivo === "Decidió no operarse" ? '<p class="aviso-motivo"><strong>No quiere operarse.</strong> Confírmelo con el paciente y, si se mantiene, cierre el caso con "No se realizará".</p>'
        : MOTIVOS_CON_AUTORIZACION.indexOf(ing.motivo) >= 0 && !ing.autorizado ? '<p class="aviso-motivo"><strong>' + esc(ing.motivo) + ".</strong> Esperando al médico: antes de darle otra fecha, el médico tratante debe autorizarla.</p>" +
          '<div class="botones"><button type="button" data-autorizo="' + id + '">Registrar que el médico autorizó otra fecha</button></div>'
        : (ing.autorizado ? '<p class="confirmado">✔ El médico autorizó otra fecha (registrado el ' + esc(formatoDia(new Date(ing.autorizado))) + ", " + formatoHora(new Date(ing.autorizado)) + " horas).</p>" : "") +
          "<p><strong>Primer cupo libre (simulado):</strong> " + esc(formatoDiaCompleto(cupo)) + ", a las " + formatoHora(cupo) + " horas. Deja tiempo para toda la preparación.</p>" +
          '<div class="botones"><button type="button" data-reagendar="' + id + '" data-cupo="' + esc(aFechaLocal(cupo)) + '">' + "Reagendar en ese cupo</button></div>") +
      '<p><button type="button" class="secundario chico" data-ingreso="deshacer" data-id="' + id + '">Deshacer "' + textoNoRealizo(ing) + '"</button></p>' +
      '<details class="como no-se-realiza"' + (ing.motivo === "No quiere operarse" || ing.motivo === "Decidió no operarse" ? " open" : "") + '><summary>No se realizará</summary><form class="form-no-se-realiza" data-no-se-realiza="' + id + '" novalidate><fieldset><legend>¿Por qué no se realizará?</legend>' +
      MOTIVOS_NO_SE_REALIZA.map(function (m) { return '<label class="opcion"><input type="radio" name="nsr-' + id + '" value="' + esc(m) + '"> <span>' + esc(m) + "</span></label>"; }).join("") +
      '</fieldset><label for="nsr-det-' + id + '">Detalle</label><p class="ayuda" id="nsr-det-ayuda-' + id + '">Opcional. Si eligió "Otro motivo", escríbalo aquí.</p>' +
      '<input type="text" id="nsr-det-' + id + '" aria-describedby="nsr-det-ayuda-' + id + '" autocomplete="off">' +
      '<p><button type="submit" class="secundario">Cerrar: no se realizará</button></p><p id="nsr-estado-' + id + '" role="status"></p></form></details></li>'; }).join("") + "</ul>"
    : "<p>No hay pacientes por reagendar.</p>";
  h += "<h3>No se realizará (" + cerrados.length + ")</h3>";
  h += cerrados.length ? '<ul class="lista-hoy">' + cerrados.map(function (n) { const p = n.est.paciente; const c = recuperar("no-se-realiza-" + p.id);
    return "<li><p><strong>" + esc(p.id) + "</strong>" + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p><p>" + esc(c.motivo) + (c.detalle ? ". " + esc(c.detalle) : "") +
      " (registrado el " + esc(formatoDia(new Date(c.hora))) + ", " + formatoHora(new Date(c.hora)) + ' horas)</p><p><button type="button" class="secundario" data-deshacer-nsr="' + esc(p.id) + '">Deshacer</button></p></li>'; }).join("") + "</ul>"
    : "<p>Ningún caso cerrado.</p>";
  return h;
}

// Decisión 217 (Kathy: "5, arréglalo. Totalmente de acuerdo"): "No se realizó" reemplaza a "No se presentó" y se puede marcar
// antes del día ("No se realizará en esa fecha"), para que el cupo quede libre para otro paciente.
const MOTIVOS_SOLO_EL_DIA = ["No llegó y no se pudo contactar", "Llegó muy tarde y no se pudo operar"];
const MOTIVOS_NO_REALIZO = ["Se enfermó", "Problema de traslado", "No tenía la preparación completa (por ejemplo, el medicamento o el ayuno)",
  "El médico la suspendió por ahora", "La suspendió el centro", "No quiere operarse", "Otro motivo"];
const MOTIVOS_CON_AUTORIZACION = ["Se enfermó", "El médico la suspendió por ahora"];   // sin cupo hasta que el médico autorice
const MOTIVOS_NO_PRESENTO = MOTIVOS_SOLO_EL_DIA.concat(MOTIVOS_NO_REALIZO);   // nombre antiguo, se mantiene para no romper referencias
function antesDelDia(est, momento) { return est.fechaCirugia >= new Date(momento.getFullYear(), momento.getMonth(), momento.getDate() + 1); }
function textoNoRealizo(ing) { return ing && ing.antes ? "No se realizará en esa fecha" : "No se realizó"; }
function noSePresentoHTML(idPaciente) {
  const id = esc(idPaciente); const est = estadoPaciente(pacientePorId(idPaciente)); const antes = antesDelDia(est, ahora());
  const motivos = antes ? MOTIVOS_NO_REALIZO : MOTIVOS_NO_PRESENTO;
  return '<details class="como no-presento"><summary>' + (antes ? "No se realizará en esa fecha" : "No se realizó") + "</summary>" +
    '<form class="form-nopres" data-nopres="' + id + '" novalidate><fieldset><legend>¿Qué pasó?</legend>' +
    motivos.map(function (m) {
      return '<label class="opcion"><input type="radio" name="nopres-' + id + '" value="' + esc(m) + '"> <span>' + esc(m) + "</span></label>"; }).join("") +
    "</fieldset>" +
    '<label for="nopres-det-' + id + '">Detalle</label><p class="ayuda" id="nopres-det-ayuda-' + id + '">Opcional. Si eligió "Otro motivo", escríbalo aquí.</p>' +
    '<input type="text" id="nopres-det-' + id + '" aria-describedby="nopres-det-ayuda-' + id + '" autocomplete="off">' +
    (antes ? '<p class="ayuda">El cupo queda libre para otro paciente y el caso pasa a "Por reagendar".</p>' : "") +
    '<p><button type="submit" class="secundario">' + (antes ? "Registrar que no se realizará en esa fecha" : "Registrar que no se realizó") + '</button></p><p id="nopres-estado-' + id + '" role="status"></p></form></details>';
}

// Agenda de intervenciones de hoy: quién ya llegó a admisión y quién no ha llegado
// Decisión 208 (revisión de enfermería, falla 5): una intervención de días anteriores (hasta 7) sin registro de ingreso
// no desaparece a medianoche; queda "Sin cerrar" hasta que enfermería marque si ingresó o no se presentó.
function sinCerrarAnteriores(todos, momento) {
  const inicioHoy = new Date(momento.getFullYear(), momento.getMonth(), momento.getDate());
  // Decisión 214 (Kathy: "quien no llegó y quedó sin registro… debería quedar pendiente como reagendar"): sin límite de días,
  // queda a la vista en "Por reagendar" hasta que enfermería registre si ingresó o no se presentó.
  return todos.filter(function (n) { const f = n.est.fechaCirugia;
    return f < inicioHoy && !recuperar("ingreso-" + n.est.paciente.id, null); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
}
function sinCerrarHTML(lista) {
  if (!lista.length) return "";
  return '<div class="sin-cerrar"><h3><span class="etiqueta critico">Sin cerrar</span> Intervenciones de días anteriores sin registro de ingreso (' + lista.length + ")</h3>" +
    '<ul class="lista-hoy">' + lista.map(function (n) { const p = n.est.paciente; const lleg = recuperar("llegada-" + p.id, null);
      return "<li><p><strong>" + esc(formatoDiaCompleto(n.est.fechaCirugia)) + ", " + formatoHora(n.est.fechaCirugia) + "</strong> · " + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
        "<p>" + (lleg ? "Avisó que llegó a las " + formatoHora(new Date(lleg)) + " horas, pero no se registró si ingresó." : "No hay registro de llegada ni de ingreso.") + "</p>" +
        '<p class="contacto-agenda">' + contactoHTML(p) + "</p>" +
        '<div class="botones"><button type="button" data-ingreso="si" data-id="' + esc(p.id) + '">Ingresó</button></div>' +
        noSePresentoHTML(p.id) + "</li>"; }).join("") + "</ul></div>";
}

// Decisión 210 (Kathy: "lo primero que debería ver son los pacientes que tienen agendados hoy día", "los segundos son las alertas
// y las alertas prioritarias", "después… los pacientes que tienen que confirmar para el día siguiente"): pestaña "Hoy" en ese orden.
// Cada fila dice qué falta para cerrarla y, si hay que llamar, trae los teléfonos y dónde registrar la respuesta (decisión 211).
function estadoLlegadaHoy(n, momento) {
  const id = n.est.paciente.id; const ing = recuperar("ingreso-" + id, null); const na = nivelAtraso(n.est, momento);
  if (ing && ing.estado === "si") return ['<span class="etiqueta">✔ Ingresó</span>', "Cerrada"];
  if (ing) return ['<span class="etiqueta critico">' + textoNoRealizo(ing) + "</span>", "Cerrada"];
  if (recuperar("llegada-" + id, null)) return ['<span class="etiqueta">Llegó al centro</span>', "Para cerrar falta: marcar Ingresó"];
  if (na && na.nivel === "leve") return [etiquetaAtraso(na), "Esperar. Para cerrar falta: Ingresó o No se realizó"];
  if (na) return [etiquetaAtraso(na), vieneEnCamino(id) ? "Viene en camino. Para cerrar falta: Ingresó o No se realizó" : "Llamar. Para cerrar falta: Ingresó o No se realizó"];
  if (recuperar("atraso-" + id, null)) return ['<span class="etiqueta">Avisó atraso: ' + textoAtraso(recuperar("atraso-" + id).min) + "</span>", "Esperar. Para cerrar falta: Ingresó o No se realizó"];
  return ["Aún no es su hora de llegada", "Para cerrar falta: Ingresó o No se realizó"];
}
// Decisión 211 (Kathy: "como acá con esta visión yo llamo al paciente"): si va atrasado, en la misma fila están los teléfonos
// y dónde registrar la respuesta ("Viene en camino" o "Ya llegó, lo confirmé por teléfono"), además de "Ingresó" y "No se presentó".
function pendientesClinicosHTML(n) {   // decisión 215 (falla 1): lo clínico sin confirmar se ve en la fila aunque esté cerrada
  const vistos = {}; const l = [];
  (n.vencidos || []).concat(n.faltan || []).forEach(function (f) { if ((esMedicamento(f) || esAyuno(f) || esLimpieza(f) || f.critico) && !vistos[f.id]) { vistos[f.id] = true; l.push(f.titulo); } });
  return l.length ? '<p><span class="etiqueta critico">Sin confirmar: ' + esc(l.join(", ").toLowerCase()) + '</span> <button type="button" class="secundario chico" data-pestana="alertas">Ver en Alertas</button></p>' : "";
}
function queHacerHoyHTML(n, momento, e) {
  const p = n.est.paciente; const id = esc(p.id);
  if (e[1] === "Cerrada") return "Cerrada" + pendientesClinicosHTML(n);
  const na = nivelAtraso(n.est, momento); const r = contactoRegistro("llegada", p.id);
  let h = "<p>" + esc(e[1]) + "</p>";
  if (na && !recuperar("llegada-" + p.id, null)) {
    if (r && r.estado === "si") h += '<p class="confirmado">✔ Llamado: viene en camino (' + formatoHora(new Date(r.hora)) + " horas).</p>";
    else h += '<p class="contacto-agenda"><strong>Llamar a:</strong> ' + contactoHTML(p) + "</p>" +
      '<p class="botones-fila"><button type="button" class="chico" data-contacto="llegada" data-id="' + id + '" data-estado="si">Viene en camino</button>' +
      ' <button type="button" class="secundario chico" data-llego-tel="' + id + '">Ya llegó (lo confirmé por teléfono)</button></p>';
  }
  return h + '<p class="botones-fila"><button type="button" class="chico" data-ingreso="si" data-id="' + id + '">Ingresó</button>' +
    ' <button type="button" class="secundario chico" data-abrir-nopres="' + id + '">No se realizó</button></p>';
}
// Decisión 213 (Kathy: "en la primera pestaña tiene que mostrar los pacientes de hoy. Cuando yo me muevo a alertas, ahí… todas las alertas"):
// "Hoy" muestra solo a los pacientes de hoy, las intervenciones de días anteriores sin cerrar y, plegado, el detalle de llegadas.
function panelHoyHTML(todos, momento) {
  const hoy = todos.filter(function (n) { return mismoDia(n.est.fechaCirugia, momento); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const fd = formatoDiaCompleto(momento);
  let h = '<section class="hoy-1" aria-labelledby="t-hoy-1"><h2 id="t-hoy-1">Pacientes de hoy, ' + esc(fd) + " (" + hoy.length + ")</h2>";
  h += hoy.length ? '<table class="tabla-hoy"><thead><tr><th scope="col">Intervención</th><th scope="col">Paciente</th><th scope="col">Debe llegar</th><th scope="col">Estado</th><th scope="col">Qué hacer</th></tr></thead><tbody>' +
    hoy.map(function (n) { const p = n.est.paciente; const e = estadoLlegadaHoy(n, momento); const debe = horaLlegada(n.est);
      return '<tr id="fila-hoy-' + esc(p.id) + '" tabindex="-1"><td><strong>' + formatoHora(n.est.fechaCirugia) + "</strong></td><td>" + esc(p.id) + nombrePaciente(p) + "<br><span class=\"chico-texto\">" + esc(n.est.procedimiento.nombre) + "</span>" + registroEnfermeriaHTML(p.id) + "</td><td>" + (debe ? formatoHora(debe) : "—") + "</td><td>" + e[0] + "</td><td>" + queHacerHoyHTML(n, momento, e) + (e[1] !== "Cerrada" ? pendientesClinicosHTML(n) : "") + "</td></tr>"; }).join("") + "</tbody></table>"
    : "<p>No hay intervenciones hoy.</p>";
  h += "</section>";
  if (hoy.length) h += '<details class="hoy-detalle"><summary>Abrir el detalle de llegadas de hoy: atrasos avisados, ingresos y "No se realizó"</summary>' + agendaHoyHTML(todos, momento) + "</details>";
  return h;
}

function agendaHoyHTML(todos, momento) {
  const hoy = todos.filter(function (n) { return mismoDia(n.est.fechaCirugia, momento); })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const ing = function (n) { return recuperar("ingreso-" + n.est.paciente.id, null); };
  const pendientes = hoy.filter(function (n) { return !ing(n); });
  const ingresaron = hoy.filter(function (n) { return ing(n) && ing(n).estado === "si"; });
  const noIngresaron = hoy.filter(function (n) { return ing(n) && ing(n).estado === "no"; });
  const fd = formatoDiaCompleto(momento);
  const linea = function (n) {
    const p = n.est.paciente;
    return "<p><strong>" + formatoHora(n.est.fechaCirugia) + "</strong> · " + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + etiquetasAyuda(n) + "</p>";
  };
  let html = '<section class="hoy" aria-labelledby="titulo-hoy"><h2 id="titulo-hoy">Agenda de intervenciones de hoy</h2>' +
    "<p>" + fd.charAt(0).toUpperCase() + fd.slice(1) + " · " + hoy.length + (hoy.length === 1 ? " intervención" : " intervenciones") + "</p>";
  if (!hoy.length) return html + "<p>No hay intervenciones hoy.</p></section>";

  html += '<div class="hoy-columnas"><div><h3>Por ingresar (' + pendientes.length + ")</h3>";
  html += pendientes.length ? '<ul class="lista-hoy">' + pendientes.map(function (n) {
    const p = n.est.paciente;
    const debe = horaLlegada(n.est);
    const avisó = recuperar("llegada-" + p.id, null);
    const na = nivelAtraso(n.est, momento);
    const llamar = na && na.nivel !== "leve";
    return "<li>" + linea(n) +
      (debe ? "<p>Debe llegar a las " + formatoHora(debe) + " horas" + (na ? " " + etiquetaAtraso(na) : "") + "</p>" : "") +
      (avisó ? '<p class="confirmado">' + (recuperar("llegada-por-" + p.id, "") === "enfermeria"
        ? "Enfermería confirmó por teléfono que llegó, a las " : "El paciente avisó que llegó a las ") + formatoHora(new Date(avisó)) + " horas.</p>" : "") +
      (!avisó && recuperar("atraso-" + p.id, null) ? "<p><strong>Avisó que llegará más tarde:</strong> llegará " + textoAtraso(recuperar("atraso-" + p.id).min) +
        " tarde (avisó a las " + formatoHora(new Date(recuperar("atraso-" + p.id).hora)) + " horas).</p>" : "") +
      (!avisó ? '<p class="contacto-agenda">' + contactoHTML(p) + "</p>" : "") +
      (!avisó && (llamar || vieneEnCamino(p.id)) ? botonesContactoHTML("llegada", p.id, "Viene en camino") +
        '<p><button type="button" data-llego-tel="' + esc(p.id) + '">Ya llegó (lo confirmé por teléfono)</button></p>' : "") +
      '<div class="botones"><button type="button" data-ingreso="si" data-id="' + esc(p.id) + '">Ingresó</button></div>' +
      noSePresentoHTML(p.id) + "</li>"; }).join("") + "</ul>"
    : "<p>No quedan pacientes por ingresar.</p>";
  html += "</div><div><h3>Ingresaron (" + ingresaron.length + ")</h3>";
  html += ingresaron.length ? '<ul class="lista-hoy">' + ingresaron.map(function (n) {
    const f = new Date(ing(n).hora);
    return '<li class="confirmado">' + linea(n) + "<p>✔ Ingresó a las " + formatoHora(f) + " horas</p>" +
      '<p><button type="button" class="secundario" data-ingreso="deshacer" data-id="' + esc(n.est.paciente.id) + '">Deshacer</button></p></li>'; }).join("") + "</ul>"
    : "<p>Todavía no ingresa nadie.</p>";
  html += "<h3>No se realizó (" + noIngresaron.length + ")</h3>";
  html += noIngresaron.length ? '<ul class="lista-hoy">' + noIngresaron.map(function (n) {
    const f = new Date(ing(n).hora);
    return "<li>" + linea(n) + '<p><span class="etiqueta critico">' + textoNoRealizo(ing(n)) + "</span> registrado a las " + formatoHora(f) + " horas</p>" +
      (ing(n).motivo ? "<p><strong>Motivo:</strong> " + esc(ing(n).motivo) + (ing(n).detalle ? ". " + esc(ing(n).detalle) : "") + "</p>" : "") +
      '<p><button type="button" class="secundario" data-ingreso="deshacer" data-id="' + esc(n.est.paciente.id) + '">Deshacer</button></p></li>'; }).join("") + "</ul>"
    : "<p>Ninguna intervención marcada como no realizada.</p>";
  return html + "</div></div></section>";
}

// Una intervención en la agenda de enfermería: hora, estado y lo que hay que hacer
// Decisión 214 (Kathy: "que al menos registre las acciones de enfermería que se han hecho. Contactar, llamar, todas esas cosas.
// El registro clínico propiamente tal… no corresponde al desafío"). Se arma solo con lo que enfermería ya marcó en la guía.
// Es un registro propio de la guía (simulado); conectarlo con la ficha clínica electrónica es un paso futuro.
const NOMBRE_CONTACTO = { med: "Llamada por el medicamento", ayuno: "Llamada por el ayuno", limpieza: "Llamada por la preparación de limpieza",
  llegada: "Llamada por la llegada", general: "Llamada", diaantes: "Llamada del día antes", duda: "Llamada por la duda" };
// Lo ya registrado se guarda en bitacora-<id> antes de que un cambio de fecha borre las marcas; "Deshacer" también deja constancia.
function archivarAcciones(id, extra) {
  const b = recuperar("bitacora-" + id, []) || [];
  const ya = {}; b.forEach(function (e) { ya[e.hora + e.texto] = true; });
  accionesActuales(id).forEach(function (e) { const h = e.hora.toISOString(); if (!ya[h + e.texto]) { b.push({ hora: h, texto: e.texto }); ya[h + e.texto] = true; } });
  if (extra) b.push({ hora: ahora().toISOString(), texto: extra });
  guardar("bitacora-" + id, b.slice(-300));
}
function accionesEnfermeria(id) {
  const ya = {}; const l = [];
  (recuperar("bitacora-" + id, []) || []).forEach(function (e) { ya[e.hora + e.texto] = true; l.push({ hora: new Date(e.hora), texto: e.texto }); });
  accionesActuales(id).forEach(function (e) { if (!ya[e.hora.toISOString() + e.texto]) l.push(e); });
  return l.sort(function (x, y) { return x.hora - y.hora; });
}
function accionesActuales(id) {
  const est = estadoPaciente(pacientePorId(id)); const l = [];
  const add = function (hora, texto) { if (hora) l.push({ hora: new Date(hora), texto: texto }); };
  Object.keys(NOMBRE_CONTACTO).forEach(function (m) { const c = recuperar("contacto-" + m + "-" + id, null);
    if (c) add(c.hora, NOMBRE_CONTACTO[m] + ": " + (c.estado === "si" ? (m === "llegada" ? "contestó, viene en camino." : "contestó.") : "no se pudo contactar al paciente ni al acompañante.")); });
  const porEnf = recuperar("por-enf-" + id, {}) || {};
  Object.keys(porEnf).forEach(function (k) { const paso = est.plan.find(function (x) { return x.id === k; });
    add(porEnf[k].hora, "Confirmó " + (paso ? "«" + paso.titulo + "»" : "un paso") + ": " + String(porEnf[k].detalle).replace(/con usted/g, "con el paciente")); });
  const cm = recuperar("conf-med-" + id, null);
  if (cm && !Object.keys(porEnf).some(function (k) { const x = est.plan.find(function (y) { return y.id === k; }); return x && esMedicamento(x); }))
    add(cm.hora, "Llamada por el medicamento: habló con " + (cm.quien === "acompanante" ? "el acompañante" + (cm.nombre ? " " + cm.nombre : "") : "el paciente") + "; la suspensión no cumple el plazo indicado.");
  const ca = recuperar("conf-ayuno-" + id, null);
  if (ca && ca.esta !== "si") add(ca.hora, "Llamada por el ayuno: habló con " + (ca.quien === "acompanante" ? "el acompañante" + (ca.nombre ? " " + ca.nombre : "") : "el paciente") + "; no está en ayuno.");
  const v = recuperar("verificado-" + id, null); const vq = recuperar("verif-quien-" + id, null);   // decisión 262: a quién se llamó
  if (v) add(v, vq ? "Llamada del día antes: confirmó los pasos por teléfono con " + (vq === "acompanante" ? "el acompañante." : "el paciente.") : "Llamada del día antes registrada como hecha.");
  let pid = recuperar("ayuda-" + id, null); const ll = recuperar("llamado-" + id, null);   // decisión 265: la llamada por el pedido de ayuda
  if (typeof pid === "string") pid = { hora: pid, quien: "paciente", duda: "" };
  if (ll && pid) {
    const pend = (recuperar("obs-" + id, []) || []).some(function (o) { return esConsulta(o) && !o.resuelta; });
    add(ll, "Llamó por el pedido de ayuda" + (pid.quien === "acompanante" ? " (al acompañante)." : " (al paciente).") +
      (pid.duda ? (pend ? " La duda queda como consulta pendiente con el médico." : " Se resolvió la duda del paciente.") : ""));
  }
  (recuperar("obs-" + id, []) || []).forEach(function (o) { add(o.hora, "Observación: " + o.texto);
    if (o.resuelta) add(o.resuelta, "Duda resuelta" + (o.respuesta ? " (" + o.respuesta + ")" : "") + "; se avisó " + (o.aviso === "acompanante" ? "al acompañante." : "al paciente.")); });
  const c = est.cambio;
  if (c && c.por === "enfermeria") add(c.hora, "Reprogramó la intervención para el " + formatoDiaCompleto(est.fechaCirugia) + ", " + formatoHora(est.fechaCirugia) + " horas. Motivo: " + c.motivo + ".");
  if (c) (c.historial || []).forEach(function (x) { add(x.hora, "El paciente no aceptó la fecha del " + formatoDiaCompleto(new Date(x.nuevo_inicio)) + "; se propuso otro cupo."); });
  if (c && c.confirmadoPor) add(c.confirmacionHora || c.hora, "Nueva fecha confirmada (" + c.confirmadoPor + ").");
  if (c && c.confirmacion === "no-acepta") add(c.confirmacionHora || c.hora, "Quedó registrado que el paciente no acepta la nueva fecha.");
  if (recuperar("llegada-por-" + id, "") === "enfermeria") add(recuperar("llegada-" + id, null), "Confirmó por teléfono que el paciente llegó.");
  const ing = recuperar("ingreso-" + id, null);
  if (ing) add(ing.hora, ing.estado === "si" ? "Registró el ingreso." : "Registró que la intervención " + (ing.antes ? "no se realizará en esa fecha" : "no se realizó") + ". Motivo: " + (ing.motivo || "sin motivo") + (ing.detalle ? " (" + ing.detalle + ")" : "") + ".");
  const nsr = recuperar("no-se-realiza-" + id, null);
  if (nsr) add(nsr.hora, "Cerró el caso: no se realizará. Motivo: " + nsr.motivo + (nsr.detalle ? " (" + nsr.detalle + ")" : "") + ".");
  return l.sort(function (x, y) { return x.hora - y.hora; });
}
function registroEnfermeriaHTML(id) {
  const est = estadoPaciente(pacientePorId(id)); const p = est.paciente; const l = accionesEnfermeria(id);
  const nh = l.filter(function (x, i) { return !i || fechaHoraEnf(x.hora) !== fechaHoraEnf(l[i - 1].hora); }).length;   // decisión 265: cuenta las entradas que se ven
  return '<details class="registro-enf"><summary>Registro de acciones de enfermería (' + nh + ")</summary>" +
    '<p class="chico-texto"><strong>' + esc(p.id) + "</strong>" + nombrePaciente(p) + " · " + esc(est.procedimiento.nombre) + " · intervención programada: " +
    esc(formatoDiaCompleto(est.fechaCirugia)) + ", " + formatoHora(est.fechaCirugia) + " horas · enfermería: " + esc(NOMBRE_ENFERMERA) + " (usuario de demostración).</p>" +
    // Decisión 265 (Kathy: "hay cosas que se repiten en el registro"): lo hecho a la misma hora queda en una sola entrada
    (l.length ? '<ol class="registro-lista">' + (function () { const g = [];
      l.forEach(function (x) { const h = fechaHoraEnf(x.hora); if (g.length && g[g.length - 1].h === h) g[g.length - 1].t.push(x.texto); else g.push({ h: h, t: [x.texto] }); });
      return g.map(function (x) { return "<li><strong>" + esc(x.h) + "</strong> · " + esc(x.t.join(" ")) + " <em>Registró: " + esc(NOMBRE_ENFERMERA) + "</em></li>"; }).join(""); })() + "</ol>"
      : "<p>Todavía no hay acciones de enfermería registradas.</p>") +
    '<p class="ayuda">Se llena solo con lo que se marca en esta guía. Es una simulación: no es el registro clínico ni está conectado a la ficha clínica electrónica (eso sería un paso siguiente).</p></details>';
}
function tarjetaAgenda(n, momento, enAyuda) {
  const p = n.est.paciente;
  const manana = esManana(n.est.fechaCirugia, momento);
  const verificado = recuperar("verificado-" + p.id, null);
  const etiquetas = [];
  if (n.faltan.length) etiquetas.push('<span class="etiqueta critico">Necesita ayuda</span>');
  if (n.pidio && !enAyuda) etiquetas.push('<span class="etiqueta critico">Pidió que le llamen</span>');   // decisión 265: en Ayuda y dudas ya sale arriba
  const medV = n.vencidos && n.vencidos.some(esMedicamento);
  const ayunoV = n.vencidos && n.vencidos.some(esAyuno);
  if (medV) etiquetas.push('<span class="etiqueta critico">Prioridad alta: medicamento sin suspender</span>');
  if (ayunoV) etiquetas.push('<span class="etiqueta critico">' + (recuperar("ayuno-" + p.id, null) ? "No cumple el ayuno" : "Prioridad alta: ayuno sin confirmar") + "</span>");
  const limpV = n.vencidos && n.vencidos.some(esLimpieza);
  if (limpV) etiquetas.push('<span class="etiqueta critico">' + (recuperar("limpieza-" + p.id, null) ? "No tomó la preparación de limpieza" : "Prioridad alta: preparación de limpieza sin confirmar") + "</span>");
  if (!medV && !ayunoV && !limpV && !n.faltan.length && n.vencidos && n.vencidos.length) etiquetas.push('<span class="etiqueta critico">Paso importante vencido</span>');
  if (manana && !verificado) etiquetas.push('<span class="etiqueta">Llamar hoy (día antes)</span>');
  if (verificado) etiquetas.push('<span class="etiqueta">✔ Llamada del día antes hecha</span>');
  const na = nivelAtraso(n.est, momento);
  if (na) etiquetas.push(etiquetaAtraso(na));
  // Decisión 215: también en días anteriores se ve qué pasó (antes decía "Sin alertas" y se contradecía con Por reagendar)
  const yaPaso = n.est.fechaCirugia < new Date(momento.getFullYear(), momento.getMonth(), momento.getDate());
  const ingreso = recuperar("ingreso-" + p.id, null);   // decisión 217: también antes del día
  const nsr = recuperar("no-se-realiza-" + p.id, null);
  if (nsr) etiquetas.push('<span class="etiqueta">No se realizará: ' + esc(nsr.motivo.toLowerCase()) + "</span>");
  else if (yaPaso && !ingreso) etiquetas.push('<span class="etiqueta critico">Sin registro de ingreso: ver Por reagendar</span>');
  else if (yaPaso && ingreso && ingreso.estado === "no") etiquetas.push('<span class="etiqueta critico">Por reagendar</span>');
  if (ingreso) etiquetas.push(ingreso.estado === "si" ? '<span class="etiqueta">✔ Ingresó</span>' : '<span class="etiqueta critico">' + textoNoRealizo(ingreso) + (ingreso.motivo ? ": " + esc(ingreso.motivo.toLowerCase()) : "") + "</span>");
  else if (mismoDia(n.est.fechaCirugia, momento) && recuperar("llegada-" + p.id, null)) etiquetas.push('<span class="etiqueta">Avisó que llegó</span>');
  else if (mismoDia(n.est.fechaCirugia, momento) && recuperar("atraso-" + p.id, null)) etiquetas.push('<span class="etiqueta">Avisó atraso: ' + textoAtraso(recuperar("atraso-" + p.id).min) + "</span>");
  if (esReprogramada(n.est)) { etiquetas.push('<span class="etiqueta">Reprogramada</span>'); etiquetas.push(etiquetaConfirmacion(n.est.cambio)); }
  const confAy = recuperar("conf-ayuno-" + p.id, null);
  if (confAy && confAy.esta === "si" && confAy.desde && !recuperar("ayuno-" + p.id, null)) etiquetas.push('<span class="etiqueta">✔ Ayuno confirmado por ' + esc(quienTexto(confAy)) + ", desde las " + formatoHora(fechaDesdeISO(confAy.desde)) + "</span>");
  const confMed = recuperar("conf-med-" + p.id, null);
  if (confMed && confMed.cumple !== false) etiquetas.push('<span class="etiqueta">✔ Medicamento confirmado por ' + esc(quienTexto(confMed)) + ", a las " + formatoHora(new Date(confMed.hora)) + "</span>");
  if (!etiquetas.length) etiquetas.push('<span class="etiqueta">Sin alertas</span>');

  let html = '<li class="paso' + (n.faltan.length || n.pidio ? " cambio" : "") + '" id="pac-' + esc(p.id) + '" tabindex="-1">' +
    '<p class="titulo"><span class="hora">' + formatoHora(n.est.fechaCirugia) + "</span> · " + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
    "<p>" + etiquetas.join(" ") + "</p>" +
    (esReprogramada(n.est) ? '<p class="confirmado"><strong>Reprogramada por enfermería</strong> (' + esc((n.est.cambio.motivo || "sin motivo registrado").charAt(0).toLowerCase() + (n.est.cambio.motivo || "sin motivo registrado").slice(1)) + '). Antes: ' +
      esc(textoEnf(n.est.fechaOriginal)) + '.</p><p><button type="button" class="secundario" data-deshacer-reprog="' + esc(p.id) + '">Deshacer reprogramación</button></p>' : "") +
    '<p class="contacto-agenda"><strong>Llamar a:</strong> ' + contactoHTML(p) + "</p>";   // decisión 200

  if (n.pidio && !enAyuda) {   // decisión 265: en Ayuda y dudas el pedido y la duda ya salen arriba
    html += "<p><strong>Pidió que le llamen</strong> a las " + fechaHoraEnf(new Date(n.pidio.hora)) + ".</p>" +
      "<p><strong>Llamar a:</strong> " + (n.pidio.quien === "acompanante" ? "su acompañante" : "el paciente") + "</p>" +
      (n.pidio.duda ? "<p><strong>Duda:</strong> " + esc(n.pidio.duda) + "</p>" : "");
  }
  if (n.faltan.length) {
    html += "<p><strong>No ha marcado:</strong></p><ul>" + n.faltan.map(function (f) {
      return "<li>" + esc(f.titulo) + " (" + esc(f.cuando.charAt(0).toLowerCase() + f.cuando.slice(1)) + ")" +
        (f.fecha > momento ? " · <em>todavía no es la hora: recordar</em>" : "") + "</li>"; }).join("") + "</ul>" +
      (function () { const h = Math.floor((n.est.fechaCirugia - momento) / 3600000);   // decisión 215: "Falta 1 hora", no "Faltan 1 horas"
        return n.est.fechaCirugia <= momento ? "" : h < 1 ? "<p>Falta menos de 1 hora para la intervención.</p>" : "<p>" + (h === 1 ? "Falta 1 hora" : "Faltan " + h + " horas") + " para la intervención.</p>"; })();
  }
  if ((n.faltan.length || n.pidio) && (!manana || (enAyuda && n.pidio)) && !verificado) {   // decisión 261: en Ayuda y dudas se registra ahí mismo   // el día antes, una sola llamada cubre todo (botón de abajo)
    // Los datos no traen teléfonos: la enfermera llama desde la ficha y registra aquí que ya llamó
    html += (n.faltan.length ? n.llamadoVigente : n.llamado)   // decisión 221
      ? (enAyuda ? "" : '<p class="confirmado"><strong>✔ Llamado</strong> a las ' + fechaHoraEnf(new Date(n.llamado)) + "</p>") +   // decisión 265
        '<p><button type="button" class="secundario" data-llamado="' + esc(p.id) + '" data-deshacer="1">Deshacer</button></p>'
      : (contactoRegistro("general", p.id) && contactoRegistro("general", p.id).estado === "no"
          ? '<p class="sin-contacto"><strong>✖ No pude contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(contactoRegistro("general", p.id).hora)) + " horas). Vuelva a intentar.</p>" : "") +
        '<div class="botones"><button type="button" data-llamado="' + esc(p.id) + '">Registrar que ya llamé</button>' +
        '<button type="button" class="secundario" data-contacto="general" data-id="' + esc(p.id) + '" data-estado="no">No pude contactar</button></div>';
  }
  if (manana && !verificado) {
    html += '<p><button type="button" class="secundario" data-pestana="llamar">Verificar su preparación (llamada del día antes)</button></p>';
  }
  // Decisión 217: desde la ficha se puede registrar, antes del día, que no se realizará en esa fecha
  if (antesDelDia(n.est, momento) && !recuperar("ingreso-" + p.id, null) && !recuperar("no-se-realiza-" + p.id, null)) html += noSePresentoHTML(p.id);
  return html + obsHTML(p.id) + registroEnfermeriaHTML(p.id) + "</li>";
}

// Panel para demostrar la app en el Build Day (no es parte de lo que ve el paciente real)
function panelHora(dentro) {
  const fija = recuperar("ahora-demo", null);
  return (dentro ? "" : '<details class="demo"><summary>Modo demostración</summary>') +
    '<form id="form-hora"><label for="hora-demo">Hora actual simulada</label>' +
    '<input type="datetime-local" id="hora-demo" value="' + esc(fija || datos.ahoraEnfermera || "2027-01-11T09:00") + '">' +
    '<div class="botones"><button type="submit">Usar esta hora</button>' +
    '<button type="button" class="secundario" id="hora-real">Usar la hora real</button></div></form>' + (dentro ? "" : "</details>");
}

function panelDemo(est) {
  const cambio = datos.cambios.find(function (c) { return c.paciente_id === est.paciente.id; });
  return '<details class="demo"><summary>Modo demostración</summary>' +
    (cambio && !est.cambio ? '<p><button type="button" id="simular-cambio">Simular cambio de fecha ' + palabraPaciente(est).dela + '</button></p>' : "") +
    (est.cambio ? '<p><button type="button" class="secundario" id="deshacer-cambio">Volver a la fecha original</button></p>' : "") +
    '<p><button type="button" class="secundario" id="salir">Salir y escribir otro código</button></p>' +
    panelHora(true) +
    // El paciente no ve la entrada de enfermería. En la demostración se llega desde aquí o desde enfermeria.html.
    // Decisión 149: si entró por el enlace exclusivo del paciente (paciente.html), este enlace tampoco aparece.
    (soloPaciente() ? "" : '<p><a href="#enfermera" id="enlace-enfermeria">Ver la pantalla de enfermería</a></p>') + "</details>";
}

// Enlace del plan para el acompañante. Decisión 152: si entró por el enlace de pacientes, el enlace también pasa por
// paciente.html (así quien lo recibe tampoco comparte datos con Supabase) y, en el caso del cambio de hora, lo lleva.
function enlacePlan(est) {
  if (soloPaciente()) {
    const dir = location.origin + location.pathname.replace(/[^/]*$/, "");
    const caso = est.paciente.id === "PAC-062" && recuperar("cambio-PAC-062", null) ? "&caso=cambio" : "";
    return dir + "paciente.html?codigo=" + encodeURIComponent(est.paciente.codigo) + caso + "#simple";
  }
  return location.origin + location.pathname + "?codigo=" + encodeURIComponent(est.paciente.codigo) + "#simple";
}

// Decisión 149: paciente.html marca la pestaña como "solo paciente" (demo.html lo quita)
// Decisión 204 (Kathy: "desmarcar los pasos ya hechos e indicar que como el procedimiento se cambió, los pasos también cambiaron"):
// si cambia la fecha o la hora, todos los pasos quedan sin marcar. Lo marcado antes no se borra del registro: queda en el cambio.
function reiniciarPasosPorCambio(id) {
  const p = pacientePorId(id); if (!p) return [];
  const antes = recuperar("marcados-" + id, marcadosIniciales(p)).slice();
  archivarAcciones(id);   // decisión 214: el registro de acciones de enfermería no se pierde al cambiar la fecha
  guardar("marcados-" + id, []);   // lista vacía (no borrar la clave: si no, volverían las marcas de los datos de ejemplo)
  ["por-enf-", "visto-enf-", "tarde-", "conf-med-", "conf-ayuno-", "ayuno-", "limpieza-", "verificado-", "verif-quien-", "llegada-", "llegada-por-", "atraso-",
     "contacto-med-", "contacto-ayuno-", "contacto-limpieza-", "contacto-llegada-", "contacto-general-", "contacto-diaantes-", "llamado-"]
    .forEach(function (k) { almacen.removeItem(k + id); });
  return antes;
}
// Al deshacer el cambio (solo en la demostración o "Deshacer reprogramación"), vuelven las marcas que tenía
function restaurarMarcasDelCambio(id) {
  const c = recuperar("cambio-" + id, null);
  if (c && Array.isArray(c.marcadosAntes)) guardar("marcados-" + id, c.marcadosAntes);
}
function avisoPasosDesmarcadosHTML(est, enLinea) {
  const c = est.cambio;
  if (!c || !c.pasosDesmarcados) return "";
  if (enLinea) return ' <span class="aviso-desmarcados">Sus pasos quedaron sin marcar: márquelos de nuevo al hacerlos.</span>';
  // Decisión 220 (R2): una línea. Antes eran tres y la fecha del siguiente paso quedaba a 736 px
  return '<p class="aviso-desmarcados">Sus pasos quedaron sin marcar: márquelos de nuevo al hacerlos.</p>';
}

// Decisión 165 (Kathy): en el enlace de prueba la persona parte de cero, sin pasos marcados. Los datos de ejemplo
// del desafío traen pasos ya marcados (por ejemplo "Preparar sus documentos" de PAC-062); en la demo se mantienen (CA7).
function marcadosIniciales(paciente) {
  return window.MODO_PRUEBA ? [] : (paciente.pasos_marcados || []);
}

// Decisión 157: en paciente.html?caso=cambio el ejemplo del número es 062 (el caso al que le cambiaron la hora).
function casoCambioPrueba() {
  try { return !!window.MODO_PRUEBA && new URLSearchParams(location.search).get("caso") === "cambio"; } catch (e) { return false; }
}

function soloPaciente() {
  // Decisión 155: la marca también queda en localStorage, por si se abre otra pestaña en el mismo teléfono
  if (MODO_PRUEBA) return true;
  try { return sessionStorage.getItem("solo-paciente") === "1" || localStorage.getItem("solo-paciente") === "1"; } catch (e) { return false; }
}

/* ---------- 6. Navegar entre pantallas ---------- */
const TITULOS = { "como-usar": "Cómo se usa esta guía", inicio: "Mi siguiente paso", plan: "Todo mi plan", simple: "Compartir con mi acompañante", ayuda: "Pedir ayuda", enfermera: "Enfermería" };

/* ---------- Login SIMULADO (decisión 107, elegido por Kathy) ----------
   Sin servidor no hay seguridad real: todo se descarga al navegador. Esto muestra cómo sería el ingreso.
   Paciente: clave de 4 números que crea la primera vez y que puede cambiar en "Ver mis datos".
   Decisión 145 (Kathy): ya no se sugieren los 4 primeros números del RUT, porque así la clave es más fácil de adivinar.
   Se guarda en este navegador como resumen SHA-256, no como texto.
   Enfermería: usuario y clave de demostración, la sesión dura mientras la pestaña esté abierta. */
// Decisión 263 (Kathy: un usuario personal, para que el registro diga quién registró): usuario katherine.azocar, clave demo2026
const CLAVE_ENF = ["2f5e1d1c23b810fd4528789cd6d4e4b9eb87f5808c265524230004ff3b5e8e8a", "simple-e21c4833"];   // resumen de "guia|katherine.azocar|demo2026" (SHA-256 y respaldo)
const NOMBRE_ENFERMERA = "Katherine Azócar G.";   // nombre que aparece en el registro de acciones (usuario de demostración)
// Decisión 264 (Kathy: "colocar el año para todo"): en enfermería, hora de 24 horas con "horas" y la fecha con el año
function textoEnf(d) { d = new Date(d); return formatoDiaCompleto(d) + " a las " + formatoHora(d) + " horas"; }   // decisión 264: enfermería, 24 horas y con año
function fechaHoraEnf(d) { d = new Date(d); return formatoHora(d) + " horas del " + formatoDia(d) + " de " + d.getFullYear(); }
let pacienteEnClave = null;      // paciente que escribió su número y falta su clave
let intentosFallidos = 0, bloqueadoHasta = 0;
function sesionGet(k) { try { return sessionStorage.getItem(k); } catch (e) { return memoria["s-" + k] || null; } }
function sesionSet(k, v) { try { sessionStorage.setItem(k, v); } catch (e) { memoria["s-" + k] = v; } }
function sesionDel(k) { try { sessionStorage.removeItem(k); } catch (e) { delete memoria["s-" + k]; } }
async function resumen(texto) {
  if (window.crypto && crypto.subtle && window.TextEncoder) {
    const buf = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(texto));
    return Array.from(new Uint8Array(buf)).map(function (b) { return b.toString(16).padStart(2, "0"); }).join("");
  }
  let h = 5381; for (let i = 0; i < texto.length; i++) h = ((h * 33) ^ texto.charCodeAt(i)) >>> 0;   // respaldo si el navegador no trae crypto.subtle
  return "simple-" + h.toString(16);
}
function resumenPin(id, pin) { return resumen("guia|" + id + "|" + pin); }
function tieneClave(id) { return !!recuperar("pin-" + id, null); }
function bloqueado() { return Date.now() < bloqueadoHasta; }
function registrarFallo() {
  intentosFallidos++;
  if (intentosFallidos >= 5) { bloqueadoHasta = Date.now() + 30000; intentosFallidos = 0; return " Escribió mal la clave 5 veces: espere 30 segundos para intentar de nuevo."; }
  return "";
}
function campoPinHTML(id, etiqueta, ayuda, autocompletar) {
  return '<label for="' + id + '">' + etiqueta + "</label>" + (ayuda ? '<p class="ayuda" id="' + id + '-ayuda">' + ayuda + "</p>" : "") +
    '<input type="password" class="pin" id="' + id + '" inputmode="numeric" maxlength="4" autocomplete="' + autocompletar + '"' + (ayuda ? ' aria-describedby="' + id + '-ayuda"' : "") + ">";
}
const MOSTRAR_CLAVE = '<label class="opcion mostrar-clave"><input type="checkbox" data-mostrar-clave> <span>Mostrar la clave mientras escribo</span></label>';
function pantallaClave(id, error) {
  document.getElementById("menu").hidden = true;
  const crear = !tieneClave(id);
  return '<h1 tabindex="-1">' + (crear ? "Cree su clave" : "Escriba su clave") + "</h1>" +
    '<p>Número de Historia Clínica: <strong>' + esc(id) + "</strong></p>" +
    // Decisión 150 (Kathy: "no tan exigente", "es para una demo"): solo pide crear la clave, sin advertencias
    (crear ? '<p>Cree una clave de 4 números. Después la puede cambiar en "Ver mis datos".</p>' : "") +
    '<form id="form-clave" data-id="' + esc(id) + '" novalidate>' +
    (error ? '<p class="error" id="clave-error" role="alert">' + esc(error) + "</p>" : "") +
    campoPinHTML("pin", crear ? "Su nueva clave (4 números)" : "Su clave (4 números)", "", crear ? "new-password" : "current-password") +
    (crear ? campoPinHTML("pin2", "Escriba la clave otra vez", "", "new-password") : "") + MOSTRAR_CLAVE +
    '<p><button type="submit" class="ancho">' + (crear ? "Guardar mi clave y entrar" : "Entrar") + "</button></p></form>" +
    (crear ? "" : '<details class="como"' + (claveBloqueada(id) ? " open" : "") + '><summary>¿Olvidó su clave?</summary><p>Pida ayuda a enfermería para crear una nueva.</p>' +
      '<p class="nota-suave">Solo en esta demostración: puede borrar la clave guardada en este teléfono y crear otra.</p>' +
      '<p><button type="button" class="secundario" data-borrar-clave="' + esc(id) + '">Borrar la clave y crear una nueva</button></p></details>') +
    '<p><button type="button" class="secundario" id="clave-volver">Volver</button></p>';
}
function cambiarClaveHTML(id) {
  return '<details class="como"><summary>Cambiar mi clave</summary><form id="form-cambiar-clave" data-id="' + esc(id) + '" novalidate>' +
    (tieneClave(id) ? campoPinHTML("pin-actual", "Clave actual", "", "current-password") : "") +
    campoPinHTML("pin-nueva", "Clave nueva (4 números)", "", "new-password") + campoPinHTML("pin-nueva2", "Escriba la clave nueva otra vez", "", "new-password") + MOSTRAR_CLAVE +
    '<p><button type="submit">Cambiar mi clave</button></p><p id="cambiar-clave-estado" role="status"></p></form></details>' +
    '<p><button type="button" class="secundario" id="cerrar-sesion-pac">Cerrar sesión</button></p>';
}
function pantallaLoginEnfermeria(error) {
  document.getElementById("menu").hidden = true;
  return '<h1 tabindex="-1">Ingreso de enfermería</h1>' +
    '<form id="form-login-enf" novalidate>' + (error ? '<p class="error" id="login-error" role="alert">' + esc(error) + "</p>" : "") +
    '<label for="enf-usuario">Usuario</label><input type="text" id="enf-usuario" autocomplete="username" autocapitalize="none">' +
    '<label for="enf-clave">Clave</label><input type="password" id="enf-clave" autocomplete="current-password">' +
    '<p><button type="submit">Entrar</button></p></form>' +
    '<p class="nota-suave"><strong>Para la demostración:</strong> usuario <strong>katherine.azocar</strong> y clave <strong>demo2026</strong>. Es un ingreso simulado: sin servidor no hay seguridad real (ver README, sección "Supuestos, límites y seguridad").</p>';
}
function sesionEnfermeria() { return sesionGet("sesion-enfermeria") === "1"; }
function pinValido(v) { return /^\d{4}$/.test(v); }
// Decisión 146 (revisión de ciberseguridad, NIST SP 800-63B-4 y OWASP): no se aceptan claves fáciles de adivinar.
// NIST pide una lista de claves bloqueadas para los PIN (por ejemplo 123456) y que no se usen datos propios de la cuenta.
function claveFacil(pin, id) {
  const d = pin.split("").map(Number);
  if (/^(\d)\1{3}$/.test(pin)) return true;                                                    // 0000, 1111, …
  if (d.every(function (x, i) { return i === 0 || x === d[i - 1] + 1; })) return true;          // 0123, 1234, …
  if (d.every(function (x, i) { return i === 0 || x === d[i - 1] - 1; })) return true;          // 4321, 9876, …
  if (pin[0] === pin[2] && pin[1] === pin[3]) return true;                                       // 1212, 2020, …
  if (pin[0] === pin[1] && pin[2] === pin[3]) return true;                                       // 1122, 7788, …
  const numero = normalizarCodigo(id).replace(/[^0-9]/g, "");
  return !!numero && pin === numero.padStart(4, "0").slice(-4);                                   // su número de Historia Clínica (PAC-061 → 0061)
}
// Decisión 150: en la demostración NO se bloquean las claves fáciles, para que cualquier persona la pruebe sin trabas
// (Kathy: le parecía demasiado exigente para un adulto mayor). En uso real se dejaría en true (NIST SP 800-63B-4 y OWASP).
const BLOQUEAR_CLAVES_FACILES = false;
const CLAVE_FACIL = "Esa clave es muy fácil de adivinar (por ejemplo 1234, 1111, 1212 o su número de Historia Clínica). Elija otros 4 números.";
// Decisión 146: los intentos fallidos se cuentan por paciente y quedan guardados en este teléfono (antes se perdían al recargar).
// Desde el 5.º, hay que esperar cada vez más (30 segundos, 1, 2, 4 y 8 minutos). Al 10.º la clave se bloquea (NIST: no más de 10 para un PIN).
const MAX_FALLOS = 10;
function fallosDe(id) { const f = recuperar("intentos-" + id, null); return f && typeof f.n === "number" ? f : { n: 0, hasta: 0 }; }
function claveBloqueada(id) { return fallosDe(id).n >= MAX_FALLOS; }
function esperaDe(id) { return Math.max(0, fallosDe(id).hasta - Date.now()); }
function textoEspera(ms) { const s = Math.ceil(ms / 1000); return s < 60 ? s + " segundos" : Math.ceil(s / 60) + (Math.ceil(s / 60) === 1 ? " minuto" : " minutos"); }
const CLAVE_BLOQUEADA = "Por seguridad, su clave se bloqueó después de 10 intentos. Pida ayuda a enfermería para crear una nueva.";
function registrarFalloPac(id) {
  const f = fallosDe(id); f.n++;
  if (f.n >= MAX_FALLOS) { f.hasta = 0; guardar("intentos-" + id, f); return " " + CLAVE_BLOQUEADA; }
  if (f.n >= 5) f.hasta = Date.now() + 30000 * Math.pow(2, f.n - 5);
  guardar("intentos-" + id, f);
  const quedan = MAX_FALLOS - f.n;
  return (f.n >= 5 ? " Espere " + textoEspera(f.hasta - Date.now()) + " para intentar de nuevo." : "") +
    (f.n >= 3 ? " Le quedan " + quedan + (quedan === 1 ? " intento." : " intentos.") : "");
}

// Decisión 122 (revisión B2): al recalcular solo por el paso del tiempo, la pantalla se cambia únicamente si su contenido cambió
// (sin contar el reloj, que se actualiza aparte). Así no se pierde el lugar de lectura ni el foco sin necesidad.
let soloSiCambia = false, ultimoHTML = "";
function pintar(html) {
  const sinReloj = function (h) { return h.replace(/<strong id="reloj-hora">[^<]*<\/strong>/, ""); };
  if (soloSiCambia && sinReloj(html) === sinReloj(ultimoHTML)) return;
  main.innerHTML = html;
  ultimoHTML = html;
}
// Decisión 122 (revisión A2): si algo falla al dibujar, se muestra un aviso con una salida, no una pantalla en blanco
function mostrar() {
  try { mostrarPantalla(); if (typeof revisarMasAbajo === "function") setTimeout(revisarMasAbajo, 0); }
  catch (err) {
    if (window.console) console.error(err);
    main.innerHTML = '<h1 tabindex="-1">No se pudo mostrar esta pantalla</h1>' +
      "<p>Hay datos guardados en este navegador que la guía no puede leer. Puede borrarlos y volver a empezar.</p>" +
      '<p><button type="button" id="borrar-datos-danados">Borrar los datos de este navegador y volver a empezar</button></p>';
  }
}
function mostrarPantalla() {
  if (!datos.pacientes) return;          // los datos todavía se están cargando
  const ruta = (location.hash || "#inicio").slice(1);
  const paciente = pacientePorId(recuperar("paciente", null));

  document.body.classList.toggle("vista-enfermera", ruta === "enfermera");
  document.documentElement.classList.toggle("vista-enfermera", ruta === "enfermera");   // enfermería: diseño para computador
  if (ruta === "enfermera") {
    pintar(sesionEnfermeria() ? pantallaEnfermera() : pantallaLoginEnfermeria());
  } else if (!paciente && pacienteEnClave) {
    pintar(pantallaClave(pacienteEnClave));
  } else if (!paciente) {
    pintar(pantallaCodigo());
  } else {
    document.getElementById("menu").hidden = false;
    const est = estadoPaciente(paciente);
    if (ruta === "plan") pintar(pantallaPlan(est));
    else if (ruta === "simple") pintar(pantallaSimple(est));
    else if (ruta === "ayuda") pintar(pantallaAyuda(est));
    else if (ruta === "como-usar" || !recuperar("uso-visto-" + paciente.id, false)) pintar(pantallaComoUsar(est));
    else pintar(pantallaInicio(est));
  }

  // Contador de avisos en la entrada de enfermería (solo aparece en el modo demostración)
  const enlace = document.getElementById("enlace-enfermeria");
  if (enlace) {
    const avisos = revisarPacientes(ahora()).necesitan.length;
    enlace.textContent = "Ver la pantalla de enfermería" + (avisos ? " (" + avisos + (avisos === 1 ? " aviso)" : " avisos)") : "");
  }

  document.title = ruta === "enfermera" ? "Mi Guía de Preparación · Enfermería" : (TITULOS[ruta] || TITULOS.inicio) + " · Mi Guía de Preparación";
  const marca = document.querySelector(".marca");
  if (marca) marca.textContent = ruta === "enfermera" ? "Mi Guía de Preparación · Enfermería" : "Mi Guía de Preparación";
  document.querySelectorAll("nav a").forEach(function (a) {
    if (a.getAttribute("href") === "#" + ruta) a.setAttribute("aria-current", "page");
    else a.removeAttribute("aria-current");
  });
}

// Al cambiar de pantalla, el foco va al título para que el lector de pantalla lo anuncie
function mostrarYEnfocar() {
  mostrar();
  const h1 = main.querySelector("h1");
  if (h1) h1.focus();
}

/* ---------- 7. Lo que pasa al tocar botones ---------- */
main.addEventListener("submit", function (e) {
  e.preventDefault();
  if (e.target.id === "form-codigo") {
    const valor = document.getElementById("codigo").value;
    const encontrado = buscarPaciente(valor);
    if (encontrado) {
      pacienteEnClave = encontrado.id;    // decisión 107: antes de abrir el plan, la clave
      location.hash = "#inicio";
      mostrarYEnfocar();
    } else {
      main.innerHTML = pantallaCodigo(valor.trim() ?
        "No encontramos ese número. Revíselo e intente de nuevo. Son los números que van después de PAC-." : "Escriba su número de Historia Clínica para continuar.");
      const campo = document.getElementById("codigo");
      campo.value = valor;              // no borramos lo que escribió
      campo.focus();
    }
  }
  if (e.target.id === "form-clave") { enviarClave(e.target); return; }
  if (e.target.id === "form-cambiar-clave") { cambiarClave(e.target); return; }
  if (e.target.id === "form-login-enf") { entrarEnfermeria(); return; }
  if (e.target.id === "form-acompanante") {
    const id = recuperar("paciente");
    const campoNombre = document.getElementById("pac-nombre");
    const estadoForm = document.getElementById("ac-estado");
    // La primera vez se piden todos los datos (decisión 247: ya no hay "Lo completo después")
    if (e.target.getAttribute("data-primera") === "si") {
      const faltan = [["pac-nombre", "su nombre completo"], ["pac-telefono", "su teléfono"], ["ac-nombre", "el nombre de su acompañante"],
        ["ac-parentesco", "el parentesco"], ["ac-telefono", "el teléfono de su acompañante"]].filter(function (c) {
        const el = document.getElementById(c[0]); el.removeAttribute("aria-invalid"); return !el.value.trim(); });
      if (faltan.length) {
        faltan.forEach(function (c) { document.getElementById(c[0]).setAttribute("aria-invalid", "true"); });
        estadoForm.textContent = "Falta escribir " + faltan.map(function (c) { return c[1]; }).join(", ") + ".";
        document.getElementById(faltan[0][0]).focus(); return;
      }
    }
    if (campoNombre) guardar("nombre-" + id, nombreConMayusculas(campoNombre.value.trim()));
    const campoTel = document.getElementById("pac-telefono");
    const campoAc = document.getElementById("ac-telefono");
    const telPac = campoTel ? leerTelefono(campoTel) : "";
    const telAc = leerTelefono(campoAc);
    [campoTel, campoAc].forEach(function (c) { if (c) c.removeAttribute("aria-invalid"); });
    const malo = telPac === null ? campoTel : (telAc === null ? campoAc : null);
    if (malo) {
      malo.setAttribute("aria-invalid", "true");
      document.getElementById("ac-estado").textContent = mensajeTelefono(malo);
      malo.focus(); return;
    }
    if (campoTel) guardar("telefono-" + id, telPac);
    guardar("acompanante-" + id, {
      nombre: nombreConMayusculas(document.getElementById("ac-nombre").value.trim()),
      parentesco: primeraMayuscula(document.getElementById("ac-parentesco").value.trim()),
      telefono: telAc
    });
    mostrar();
    const estado = document.getElementById("ac-estado");
    if (estado) { estado.classList.remove("error"); estado.textContent = "Listo. Guardamos los datos."; document.getElementById("pac-nombre").focus(); }
    else { const t = document.getElementById("titulo-sig") || main.querySelector("h1"); t.setAttribute("tabindex", "-1"); t.focus(); decir("Listo. Guardamos los datos de su acompañante."); }
  }
  if (e.target.classList && e.target.classList.contains("form-nota")) {
    const idPaso = e.target.getAttribute("data-nota");
    guardar("nota-" + recuperar("paciente") + "-" + idPaso, e.target.querySelector("input").value.trim());
    mostrar();
    decir("Anotación guardada.");
  }
  if (e.target.id === "form-ayuda") {
    const idP = recuperar("paciente"); const quien = e.target.querySelector('input[name="quien"]:checked').value;
    const campoTel = document.getElementById("ayuda-tel");
    if (campoTel) {   // decisión 219: sin teléfono no se puede llamar
      const ac = acompanante(pacientePorId(idP));
      const tiene = quien === "acompanante" ? ac.telefono : recuperar("telefono-" + idP, "");
      const v = leerTelefono(campoTel); const est0 = document.getElementById("ayuda-estado");
      campoTel.removeAttribute("aria-invalid");
      if (v === null || (!v && !tiene)) {
        est0.textContent = v === null ? mensajeTelefono(campoTel) : "Escriba el teléfono al que le llamamos" + (quien === "acompanante" ? " (de su acompañante)." : ".");
        campoTel.setAttribute("aria-invalid", "true"); campoTel.focus(); return;
      }
      if (v) { if (quien === "acompanante") guardar("acompanante-" + idP, Object.assign({}, recuperar("acompanante-" + idP, {}), { nombre: ac.nombre, parentesco: ac.parentesco, telefono: v }));
        else guardar("telefono-" + idP, v); }
    }
    guardar("ayuda-" + idP, {
      hora: ahora().toISOString(),
      quien: quien,
      duda: document.getElementById("duda").value.trim()
    });
    mostrar();
    document.getElementById("cancelar-ayuda").focus();
    decir("Listo. Enfermería recibió su aviso y llamará pronto.");
  }
  if (e.target.classList && e.target.classList.contains("form-obs")) {
    agregarObs(e.target.getAttribute("data-obs"), e.target.querySelector("textarea").value.trim());
    mostrar();
    decir("Observación guardada.");
  }
  if (e.target.id === "form-buscar") {
    let campo = document.getElementById("buscar-codigo");
    const pac = buscarParaEnfermeria(campo.value);
    // Decisión 122: "Próximas intervenciones" se dibuja solo al abrirla y por tramos de días; se amplía hasta la fecha del paciente
    const est = pac ? estadoPaciente(pac) : null;
    if (est) {
      semanaEnf = Math.round((lunesDe(est.fechaCirugia) - lunesDe(ahora())) / (7 * 86400000));   // decisión 213: la semana de esa intervención
      diaSemanaEnf = indiceDia(est.fechaCirugia);   // decisión 260: y el día de ese paciente
      guardar("pestana-enf", "verif");
      mostrar();
    }
    if (pac && document.getElementById("pac-" + pac.id)) {
      enfocarPaciente(pac.id);
      decir("Paciente " + pac.id + " encontrado.");
    } else {
      campo = document.getElementById("buscar-codigo") || campo;
      document.getElementById("buscar-estado").textContent = pac ? "Ese paciente no tiene intervenciones en la agenda." : "No encontramos ese código de paciente. Escríbalo como PAC-063 o 063.";
      campo.focus();
    }
  }
  if (e.target.classList && e.target.classList.contains("form-ayuno")) {   // decisión 175
    const id = e.target.getAttribute("data-ayuno-form");
    const est = estadoPaciente(pacientePorId(id));
    const paso = est.plan.find(esAyuno);
    const estado = document.getElementById("ay-estado-" + id);
    const campo = document.getElementById("ay-desde-" + id);
    campo.removeAttribute("aria-invalid");
    const val = function (nombre) { const r = e.target.querySelector('input[name="' + nombre + "-" + id + '"]:checked'); return r ? r.value : ""; };
    const primero = function (nombre) { return e.target.querySelector('input[name="' + nombre + "-" + id + '"]'); };
    const quien = val("ay-quien"), esta = val("ay-esta");
    if (!quien) { estado.textContent = "Marque quién respondió."; primero("ay-quien").focus(); return; }
    if (!esta) { estado.textContent = "Marque si está en ayuno."; primero("ay-esta").focus(); return; }
    const desde = esta === "si" && campo.value ? fechaDesdeISO(campo.value) : null;
    if (esta === "si" && !desde) { estado.textContent = "Escriba el día y la hora."; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }
    if (desde && desde > ahora()) { estado.textContent = "Esa fecha todavía no llega. Escriba desde cuándo está en ayuno."; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }
    const a = acompanante(est.paciente);
    const conf = { quien: quien, nombre: quien === "acompanante" ? a.nombre : "", parentesco: quien === "acompanante" ? a.parentesco : "",
      esta: esta, desde: desde ? campo.value : "", hora: ahora().toISOString() };
    const conQuien = quien === "acompanante" ? "con su acompañante" + (a.nombre ? " " + a.nombre : "") : "con usted";
    guardar("conf-ayuno-" + id, conf);
    guardar("contacto-ayuno-" + id, { estado: "si", hora: ahora().toISOString() });
    if (desde && desde <= paso.fecha) {
      marcarPaso(id, paso.id, true);
      registrarPorEnfermeria(id, paso.id, "confirmó por teléfono " + conQuien + " que está en ayuno desde el " + formatoDiaCompleto(desde) + " a las " + formatoHora(desde) + " horas.");
      almacen.removeItem("ayuno-" + id);
      mostrar();
      const t = document.getElementById("titulo-prioridad") || main.querySelector("h1"); if (t) t.focus();
      decir("Registrado: " + id + " está en ayuno desde el " + formatoDiaCompleto(desde) + " a las " + formatoHora(desde) + " horas. Cumple el ayuno.");
      return;
    }
    guardar("ayuno-" + id, { estado: "no", hora: ahora().toISOString() });
    agregarObs(id, "Consultar con médico tratante: " + id + " no cumple el ayuno (" +
      (desde ? "está en ayuno desde las " + fechaHoraEnf(desde) + "; " : "no está en ayuno; ") +
      "última comida hasta las " + fechaHoraEnf(paso.fecha) + ")");
    mostrar();
    const t = document.getElementById("ayuno-" + id); if (t) t.focus();
    decir("Registrado: no cumple el ayuno. Quedó la consulta al médico.");
    return;
  }
  if (e.target.classList && e.target.classList.contains("form-med")) {
    const id = e.target.getAttribute("data-med");
    const r = evaluarMed(id);
    const estado = document.getElementById("med-estado-" + id);
    const campo = document.getElementById("med-desde-" + id);
    campo.removeAttribute("aria-invalid");
    const primero = function (nombre) { return e.target.querySelector('input[name="' + nombre + "-" + id + '"]'); };
    if (!r.quien) { estado.textContent = "Marque quién respondió."; primero("med-quien").focus(); return; }
    if (!r.susp) { estado.textContent = "Marque si suspendió el medicamento."; primero("med-susp").focus(); return; }
    if (!r.desde) { estado.textContent = "Escriba el día y la hora."; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }
    if (r.susp === "si" && r.desde > ahora()) { estado.textContent = "Esa fecha todavía no llega. Escriba desde cuándo lo suspendió."; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }
    if (fechaMedPasada(r)) { estado.textContent = FECHA_MED_PASADA; campo.setAttribute("aria-invalid", "true"); campo.focus(); return; }   // decisión 221
    if (r.quien === "acompanante" && document.getElementById("med-ac-tel-" + id)) {   // decisión 128 (195: solo si faltaba el teléfono)
      const campoTel = document.getElementById("med-ac-tel-" + id);
      campoTel.removeAttribute("aria-invalid");
      const tel = leerTelefono(campoTel);
      if (tel === null) { estado.textContent = mensajeTelefono(campoTel); campoTel.setAttribute("aria-invalid", "true"); campoTel.focus(); return; }
      const antes = acompanante(r.est.paciente);
      const nuevo = { nombre: nombreConMayusculas(document.getElementById("med-ac-nombre-" + id).value.trim()), parentesco: primeraMayuscula(document.getElementById("med-ac-par-" + id).value.trim()), telefono: tel || antes.telefono || "" };
      if (nuevo.nombre !== antes.nombre || nuevo.parentesco !== antes.parentesco || nuevo.telefono !== (antes.telefono || "")) guardar("acompanante-" + id, nuevo);
    }
    const a = acompanante(r.est.paciente);
    const conf = { quien: r.quien, nombre: r.quien === "acompanante" ? a.nombre : "", parentesco: r.quien === "acompanante" ? a.parentesco : "",
      suspendio: r.susp, desde: r.desdeTexto, cumple: !!r.cumple, hora: ahora().toISOString() };
    const conQuien = r.quien === "acompanante" ? "con su acompañante" + (a.nombre ? " " + a.nombre : "") : "con usted";
    if (r.cumple) {
      marcarPaso(id, r.med.id, true);
      registrarPorEnfermeria(id, r.med.id, "lo confirmó por teléfono " + conQuien + ", desde el " + formatoDiaCompleto(r.desde) + " a las " + formatoHora(r.desde) + " horas. Se mantiene la fecha de " + palabraPaciente(r.est).su + ".");
      guardar("conf-med-" + id, conf);
      guardar("contacto-med-" + id, { estado: "si", hora: ahora().toISOString() });
      mostrar();
      decir("Listo. " + id + ": cumple el tiempo de suspensión, confirmado por " + quienTexto(conf) + ". Se mantiene la fecha.");
      return;
    }
    // No cumple: reprogramar en el cupo propuesto o en otro día y hora (que también cumpla el tiempo de suspensión)
    let nueva = r.pr.cupo;
    if (r.fecha === "otra") {
      const otra = document.getElementById("med-otra-" + id);
      otra.removeAttribute("aria-invalid");
      const mal = function (t) { estado.textContent = t; otra.setAttribute("aria-invalid", "true"); otra.focus(); };
      if (!otra.value) return mal("Escriba el otro día y hora.");
      nueva = fechaDesdeISO(otra.value);
      if (nueva < r.pr.minima) return mal("Esa fecha no cumple el tiempo de suspensión. Debe ser desde el " + formatoDiaCompleto(r.pr.minima) + " a las " + formatoHora(r.pr.minima) + " horas.");
      const ocupado = datos.pacientes.some(function (pac) { return pac.id !== id && aFechaLocal(estadoPaciente(pac).fechaCirugia) === aFechaLocal(nueva); });
      if (ocupado) return mal("Ese día y hora ya tiene otra intervención. Elija otro horario.");
    }
    // Se guarda igual que un cambio de fecha (R3): la app recalcula todos los pasos y el paciente ve qué cambió.
    // Decisión 204: antes, todos los pasos quedan sin marcar (lo de abajo es la confirmación para la fecha nueva)
    const cambioAnterior = recuperar("cambio-" + id, null);   // decisión 208: "Deshacer" vuelve a este cambio, no a la fecha original
    const antesReprog = reiniciarPasosPorCambio(id);
    guardar("cambio-" + id, { paciente_id: id, nuevo_inicio: aFechaLocal(nueva), motivo: "No se cumplió la suspensión del medicamento",
      por: "enfermeria", desde: r.desdeTexto, eleccion: r.fecha, confirmacion: "pendiente", hora: ahora().toISOString(),
      marcadosAntes: antesReprog, pasosDesmarcados: antesReprog.length, cambioAnterior: cambioAnterior });
    guardar("conf-med-" + id, conf);   // la llamada queda en el registro del cambio; no se guarda "contestó" para que una nueva falta vuelva a avisar
    // Si ya lo suspendió (aunque tarde), ese paso queda hecho
    if (r.susp === "si") { marcarPaso(id, r.med.id, true);
      registrarPorEnfermeria(id, r.med.id, "registró que usted lo suspendió desde el " + formatoDiaCompleto(r.desde) + " a las " + formatoHora(r.desde) + " horas (" + conQuien + ")."); }
    guardar("pestana-enf", "reagendar");
    mostrar();
    const t = document.getElementById("rep-" + id); if (t) t.focus();
    decir("Nueva fecha propuesta: " + formatoDiaCompleto(nueva) + " a las " + formatoHora(nueva) + " horas. Falta que el paciente la confirme.");
  }
  if (e.target.classList && e.target.classList.contains("form-no-se-realiza")) {   // decisión 212
    const id = e.target.getAttribute("data-no-se-realiza");
    const elegido = e.target.querySelector('input[type="radio"]:checked');
    const det = document.getElementById("nsr-det-" + id); const estado = document.getElementById("nsr-estado-" + id);
    det.removeAttribute("aria-invalid");
    if (!elegido) { estado.textContent = "Marque el motivo."; e.target.querySelector('input[type="radio"]').focus(); return; }
    if (elegido.value === "Otro motivo" && !det.value.trim()) { estado.textContent = "Escriba cuál es el otro motivo."; det.setAttribute("aria-invalid", "true"); det.focus(); return; }
    guardar("no-se-realiza-" + id, { motivo: elegido.value === "Otro motivo" ? det.value.trim() : elegido.value, detalle: elegido.value === "Otro motivo" ? "" : det.value.trim(), hora: ahora().toISOString() });
    mostrar(); const t = document.getElementById("titulo-reagendar"); if (t) t.focus();
    decir("Cerrado: " + id + ", la intervención no se realizará.");
    return;
  }
  if (e.target.classList && e.target.classList.contains("form-nopres")) {
    const id = e.target.getAttribute("data-nopres");
    const elegido = e.target.querySelector('input[type="radio"]:checked');
    const det = document.getElementById("nopres-det-" + id);
    const estado = document.getElementById("nopres-estado-" + id);
    det.removeAttribute("aria-invalid");
    if (!elegido) { estado.textContent = "Marque el motivo."; e.target.querySelector('input[type="radio"]').focus(); return; }
    if (elegido.value === "Otro motivo" && !det.value.trim()) { estado.textContent = "Escriba cuál es el otro motivo."; det.setAttribute("aria-invalid", "true"); det.focus(); return; }
    const estNo = estadoPaciente(pacientePorId(id)); const antes = antesDelDia(estNo, ahora());
    guardar("ingreso-" + id, { estado: "no", motivo: elegido.value === "Otro motivo" ? det.value.trim() : elegido.value,
      detalle: elegido.value === "Otro motivo" ? "" : det.value.trim(), hora: ahora().toISOString(), antes: antes });
    if (elegido.value === "No quiere operarse") guardar("no-se-realiza-" + id, { motivo: "No quiere el procedimiento", detalle: det.value.trim(), hora: ahora().toISOString() });
    mostrar();
    const t = document.getElementById("fila-hoy-" + id) || document.querySelector('[role="tab"][aria-selected="true"]'); if (t) t.focus();
    decir("Registrado: la intervención de " + id + (antes ? " no se realizará en esa fecha" : " no se realizó") + ". " +
      (elegido.value === "No quiere operarse" ? "Quedó en Por reagendar, en No se realizará." : "Quedó en la pestaña Por reagendar."));
    return;
  }
  if (e.target.classList && e.target.classList.contains("form-ac-enf")) {
    const id = e.target.getAttribute("data-ac-enf");
    const tel = leerTelefono(document.getElementById("acenf-tel-" + id));
    if (!tel) {
      document.getElementById("acenf-estado-" + id).textContent = tel === null ? mensajeTelefono(document.getElementById("acenf-tel-" + id)) : "Escriba el teléfono del acompañante.";
      const c = document.getElementById("acenf-tel-" + id); c.setAttribute("aria-invalid", "true"); c.focus(); return;
    }
    guardar("acompanante-" + id, { nombre: nombreConMayusculas(document.getElementById("acenf-nombre-" + id).value.trim()),
      parentesco: primeraMayuscula(document.getElementById("acenf-par-" + id).value.trim()), telefono: tel });
    mostrar();
    const t = document.getElementById("ver-" + id); if (t) t.focus();
    decir("Datos del acompañante guardados.");
  }
  if (e.target.classList && e.target.classList.contains("form-obs-resuelta")) {
    const id = e.target.getAttribute("data-obs-id");
    const i = Number(e.target.getAttribute("data-obs-i"));
    const elegido = e.target.querySelector('input[type="radio"]:checked');
    const estado = e.target.querySelector('[role="status"]');
    if (!elegido) { estado.textContent = "Marque a quién le avisó."; e.target.querySelector('input[type="radio"]').focus(); return; }
    const lista = recuperar("obs-" + id, []);
    if (!lista[i]) { mostrar(); return; }
    lista[i].resuelta = ahora().toISOString();
    lista[i].aviso = elegido.value;
    const resp = e.target.querySelector("textarea").value.trim();
    if (resp) lista[i].respuesta = resp;
    guardar("obs-" + id, lista);
    mostrar();
    const t = (recuperar("pestana-enf", "") === "ayuda" ? document.getElementById("titulo-dudas") : null) ||
      document.getElementById("pac-" + id) || document.getElementById("ver-" + id); if (t) t.focus();
    decir("Duda marcada como resuelta y avisada.");
    return;
  }
  if (e.target.classList && e.target.classList.contains("form-motivo-medico")) {
    const id = e.target.getAttribute("data-mm-id");
    const texto = e.target.querySelector("textarea");
    const estado = e.target.querySelector('[role="status"]');
    if (!texto.value.trim()) { estado.textContent = "Escriba el motivo que dio el médico."; texto.setAttribute("aria-invalid", "true"); texto.focus(); return; }
    const medico = e.target.querySelector('input[type="text"]').value.trim();
    guardar("motivo-medico-" + id, { texto: texto.value.trim(), medico: medico, hora: ahora().toISOString() });
    mostrar();
    const t = document.getElementById("mm-" + id) || document.getElementById("rep-" + id); if (t) t.focus();
    decir("Motivo del médico guardado.");
    return;
  }
  if (e.target.classList && e.target.classList.contains("form-consulta")) {
    const id = e.target.getAttribute("data-consulta");
    const que = e.target.querySelector("textarea");
    const quien = e.target.querySelector('input[type="text"]');
    const estado = e.target.querySelector('[role="status"]');
    que.removeAttribute("aria-invalid"); quien.removeAttribute("aria-invalid");
    if (!que.value.trim()) { estado.textContent = "Escriba qué hay que consultar."; que.setAttribute("aria-invalid", "true"); que.focus(); return; }
    if (!quien.value.trim()) { estado.textContent = "Escriba con qué médico."; quien.setAttribute("aria-invalid", "true"); quien.focus(); return; }
    agregarObs(id, "Consultar con " + quien.value.trim() + ": " + que.value.trim());
    mostrar();
    const t = document.getElementById("pac-" + id) || document.getElementById("ver-" + id); if (t) t.focus();
    decir("Consulta guardada en las observaciones.");
  }
  if (e.target.id === "form-hora") {
    const valor = document.getElementById("hora-demo").value;
    if (valor) guardar("ahora-demo", valor);
    mostrar();
    decir("Hora simulada cambiada.");
  }
});

main.addEventListener("change", function (e) {
  // Medicamento (decisión 92): cada respuesta actualiza si cumple y, si no, la nueva fecha
  if (e.target.getAttribute && e.target.getAttribute("data-med-flujo")) { actualizarMed(e.target.getAttribute("data-med-flujo")); return; }
  const idPaso = e.target.getAttribute("data-paso");
  if (!idPaso) return;
  const codigoPac = recuperar("paciente");
  const pasoAntes = estadoPaciente(pacientePorId(codigoPac)).plan.find(function (x) { return x.id === idPaso; });
  marcarPaso(codigoPac, idPaso, e.target.checked);
  const marcado = e.target.checked;
  const tarde = marcado && marcaTardia(pasoAntes, ahora());   // decisión 220
  if (tarde) ponerTarde(codigoPac, idPaso, "pregunta");
  mostrar();
  const casilla = main.querySelector('[data-paso="' + idPaso + '"]');
  if (casilla) casilla.focus();         // el foco queda donde estaba (CA5)
  if (tarde) decir("Marcó " + pasoAntes.titulo + ". ¿Desde cuándo lo hizo? Las respuestas están justo debajo.");
  else if (marcado) mostrarAplauso(); else decir("Paso desmarcado.");
});

main.addEventListener("click", function (e) {
  const ir = e.target.closest("a[data-ir]");
  if (ir) { e.preventDefault(); guardar("pestana-enf", "verif"); { const pi = pacientePorId(ir.dataset.ir); if (pi) { const fc = estadoPaciente(pi).fechaCirugia; semanaEnf = Math.round((lunesDe(fc) - lunesDe(ahora())) / (7 * 86400000)); diaSemanaEnf = indiceDia(fc); } } mostrar(); enfocarPaciente(ir.dataset.ir); return; }   // salta a la tarjeta sin cambiar de pantalla
  const b = e.target.closest("button");
  if (!b) return;
  const filaHoy = b.closest(".tabla-hoy tr") ? b.closest(".tabla-hoy tr").id : "";   // decisión 211: el foco vuelve a la fila
  // Decisión 223: foco en la fila del paciente en "Hoy"; si no está, en el título visible de la tabla (el de la agenda va plegado)
  const focoHoy = function (id) { const t = document.getElementById("fila-hoy-" + id) || document.getElementById("t-hoy-1") || document.getElementById("titulo-hoy");
    if (t) { if (!t.hasAttribute("tabindex")) t.setAttribute("tabindex", "-1"); t.focus(); } };
  const volverFila = function () { const f = filaHoy && document.getElementById(filaHoy); if (f) { f.focus(); return true; } return false; };
  const codigo = recuperar("paciente", null);   // id del paciente que está usando la guía

  if (b.dataset.verificado) {
    // Una sola llamada: verificar los pasos también deja registrado que se llamó
    const vid = b.dataset.verificado;
    if (b.dataset.deshacer) { almacen.removeItem("verificado-" + vid); almacen.removeItem("llamado-" + vid); almacen.removeItem("verif-quien-" + vid); }
    else {
      const q = document.querySelector('input[name="verif-quien-' + vid + '"]:checked');   // decisión 262: hay que elegir con quién habló
      if (!q) { const er = document.getElementById("verif-quien-error-" + vid); if (er) er.textContent = "Elija con quién habló: con el paciente o con el acompañante.";
        const fs = document.getElementById("verif-quien-" + vid); if (fs) fs.focus(); return; }
      guardar("verif-quien-" + vid, q.value); guardar("verificado-" + vid, ahora().toISOString()); guardar("llamado-" + vid, ahora().toISOString()); }
    mostrar();
    const t = document.getElementById("titulo-llamar"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir(b.dataset.deshacer ? "Registro deshecho." : "Llamada del día antes registrada.");
  }
  // Decisión 210: "No se presentó" desde la tabla de hoy abre el registro del motivo de ese paciente
  if (b.dataset.abrirNopres) {
    const det = document.querySelector(".hoy-detalle"); if (det) det.open = true;
    const f = document.querySelector('form[data-nopres="' + b.dataset.abrirNopres + '"]');
    if (f) { const d = f.closest("details"); if (d) d.open = true; f.scrollIntoView({ block: "center" }); f.querySelector('input[type="radio"]').focus(); }
    return;
  }
  if (b.dataset.irA && !b.dataset.pestana) {   // decisión 221
    const t = document.getElementById(b.dataset.irA); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); t.scrollIntoView({ block: "start" }); }
    return;
  }
  if (b.dataset.pestana) {
    guardar("pestana-enf", b.dataset.pestana);
    mostrar();
    // Decisión 210: desde un aviso de llegadas se abre el detalle de llegadas de hoy, con teléfonos y botones
    const det = b.dataset.abrir === "detalle" ? document.querySelector(".hoy-detalle") : null;
    if (det) { det.open = true; det.querySelector("summary").focus(); det.scrollIntoView({ block: "start" }); return; }
    if (b.closest(".avisos-linea")) { const t = document.getElementById("t-hoy-2"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); return; } }
    const irA = b.dataset.irA && document.getElementById(b.dataset.irA);   // decisión 221
    if (irA) { irA.setAttribute("tabindex", "-1"); irA.focus(); irA.scrollIntoView({ block: "start" }); return; }
    document.getElementById("tab-" + b.dataset.pestana).focus();
    return;
  }
  if (b.dataset.ingreso) {
    const id = b.dataset.id;
    if (b.dataset.ingreso === "deshacer") { archivarAcciones(id, "Deshizo el registro de ingreso o de \"No se realizó\"."); almacen.removeItem("ingreso-" + id); }
    else guardar("ingreso-" + id, { estado: b.dataset.ingreso, hora: ahora().toISOString() });
    if (b.dataset.desde === "alerta") guardar("pestana-enf", "hoy");
    mostrar();
    if (!volverFila()) focoHoy(id);   // decisión 223: el foco iba al título de la agenda plegada y se perdía
    decir(b.dataset.ingreso === "deshacer" ? "Registro deshecho." : "Ingreso registrado.");
  }

  if (b.dataset.atraso) {
    guardar("atraso-" + codigo, { min: Number(b.dataset.atraso), hora: ahora().toISOString() });
    mostrar();
    const t = document.getElementById("atraso-ok"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir("Gracias. Avisamos a enfermería que llegará " + textoAtraso(Number(b.dataset.atraso)) + " tarde.");
  }
  // La enfermera llamó y el paciente ya está en el centro: marca "Llegar al centro" como realizado (decisión de Kathy)
  if (b.dataset.llegoTel) {
    const id = b.dataset.llegoTel;
    const pl = pasoLlegada(estadoPaciente(pacientePorId(id)).plan);
    if (pl) { marcarPaso(id, pl.id, true); registrarPorEnfermeria(id, pl.id, "registró por teléfono que usted ya llegó al centro."); }
    if (!recuperar("llegada-" + id, null)) guardar("llegada-" + id, ahora().toISOString());
    guardar("llegada-por-" + id, "enfermeria");
    guardar("contacto-llegada-" + id, { estado: "si", hora: ahora().toISOString() });
    mostrar();
    if (!volverFila()) focoHoy(id);
    decir("Registrado: el paciente ya llegó. Falta confirmar su ingreso.");
  }
  if (b.dataset.confReprog) {
    const id = b.dataset.confReprog;
    const c = recuperar("cambio-" + id, null);
    if (c) {
      c.confirmacion = b.dataset.estado;
      c.confirmadoPor = b.dataset.estado === "confirmo" ? (b.dataset.quien || "por teléfono con enfermería") : "";
      c.confirmacionHora = ahora().toISOString();
      guardar("cambio-" + id, c);
    }
    mostrar();
    if (b.dataset.quien === "paciente en su guía") { const h = main.querySelector("h1"); if (h) h.focus();
      decir(b.dataset.estado === "confirmo" ? "Gracias. Confirmó su nueva fecha." : "Gracias. Enfermería le llamará para buscar otra fecha."); return; }
    const t = document.getElementById("rep-" + id); if (t) t.focus();
    decir(b.dataset.estado === "confirmo" ? "Registrado: el paciente confirmó la nueva fecha." : b.dataset.estado === "no-acepta" ? "Registrado: el paciente no acepta la nueva fecha." : "Confirmación deshecha.");
    return;
  }
  // Decisión 212: reagendar a quien no se presentó (cupo simulado). El "No se presentó" queda guardado en el cambio, y "Deshacer" lo devuelve.
  if (b.dataset.reagendar) {
    const id = b.dataset.reagendar; const ing = recuperar("ingreso-" + id, null);
    const cambioAnterior = recuperar("cambio-" + id, null);
    const antes = reiniciarPasosPorCambio(id);
    guardar("cambio-" + id, { paciente_id: id, nuevo_inicio: b.dataset.cupo, motivo: textoNoRealizo(ing) + (ing && ing.motivo ? ": " + ing.motivo : ""),
      por: "enfermeria", confirmacion: "pendiente", hora: ahora().toISOString(), marcadosAntes: antes, pasosDesmarcados: antes.length,
      cambioAnterior: cambioAnterior, noSePresento: ing });
    almacen.removeItem("ingreso-" + id);
    guardar("pestana-enf", "reagendar"); mostrar();
    const t = document.getElementById("rep-" + id) || document.getElementById("titulo-reprog"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir("Reagendado. Falta que el paciente confirme la nueva fecha.");
    return;
  }
  if (b.dataset.autorizo) {   // decisión 217: el médico autorizó darle otra fecha
    const id = b.dataset.autorizo; const ing = recuperar("ingreso-" + id, null);
    if (ing) { ing.autorizado = ahora().toISOString(); guardar("ingreso-" + id, ing); archivarAcciones(id, "Registró que el médico tratante autorizó darle otra fecha."); }
    mostrar(); const t = document.getElementById("reag-" + id); if (t) t.focus();
    decir("Autorización registrada. Ya puede darle otra fecha."); return;
  }
  if (b.dataset.otroCupo) {   // decisión 214
    const id = b.dataset.otroCupo; const c = recuperar("cambio-" + id, null);
    archivarAcciones(id);   // guarda la reprogramación anterior en el registro
    reiniciarPasosPorCambio(id);   // decisión 204: con la nueva fecha se desmarcan los pasos
    if (c) { c.historial = (c.historial || []).concat([{ nuevo_inicio: c.nuevo_inicio, confirmacion: c.confirmacion, hora: c.confirmacionHora || c.hora }]);
      c.nuevo_inicio = b.dataset.cupo; c.confirmacion = "pendiente"; c.confirmadoPor = ""; c.hora = ahora().toISOString(); guardar("cambio-" + id, c); }
    mostrar(); const t = document.getElementById("rep-" + id); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir("Nueva fecha propuesta. Falta que el paciente la confirme."); return;
  }
  if (b.dataset.deshacerNsr) {
    archivarAcciones(b.dataset.deshacerNsr, "Deshizo el cierre \"No se realizará\"; el caso vuelve a Por reagendar.");
    almacen.removeItem("no-se-realiza-" + b.dataset.deshacerNsr); mostrar();
    const t = document.getElementById("reag-" + b.dataset.deshacerNsr) || document.getElementById("titulo-reagendar"); if (t) t.focus();
    decir("Cierre deshecho: vuelve a Por reagendar."); return;
  }
  if (b.dataset.deshacerReprog) {
    archivarAcciones(b.dataset.deshacerReprog, "Deshizo la reprogramación.");
    const cAnt = recuperar("cambio-" + b.dataset.deshacerReprog, null);
    if (cAnt && cAnt.noSePresento) guardar("ingreso-" + b.dataset.deshacerReprog, cAnt.noSePresento);   // decisión 212
    restaurarMarcasDelCambio(b.dataset.deshacerReprog);
    if (cAnt && cAnt.cambioAnterior) guardar("cambio-" + b.dataset.deshacerReprog, cAnt.cambioAnterior);
    else almacen.removeItem("cambio-" + b.dataset.deshacerReprog);
    mostrar();
    if (recuperar("pestana-enf", "") === "reagendar") { const t = document.getElementById("titulo-reprog"); t.setAttribute("tabindex", "-1"); t.focus(); }
    else enfocarPaciente(b.dataset.deshacerReprog);
    decir("Reprogramación deshecha.");
  }
  if (b.dataset.limpieza) {   // decisión 138
    const id = b.dataset.id;
    const est = estadoPaciente(pacientePorId(id));
    const paso = est.plan.find(esLimpieza);
    if (b.dataset.limpieza === "si" && paso) {
      marcarPaso(id, paso.id, true);
      registrarPorEnfermeria(id, paso.id, "Enfermería confirmó por teléfono que tomó la preparación de limpieza");
      almacen.removeItem("limpieza-" + id);
      mostrar();
      const t = document.getElementById("titulo-prioridad") || main.querySelector("h1"); if (t) t.focus();
      decir("Registrado: " + id + " tomó la preparación de limpieza.");
    } else if (b.dataset.limpieza === "no" && paso) {
      guardar("limpieza-" + id, { estado: "no", hora: ahora().toISOString() });
      agregarObs(id, "Consultar con médico tratante: " + id + " no tomó la preparación de limpieza (indicada a las " + fechaHoraEnf(paso.fecha) + ")");
      mostrar();
      const t = document.getElementById("limpieza-" + id); if (t) t.focus();
      decir("Registrado: no tomó la preparación de limpieza. Quedó la consulta al médico.");
    } else if (b.dataset.limpieza === "deshacer") {
      almacen.removeItem("limpieza-" + id);
      quitarConsultaCreada(id, "no tomó la preparación de limpieza");   // decisión 221
      mostrar();
      const t = document.getElementById("titulo-prioridad"); if (t) t.focus();
      decir("Registro deshecho.");
    }
    return;
  }
  if (b.dataset.ayuno) {   // decisión 133
    const id = b.dataset.id;
    const est = estadoPaciente(pacientePorId(id));
    const paso = est.plan.find(esAyuno);
    if (b.dataset.ayuno === "si" && paso) {
      marcarPaso(id, paso.id, true);
      registrarPorEnfermeria(id, paso.id, "Enfermería confirmó por teléfono que está en ayuno");
      almacen.removeItem("ayuno-" + id);
      mostrar();
      const t = document.getElementById("titulo-prioridad") || main.querySelector("h1"); if (t) t.focus();
      decir("Registrado: " + id + " está en ayuno.");
    } else if (b.dataset.ayuno === "no" && paso) {
      guardar("ayuno-" + id, { estado: "no", hora: ahora().toISOString() });
      agregarObs(id, "Consultar con médico tratante: " + id + " no cumple el ayuno (última comida hasta las " + fechaHoraEnf(paso.fecha) + ")");
      mostrar();
      const t = document.getElementById("ayuno-" + id); if (t) t.focus();
      decir("Registrado: no cumple el ayuno. Quedó la consulta al médico.");
    } else if (b.dataset.ayuno === "deshacer") {
      almacen.removeItem("ayuno-" + id);
      quitarConsultaCreada(id, "no cumple el ayuno");   // decisión 221
      almacen.removeItem("conf-ayuno-" + id);
      mostrar();
      const t = document.getElementById("titulo-prioridad"); if (t) t.focus();
      decir("Registro deshecho.");
    }
    return;
  }
  if (b.dataset.contacto) {
    const clave = "contacto-" + b.dataset.contacto + "-" + b.dataset.id;
    if (b.dataset.estado === "deshacer") { archivarAcciones(b.dataset.id, "Deshizo el registro: " + (NOMBRE_CONTACTO[b.dataset.contacto] || "llamada") + "."); almacen.removeItem(clave); }
    else { archivarAcciones(b.dataset.id); guardar(clave, { estado: b.dataset.estado, hora: ahora().toISOString() }); }
    mostrar();
    const t = document.getElementById(clave) || (b.dataset.contacto === "general" ? document.getElementById("pac-" + b.dataset.id) : null) ||
      (b.dataset.contacto === "diaantes" ? document.getElementById("ver-" + b.dataset.id) : null) || main.querySelector("h1");
    if (!volverFila() && t) t.focus();
    decir(b.dataset.estado === "no" ? "Registrado: no se pudo contactar. Vuelva a intentar." : b.dataset.estado === "si" ? "Llamada registrada." : "Registro deshecho.");
  }



  if (b.id === "ya-llegue") {
    guardar("llegada-" + codigo, ahora().toISOString());
    const pl = pasoLlegada(estadoPaciente(pacientePorId(codigo)).plan);
    if (pl) marcarPaso(codigo, pl.id, true);
    mostrar();
    const t = document.getElementById("titulo-llegada"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir("Gracias. Avisamos a enfermería que usted llegó.");
  }
  if (b.dataset.obsRapida) {
    agregarObs(b.dataset.obsId, b.dataset.obsRapida);
    mostrar();
    const enVer = document.getElementById("ver-" + b.dataset.obsId);
    if (enVer && !enVer.closest("[hidden]")) enVer.focus(); else enfocarPaciente(b.dataset.obsId);
    decir("Observación guardada.");
  }
  if (b.dataset.llamado) {
    if (b.dataset.deshacer) almacen.removeItem("llamado-" + b.dataset.llamado);
    else guardar("llamado-" + b.dataset.llamado, ahora().toISOString());
    const enAyuda = !!b.closest(".ficha-ayuda");   // decisión 261: en "Ayuda y dudas" se queda en la misma pantalla, con el ✔ a la vista
    if (enAyuda && !b.dataset.deshacer) fichasAyudaAbiertas[b.dataset.llamado] = false;
    mostrar();
    const fila = enAyuda && !b.dataset.deshacer ? document.getElementById("ayuda-" + b.dataset.llamado) : null;
    if (fila) { fila.setAttribute("tabindex", "-1"); fila.focus(); } else enfocarPaciente(b.dataset.llamado);
    decir(b.dataset.deshacer ? "Registro deshecho." : fila ? "Llamada registrada. " + (fila.querySelector(".obs-resuelta") ? fila.querySelector(".obs-resuelta").textContent : "") : "Llamada registrada.");
  }
  if (b.dataset.tarde) {   // decisión 220: respuesta a "¿Desde cuándo lo hizo?"
    const pasoT = b.dataset.tardePaso;
    if (b.dataset.tarde === "a-tiempo") { quitarTarde(codigo, pasoT); mostrar(); const h = main.querySelector("h1"); h.focus(); mostrarAplauso(); }
    else { ponerTarde(codigo, pasoT, "tarde"); mostrar(); const nota = document.getElementById("tarde-nota-" + pasoT); if (nota) nota.focus();
      decir("Gracias por avisar. Enfermería le llamará para confirmar."); }
    return;
  }
  if (b.dataset.hecho) {
    const pasoH = estadoPaciente(pacientePorId(codigo)).plan.find(function (x) { return x.id === b.dataset.hecho; });
    marcarPaso(codigo, b.dataset.hecho, true);
    if (marcaTardia(pasoH, ahora())) {   // decisión 220: no felicita; pregunta desde cuándo
      ponerTarde(codigo, pasoH.id, "pregunta"); mostrar();
      const q = document.getElementById("pregunta-tarde-" + pasoH.id); if (q) q.focus();
      decir("Marcó " + pasoH.titulo + ". ¿Desde cuándo lo hizo?");
      return;
    }
    mostrar();
    const siguiente = main.querySelector("#titulo-sig") || main.querySelector("h1");
    siguiente.setAttribute("tabindex", "-1");
    siguiente.focus();
    mostrarAplauso();
  }
  if (b.id === "simular-cambio") {
    const cambio = Object.assign({}, datos.cambios.find(function (c) { return c.paciente_id === codigo; }));
    const antesCambio = reiniciarPasosPorCambio(codigo);   // decisión 204
    cambio.marcadosAntes = antesCambio; cambio.pasosDesmarcados = antesCambio.length;
    guardar("cambio-" + codigo, cambio);
    mostrarYEnfocar();
    decir("La fecha " + palabraActual().dela + " cambió. Revise las instrucciones que cambiaron.");
  }
  if (b.id === "deshacer-cambio") { restaurarMarcasDelCambio(codigo); almacen.removeItem("cambio-" + codigo); mostrarYEnfocar(); }
  if (b.id === "salir" || b.id === "cerrar-sesion-pac") { almacen.removeItem("paciente"); pacienteEnClave = null; location.hash = "#inicio"; mostrarYEnfocar(); decir("Sesión cerrada."); }
  if (b.id === "clave-volver") { pacienteEnClave = null; mostrarYEnfocar(); }
  if (b.dataset.borrarClave) { almacen.removeItem("pin-" + b.dataset.borrarClave); almacen.removeItem("intentos-" + b.dataset.borrarClave); mostrarYEnfocar(); decir("Clave borrada. Cree una nueva."); }
  if (b.id === "semana-ant" || b.id === "semana-sig" || b.id === "semana-hoy") {   // decisión 213
    semanaEnf = b.id === "semana-hoy" ? 0 : semanaEnf + (b.id === "semana-sig" ? 1 : -1); diaSemanaEnf = null; mostrar();
    const t = document.getElementById(b.id) || document.getElementById("titulo-semana"); if (t) t.focus(); return;
  }
  if (b.dataset.dia !== undefined && b.classList.contains("cal-dia-btn")) {   // decisión 260: elegir un día del calendario
    diaSemanaEnf = Number(b.dataset.dia); mostrar();
    const t = document.getElementById("titulo-dia"); if (t) t.focus(); return;
  }
  if (b.id === "borrar-datos-danados") { try { localStorage.clear(); } catch (err) {} try { sessionStorage.clear(); } catch (err) {} location.hash = "#inicio"; location.reload(); return; }
  if (b.id === "cerrar-sesion-enf") { sesionDel("sesion-enfermeria"); mostrarYEnfocar(); decir("Sesión de enfermería finalizada."); }
  if (b.id === "hora-real") { almacen.removeItem("ahora-demo"); mostrar(); decir("Usando la hora real."); }

  if (b.id === "cancelar-ayuda") {
    almacen.removeItem("ayuda-" + codigo);
    mostrar();
    document.getElementById("pedir-ayuda").focus();
    decir("Aviso cancelado.");
  }
  if (b.id === "visto-enf") {
    guardar("visto-enf-" + recuperar("paciente"), ahora().toISOString());
    mostrar();
    const t = main.querySelector("h1"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
  }
  if (b.id === "entendido-uso") {
    guardar("uso-visto-" + recuperar("paciente"), true);
    if (location.hash === "#como-usar") location.hash = "#inicio"; else mostrarYEnfocar();
    return;
  }
});

/* ---------- 8. Arranque ---------- */
window.addEventListener("hashchange", mostrarYEnfocar);

// Decisión 147 (Kathy): muchas personas mayores ven la pantalla y creen que eso es todo, y no bajan.
// Abajo aparece "Hay más abajo" con una flecha mientras quede contenido por ver. Al tocarlo baja solo un poco
// (no salta al final), para invitar a seguir deslizando. Se va cuando se llega al final. No sale en enfermería (computador).
const masAbajo = document.createElement("button");
masAbajo.type = "button"; masAbajo.id = "mas-abajo"; masAbajo.className = "mas-abajo"; masAbajo.hidden = true;
// Decisión 201 (Kathy): más chico, como una flecha redonda abajo a la derecha (el nombre "Hay más abajo" sigue para lectores de pantalla)
masAbajo.setAttribute("aria-label", "Hay más abajo"); masAbajo.title = "Hay más abajo";
masAbajo.innerHTML = '<span class="flecha" aria-hidden="true">↓</span><span class="mas-texto" aria-hidden="true">Más</span>';
document.body.appendChild(masAbajo);
function revisarMasAbajo() {
  const enEnfermeria = document.body.classList.contains("vista-enfermera");
  // Decisión 161 (revisión como adulto mayor): tapaba texto. Ahora solo sale arriba de la pantalla (se esconde apenas
  // la persona baja un poco) y solo si falta contenido de la guía, no solo el pie de página.
  const falta = main.getBoundingClientRect().bottom - window.innerHeight;
  // Decisión 220 (revisión del paciente, falla 5): el botón va sobre una franja de lado a lado (estilos.css). Si el título de
  // la pantalla todavía no se ve entero (letra al doble: el menú ocupa casi toda la pantalla), no sale, para no taparlo.
  const h1 = main.querySelector("h1");
  const altoFranja = Math.min(3 * parseFloat(getComputedStyle(document.documentElement).fontSize), 72) + 8;
  const tituloVisible = !h1 || h1.getBoundingClientRect().bottom <= window.innerHeight - altoFranja;
  const ver = !enEnfermeria && window.scrollY < 80 && falta > 48 && tituloVisible;
  if (masAbajo.hidden === ver) masAbajo.hidden = !ver;
  document.body.classList.toggle("con-mas-abajo", ver);
}
masAbajo.addEventListener("click", function () {
  const suave = !(window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches);
  window.scrollBy({ top: Math.round(window.innerHeight * 0.6), behavior: suave ? "smooth" : "auto" });
});
window.addEventListener("scroll", revisarMasAbajo, { passive: true });
window.addEventListener("resize", revisarMasAbajo);
if (window.ResizeObserver) new ResizeObserver(revisarMasAbajo).observe(document.body);
document.addEventListener("toggle", revisarMasAbajo, true);

(async function iniciar() {
  try {
    await cargarDatos();
  } catch (err) {
    main.innerHTML = '<h1 tabindex="-1">No se pudo abrir la guía</h1><p>Abra la guía con un servidor local (por ejemplo Live Server). Detalle: ' + esc(err.message) + "</p>";
    return;
  }
  // Si llegó por el enlace compartido (?codigo=CIR-4821), se abre ese plan
  const codigoEnlace = new URLSearchParams(location.search).get("codigo");
  if (codigoEnlace && buscarPaciente(codigoEnlace)) {
    const idEnlace = buscarPaciente(codigoEnlace).id;
    // Decisión 107: si en este navegador ya se creó una clave para ese paciente, se pide antes de abrir el plan
    if (tieneClave(idEnlace) && recuperar("paciente", null) !== idEnlace) { almacen.removeItem("paciente"); pacienteEnClave = idEnlace; }
    else guardar("paciente", idEnlace);
  }
  // Modo demostración por enlace (?ahora=2027-01-11T10:00): fija la hora simulada solo si todavía no hay una
  const ahoraEnlace = new URLSearchParams(location.search).get("ahora");
  if (ahoraEnlace && /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(ahoraEnlace) && !recuperar("ahora-demo", null)) guardar("ahora-demo", ahoraEnlace);
  mostrar();

  // Funciona sin conexión después de la primera carga
  if ("serviceWorker" in navigator && location.protocol.startsWith("http")) navigator.serviceWorker.register("sw.js").catch(function () {});
})();

// Pestañas de enfermería: flechas izquierda/derecha, Inicio y Fin (patrón de pestañas WAI-ARIA)
main.addEventListener("keydown", function (e) {
  const tab = e.target.closest && e.target.closest('[role="tab"]');
  if (!tab) return;
  const ids = PESTANAS_ENF.map(function (t) { return t.id; });
  let i = ids.indexOf(tab.dataset.pestana);
  if (e.key === "ArrowRight") i = (i + 1) % ids.length;
  else if (e.key === "ArrowLeft") i = (i - 1 + ids.length) % ids.length;
  else if (e.key === "Home") i = 0;
  else if (e.key === "End") i = ids.length - 1;
  else return;
  e.preventDefault();
  guardar("pestana-enf", ids[i]);
  mostrar();
  document.getElementById("tab-" + ids[i]).focus();
});

// Decisión 208: un formulario con algo marcado o escrito, y sin guardar, no se borra al actualizar la pantalla
function guardarBorradores() {
  const r = [];
  document.querySelectorAll("main form[data-sin-guardar]").forEach(function (f) {
    if (!f.id && !f.className) return;
    f.querySelectorAll("input, textarea, select").forEach(function (el) {
      const sel = el.id ? "#" + CSS.escape(el.id) : (el.name ? '[name="' + CSS.escape(el.name) + '"][value="' + CSS.escape(el.value) + '"]' : "");
      if (sel) r.push({ sel: sel, value: el.value, checked: el.checked, tipo: el.type });
    });
  });
  return r;
}
function restaurarBorradores(r) {
  r.forEach(function (x) { const el = document.querySelector("main " + x.sel); if (!el) return;
    if (x.tipo === "radio" || x.tipo === "checkbox") { el.checked = x.checked; if (x.checked) el.dispatchEvent(new Event("change", { bubbles: true })); }
    else { el.value = x.value; el.dispatchEvent(new Event("change", { bubbles: true })); }
    const f = el.closest("form"); if (f) f.dataset.sinGuardar = "1";
    let d = el.closest("details"); while (d) { d.open = true; d = d.parentElement && d.parentElement.closest("details"); } });
}
document.addEventListener("input", function (e) { const f = e.target.closest && e.target.closest("form"); if (f) f.dataset.sinGuardar = "1"; });
// Decisión 225 (Kathy: "cuando el paciente complete sus nombres debe escribir cada palabra partiendo con mayúscula"):
// mientras se escribe un nombre, la primera letra de cada palabra queda en mayúscula, sin mensaje de error y sin mover el cursor
document.addEventListener("input", function (e) {
  const c = e.target;
  if (!c.classList || !(c.classList.contains("campo-nombre") || c.classList.contains("campo-parentesco"))) return;
  const v = c.value, n = c.classList.contains("campo-nombre") ? nombreConMayusculas(v) : primeraMayuscula(v);
  if (n === v || n.length !== v.length) return;
  const a = c.selectionStart, b = c.selectionEnd;
  c.value = n;
  try { c.setSelectionRange(a, b); } catch (err) {}
});
// Decisión 229 (Kathy: "en esos ítems acepte solo letras"): en los nombres y el parentesco solo entran letras (con tildes,
// ñ y ü), espacios, guion, apóstrofo y punto (Ana-María, O'Higgins, Sra.). Un número o un signo no se escribe y un aviso
// dice por qué, también al lector de pantalla. Lo que ya estaba escrito (por ejemplo "Rosa (acompañante ficticia)",
// de los datos de ejemplo) no se toca: se revisa solo lo que se escribe o se pega.
const NO_LETRA = /[^\p{L}\p{M} \-'’.]/gu;
function avisoSoloLetras(campo, mostrar, frase) {
  let p = document.getElementById(campo.id + "-letras");
  if (!p) {
    if (!mostrar) return;
    p = document.createElement("p"); p.id = campo.id + "-letras"; p.className = "aviso-letras"; p.setAttribute("role", "status");
    (campo.closest(".tel-grupo") || campo).insertAdjacentElement("afterend", p);
  }
  const texto = mostrar ? (frase || "Aquí solo se escriben letras.") : "";
  if (p.textContent !== texto) setTimeout(function () { p.textContent = texto; }, 50);   // después de crearlo, para que el lector lo anuncie
}
document.addEventListener("beforeinput", function (e) {
  const c = e.target;
  if (!c.classList || !c.classList.contains("solo-letras") || !e.inputType || e.inputType.indexOf("insert") !== 0) return;
  const nuevo = e.data != null ? e.data : (e.dataTransfer ? e.dataTransfer.getData("text/plain") : "");
  if (!nuevo || !NO_LETRA.test(nuevo)) { NO_LETRA.lastIndex = 0; if (nuevo) avisoSoloLetras(c, false); return; }
  NO_LETRA.lastIndex = 0;
  if (e.inputType === "insertCompositionText") return;   // teclados con sugerencias: lo revisa el evento "input"
  e.preventDefault();
  const limpio = nuevo.replace(NO_LETRA, "").replace(/\s+/g, " ");
  if (limpio) { c.setRangeText(limpio, c.selectionStart, c.selectionEnd, "end"); c.dispatchEvent(new Event("input", { bubbles: true })); }
  avisoSoloLetras(c, true);
});
// Decisión 241 (Kathy: "que acepte solo números"): en los teléfonos solo entran números. Si se pega un número con
// espacios, guiones o +56, queda limpio (los 9 números) en vez de rechazarse. Un signo escrito a mano muestra un aviso.
document.addEventListener("input", function (e) {
  const c = e.target;
  if (!c.classList || !c.classList.contains("solo-numeros")) return;
  const v = c.value;
  let d = v.replace(/\D/g, "");
  if (d.length >= 11 && d.indexOf("56") === 0) d = d.slice(2);
  else if (d.length === 10 && d.charAt(0) === "0") d = d.slice(1);
  if (/^[\d ]*$/.test(v) && d.length <= 9) { avisoSoloLetras(c, false); return; }   // números (y espacios) bien escritos
  const pegado = e.inputType === "insertFromPaste" || v.length - (c.dataset.antes || "").length > 1;
  c.value = d.slice(0, 9);
  try { c.setSelectionRange(c.value.length, c.value.length); } catch (err) {}
  if (!pegado) avisoSoloLetras(c, true, "Aquí solo se escriben números.");
});
document.addEventListener("focusin", function (e) { const c = e.target; if (c.classList && c.classList.contains("solo-numeros")) c.dataset.antes = c.value; });
document.addEventListener("keyup", function (e) { const c = e.target; if (c.classList && c.classList.contains("solo-numeros")) c.dataset.antes = c.value; });
// Respaldo para teclados que no avisan antes de escribir: se quitan los números y signos que entraron (no los paréntesis de lo ya guardado)
document.addEventListener("input", function (e) {
  const c = e.target;
  if (!c.classList || !c.classList.contains("solo-letras")) return;
  const v = c.value, n = v.replace(/[^\p{L}\p{M} \-'’.()]/gu, "");
  if (n === v) return;
  const a = Math.max(0, c.selectionStart - (v.length - n.length));
  c.value = n;
  try { c.setSelectionRange(a, a); } catch (err) {}
  avisoSoloLetras(c, true);
});
document.addEventListener("change", function (e) { const f = e.target.closest && e.target.closest("form"); if (f && e.target.id !== "buscar-codigo") f.dataset.sinGuardar = "1"; });
function hayFormularioSinGuardar() {
  return !!(document.querySelector("form[data-sin-guardar]") || document.getElementById("dialogo-tel"));
}
window.hayFormularioSinGuardar = hayFormularioSinGuardar;

// Decisión 122 (revisión B2): cada minuto se recalculan los avisos que dependen de la hora (atraso, "No ha llegado",
// menos de 24 horas, "Atrasado"). Solo con la hora real (en la demostración la hora está fija) y sin interrumpir:
// no se redibuja si la persona está escribiendo, tiene algo abierto o está recorriendo la pantalla con el teclado.
function refrescarSiSePuede() {
  const a = document.activeElement;
  const enTitulo = a && a.tagName === "H1" && main.contains(a);
  if (a && a !== document.body && a !== main && !enTitulo && main.contains(a)) return;
  if (hayFormularioSinGuardar()) return;
  if (main.querySelector("details[open]:not(.med-flujo):not(.hoy-detalle):not(.detalle-semana)")) return;
  soloSiCambia = true;
  try { mostrar(); } finally { soloSiCambia = false; }
  if (enTitulo && !main.contains(a)) { const h1 = main.querySelector("h1"); if (h1) h1.focus(); }
}
// Decisión 258 (Kathy: "cuando el paciente marque ayuda, que salga la alerta al tiro a la enfermera"): con las dos
// vistas abiertas en el mismo navegador (dos ventanas o pestañas), lo que guarda una se ve de inmediato en la otra.
// Con las mismas precauciones del refresco de cada minuto: no se redibuja si la persona está escribiendo.
window.addEventListener("storage", function () {
  if (!datos.pacientes) return;
  refrescarSiSePuede();
});
setInterval(function () {
  if (!datos.pacientes || recuperar("ahora-demo", null)) return;
  const a = document.activeElement;
  const enTitulo = a && a.tagName === "H1" && main.contains(a);
  if (a && a !== document.body && a !== main && !enTitulo && main.contains(a)) return;
  if (hayFormularioSinGuardar()) return;   // decisión 208 (antes: cualquier details abierto, y los registros vienen abiertos)
  if (main.querySelector("details[open]:not(.med-flujo):not(.hoy-detalle):not(.detalle-semana)")) return;
  soloSiCambia = true;
  try { mostrar(); } finally { soloSiCambia = false; }
  if (enTitulo && !main.contains(a)) { const h1 = main.querySelector("h1"); if (h1) h1.focus(); }
}, 60000);

// Reloj de enfermería: con la hora real se actualiza cada 30 segundos (solo el texto, para no mover el foco)
setInterval(function () {
  const r = document.getElementById("reloj-hora");
  if (r && !recuperar("ahora-demo", null)) r.textContent = formatoHora(new Date());
}, 30000);

// D. Escuchar el siguiente paso en voz alta (extra, para personas con muy poca visión). Usa la voz del propio celular.
function puedeHablar() { return "speechSynthesis" in window && typeof SpeechSynthesisUtterance === "function"; }
function textoParaEscuchar() {
  const tarjeta = document.querySelector('[aria-labelledby="titulo-sig"]');
  if (!tarjeta) return "";
  const partes = [".cuando", ".titulo-paso strong", ".sig-cabeza .etiqueta"].map(function (sel) {
    const el = tarjeta.querySelector(sel); return el ? el.textContent : ""; });
  const texto = tarjeta.querySelector(".texto-paso");
  const aviso = tarjeta.querySelector(".aviso-critico");
  const tit = document.getElementById("titulo-sig");
  return [(tit ? tit.textContent : "Su siguiente paso") + "."].concat(partes, texto ? texto.textContent : "", aviso ? aviso.textContent : "").map(function (t) { return t.trim().replace(/[.:]+$/, ""); }).filter(Boolean).join(". ") + ".";
}

main.addEventListener("click", function (e) {
  const b = e.target.closest && e.target.closest("#escuchar");
  if (!b || !puedeHablar()) return;
  function volver() { b.setAttribute("aria-pressed", "false"); b.lastChild.textContent = " Escuchar"; }
  if (b.getAttribute("aria-pressed") === "true") {   // segundo toque: detener
    window.speechSynthesis.cancel();
    volver();
    return;
  }
  const voz = new SpeechSynthesisUtterance(textoParaEscuchar());
  voz.lang = "es-CL";
  voz.rate = 0.9;                      // un poco más lento, más fácil de seguir
  voz.onend = volver;
  voz.onerror = volver;
  window.speechSynthesis.cancel();      // por si quedó algo sonando
  b.setAttribute("aria-pressed", "true");
  b.lastChild.textContent = " Detener";
  window.speechSynthesis.speak(voz);
});

// Decisiones 105, 117, 223 y 226: el botón "Alto contraste" se quitó del todo (decisión 246, Kathy: "genera distracción").
// Toda la app usa los colores normales, que cumplen WCAG 2.1 AA, aunque alguien lo hubiera activado antes.

// Decisión 106 (Kathy: "falta un botón de volver a inicio"): en la demostración, enlace a la portada
// ("Soy paciente / Soy profesional de la salud"). Solo aparece si se entró por la portada; la app real no lo muestra.
(function () {
  let desdePortada = false;
  try { desdePortada = sessionStorage.getItem("demo-iniciada") === "1"; } catch (e) {}
  const cabecera = document.querySelector(".cabecera");
  // Decisión 155: con el enlace de pacientes no aparece (la portada sí comparte datos con Supabase)
  if (!desdePortada || !cabecera || soloPaciente()) return;
  // Decisión 222 (revisión v55, R2 desde demo.html): el enlace va en la misma línea de "Prototipo con datos ficticios".
  // Antes era un botón de dos líneas arriba de todo (74 px) y la fecha del siguiente paso quedaba bajo la franja de "Más".
  // Dice "Demostración", no "Inicio", para no confundirlo con "🏠 Inicio" (decisión 124).
  const logo = cabecera.querySelector(".logo");
  const a = document.createElement("a");
  a.className = "volver-demo"; a.href = "demo.html";
  a.innerHTML = '<span aria-hidden="true">← </span>Demostración'; a.title = "Volver al inicio de la demostración";
  if (logo) logo.appendChild(a);
  else { const p = document.createElement("p"); p.appendChild(a); cabecera.insertBefore(p, cabecera.firstChild); }
})();


// Decisión 107: envío de clave del paciente, cambio de clave e ingreso de enfermería (simulados, ver README.md, sección "Supuestos, límites y seguridad")
async function enviarClave(form) {
  const id = form.dataset.id;
  const pin = document.getElementById("pin").value.trim();
  const error = function (msg) { main.innerHTML = pantallaClave(id, msg); document.getElementById("pin").focus(); };
  if (tieneClave(id) && claveBloqueada(id)) return error(CLAVE_BLOQUEADA);
  if (tieneClave(id) && esperaDe(id)) return error("Espere " + textoEspera(esperaDe(id)) + " antes de intentar de nuevo.");
  if (!pinValido(pin)) return error("La clave debe tener 4 números.");
  if (!tieneClave(id)) {
    const pin2 = document.getElementById("pin2").value.trim();
    if (BLOQUEAR_CLAVES_FACILES && claveFacil(pin, id)) return error(CLAVE_FACIL);
    if (pin !== pin2) return error("Las dos claves no son iguales. Escríbalas de nuevo.");
    guardar("pin-" + id, await resumenPin(id, pin));
  } else if (await resumenPin(id, pin) !== recuperar("pin-" + id)) {
    return error("La clave no es correcta." + registrarFalloPac(id));
  }
  almacen.removeItem("intentos-" + id); pacienteEnClave = null;
  guardar("paciente", id);
  location.hash = "#inicio";
  mostrarYEnfocar();
  decir("Le damos la bienvenida a su guía.");
}
async function cambiarClave(form) {
  const id = form.dataset.id;
  const estado = document.getElementById("cambiar-clave-estado");
  const actual = document.getElementById("pin-actual");
  const nueva = document.getElementById("pin-nueva").value.trim();
  const nueva2 = document.getElementById("pin-nueva2").value.trim();
  if (actual && await resumenPin(id, actual.value.trim()) !== recuperar("pin-" + id)) { estado.textContent = "La clave actual no es correcta."; return; }
  if (!pinValido(nueva)) { estado.textContent = "La clave nueva debe tener 4 números."; return; }
  if (BLOQUEAR_CLAVES_FACILES && claveFacil(nueva, id)) { estado.textContent = CLAVE_FACIL; return; }
  if (nueva !== nueva2) { estado.textContent = "Las dos claves nuevas no son iguales."; return; }
  guardar("pin-" + id, await resumenPin(id, nueva));
  form.reset();
  estado.textContent = "✔ Listo. Su clave se cambió.";
}
async function entrarEnfermeria() {
  const usuario = document.getElementById("enf-usuario").value.trim().toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "");   // acepta "azócar" con tilde
  const clave = document.getElementById("enf-clave").value;
  const error = function (msg) { main.innerHTML = pantallaLoginEnfermeria(msg); document.getElementById("enf-usuario").focus(); };
  if (bloqueado()) return error("Espere unos segundos antes de intentar de nuevo.");
  if (!usuario || !clave) return error("Escriba su usuario y su clave.");
  if (CLAVE_ENF.indexOf(await resumen("guia|" + usuario + "|" + clave)) === -1) return error("El usuario o la clave no son correctos." + registrarFallo());
  intentosFallidos = 0;
  sesionSet("sesion-enfermeria", "1");
  mostrarYEnfocar();
}
main.addEventListener("change", function (e) {
  if (!e.target.matches || !e.target.matches("[data-mostrar-clave]")) return;
  const form = e.target.closest("form");
  form.querySelectorAll("input.pin").forEach(function (i) { i.type = e.target.checked ? "text" : "password"; });
});
