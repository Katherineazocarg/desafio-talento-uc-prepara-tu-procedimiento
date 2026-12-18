/* app.js: muestra las pantallas y guarda lo que la persona marca.
   Pantallas (según lo que va después de # en la dirección):
   #inicio     -> número de Historia Clínica (también acepta el código de cirugía) o "Su siguiente paso"
   #plan       -> todo el plan, para marcar pasos
   #simple     -> vista simple para el acompañante (compartir o imprimir)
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
const almacen = {
  setItem: function (k, v) { try { localStorage.setItem(k, v); } catch (e) { memoria[k] = v; } },
  getItem: function (k) { try { return localStorage.getItem(k); } catch (e) { return k in memoria ? memoria[k] : null; } },
  removeItem: function (k) { try { localStorage.removeItem(k); } catch (e) { delete memoria[k]; } }
};
function guardar(clave, valor) { almacen.setItem(clave, JSON.stringify(valor)); }
function recuperar(clave, siNoHay) {
  const v = almacen.getItem(clave);
  return v === null ? siNoHay : JSON.parse(v);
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
// E. Búsqueda de enfermería: acepta cualquier paciente (también los de la lista), por código de paciente o de cirugía
function buscarParaEnfermeria(texto) {
  const limpio = normalizarCodigo(texto);
  if (!limpio) return null;
  const soloNumero = /^[0-9]+$/.test(limpio) ? Number(limpio) : null;
  return datos.pacientes.find(function (p) {
    return [p.codigo, p.id].filter(Boolean).some(function (c) {
      const delPaciente = normalizarCodigo(c);
      return delPaciente === limpio || (soloNumero !== null && Number(delPaciente.replace(/[^0-9]/g, "")) === soloNumero);
    });
  }) || null;
}

function buscarPaciente(codigo) {
  const limpio = normalizarCodigo(codigo);
  if (!limpio) return null;
  const soloNumero = /^[0-9]+$/.test(limpio) ? Number(limpio) : null;
  return datos.pacientes.find(function (p) {
    if (!p.codigo) return false;                      // los de la lista de enfermería no entran a la guía
    return [p.codigo, p.id].some(function (c) {
      const delPaciente = normalizarCodigo(c);
      if (delPaciente === limpio) return true;
      // Si escribió solo el número, se compara con el número del código
      return soloNumero !== null && Number(delPaciente.replace(/[^0-9]/g, "")) === soloNumero;
    });
  }) || null;
}
function pacientePorId(id) {
  return datos.pacientes.find(function (p) { return p.id === id; }) || null;
}

function estadoPaciente(paciente) {
  const procedimiento = datos.procedimientos.find(function (p) { return p.procedimiento_id === paciente.procedimiento_id; });
  const marcados = recuperar("marcados-" + paciente.id, paciente.pasos_marcados || []);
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
}
function marcarPaso(idPaciente, idPaso, hecho) {
  const paciente = pacientePorId(idPaciente);
  if (!hecho) { const m = recuperar("por-enf-" + idPaciente, null); if (m && m[idPaso]) { delete m[idPaso]; guardar("por-enf-" + idPaciente, m); } }
  let marcados = recuperar("marcados-" + idPaciente, paciente.pasos_marcados || []);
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
    (at ? '<p class="confirmado" id="atraso-ok"><strong>✔ Usted avisó</strong> a las ' + formatoHora(new Date(at.hora)) +
      " horas que llegará " + textoAtraso(at.min) + " tarde. Enfermería ya sabe. Si cambia, avise de nuevo.</p>"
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
// R4: frase corta que explica por qué un paso es muy importante
const AVISO_CRITICO = "Este paso es clave para que su intervención se pueda hacer el día indicado. Si tiene dudas, pida ayuda.";

function textoCirugia(fecha) {
  return "El " + formatoDiaCompleto(fecha) + ", a las " + formatoHora(fecha) + " horas";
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

function procedimientoHTML(est) {
  const esp = datos.listas.especialidad[String(est.procedimiento.especialidad_codigo)];
  return "<p><strong>Procedimiento:</strong> " + esc(est.procedimiento.nombre) + (esp ? " (" + esc(esp) + ")" : "") + "</p>";
}

// Datos del acompañante: los del archivo, más lo que el paciente escriba en "Mi acompañante"
function acompanante(p) {
  const base = p.acompanante || {};
  const propio = recuperar("acompanante-" + p.id, {});
  return { nombre: propio.nombre || base.nombre || "", parentesco: propio.parentesco || base.parentesco || "", telefono: propio.telefono || "" };
}
function nombreAcompanante(p) {
  const a = acompanante(p);
  if (!a.nombre) return "";
  return esc(a.nombre) + (a.parentesco ? ", " + esc(a.parentesco) : "") +
    (a.telefono ? ' · <a href="tel:' + esc(a.telefono) + '">' + esc(a.telefono) + "</a>" : "");
}

// "¿Cómo lo hago?": explicación breve de un paso (datos/detalles_pasos.json)
function detalleHTML(paso, idPaciente) {
  const d = datos.detalles[paso.id];
  if (!d || !d.como || !d.como.length) return "";
  let html = '<details class="como"><summary>¿Cómo lo hago?</summary>' +
    (d.lista ? "<p>Lleve:</p>" : "") + "<ul>" +
    d.como.map(function (t) { return "<li>" + esc(t) + "</li>"; }).join("") + "</ul>";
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
function ochoDigitos(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (d.length === 11 && d.indexOf("569") === 0) d = d.slice(3);
  else if (d.length === 9 && d.charAt(0) === "9") d = d.slice(1);
  return d;
}
function digitosFijo(tel) {
  let d = String(tel || "").replace(/\D/g, "");
  if (d.length === 11 && d.indexOf("56") === 0) d = d.slice(2);
  else if (d.length === 10 && d.charAt(0) === "0") d = d.slice(1);   // forma antigua con 0 inicial
  return d;
}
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
function tipoElegido(campo) {
  const r = document.querySelector('input[name="' + campo.id + '-tipo"]:checked');
  return r ? r.value : "celular";
}
// Lee el campo: "" si está vacío, null si el número no es válido, o el teléfono completo
function leerTelefono(campo) {
  if (tipoElegido(campo) === "fijo") {
    const f = digitosFijo(campo.value);
    if (!f) return "";
    return f.length === 9 && /^[2-8]/.test(f) ? fijoCompleto(f) : null;
  }
  const d = ochoDigitos(campo.value);   // si pegó el número completo (+56 9 ...), se queda con los 8 últimos
  if (!d) return "";
  return d.length === 8 ? telefonoCompleto(d) : null;
}
function mensajeTelefono(campo) {
  if (tipoElegido(campo) === "fijo" && /^9/.test(digitosFijo(campo.value))) return "Ese número parece de celular: elija \u201cCelular\u201d más arriba.";
  return tipoElegido(campo) === "fijo"
    ? "El teléfono fijo debe tener 9 números, con el código de área (por ejemplo, 2 2345 6789)."
    : "El celular debe tener 8 números después de +56 9.";
}
const AYUDA_TEL = {
  celular: "Escriba los 8 números que van después de +56 9. Por ejemplo: 1234&nbsp;5678.",
  fijo: "Escriba los 9 números, con el código de área. Por ejemplo, en Santiago: 2&nbsp;2345&nbsp;6789."
};
function campoTelefonoHTML(idCampo, etiqueta, ayudaExtra, valor) {
  const tipo = tipoTelefono(valor);
  const radio = function (v, texto) {
    return '<label class="opcion"><input type="radio" name="' + idCampo + '-tipo" value="' + v + '" data-tel-tipo="' + idCampo + '"' +
      (tipo === v ? " checked" : "") + "> <span>" + texto + "</span></label>";
  };
  return '<fieldset class="telefono"><legend>' + etiqueta + "</legend>" +
    '<div class="tel-tipo">' + radio("celular", "Celular") + radio("fijo", "Teléfono fijo") + "</div>" +
    '<label for="' + idCampo + '">Número</label>' +
    '<p class="ayuda" id="' + idCampo + '-ayuda">' + (ayudaExtra ? ayudaExtra + " " : "") + '<span id="' + idCampo + '-ayuda-tipo">' + AYUDA_TEL[tipo] + "</span></p>" +
    '<div class="tel-grupo"><span class="prefijo" id="' + idCampo + '-prefijo" aria-hidden="true">' + (tipo === "fijo" ? "+56" : "+56 9") + "</span>" +
    '<input type="tel" inputmode="numeric" id="' + idCampo + '" aria-describedby="' + idCampo + '-ayuda" autocomplete="off" value="' +
    esc(tipo === "fijo" ? digitosFijo(valor) : ochoDigitos(valor)) + '"></div></fieldset>';
}
// Al cambiar entre celular y fijo, cambian el "+56 9"/"+56" y la ayuda
document.addEventListener("change", function (e) {
  const idCampo = e.target.getAttribute && e.target.getAttribute("data-tel-tipo");
  if (!idCampo) return;
  const tipo = e.target.value;
  const pre = document.getElementById(idCampo + "-prefijo"); if (pre) pre.textContent = tipo === "fijo" ? "+56" : "+56 9";
  const ay = document.getElementById(idCampo + "-ayuda-tipo"); if (ay) ay.innerHTML = AYUDA_TEL[tipo];
  const c = document.getElementById(idCampo); if (c) c.removeAttribute("aria-invalid");
});

// Decisión 79: si la hora del paso cae de madrugada (00:00 a 05:59), se avisa que se puede marcar antes de acostarse.
// La hora oficial no cambia (R1 y CA1); solo se ayuda a marcarlo a tiempo.
function madrugadaHTML(paso) {
  if (paso.hecho || paso.fecha <= ahora()) return "";
  const h = paso.fecha.getHours();
  if (h >= 6 || esLlegada(paso)) return "";
  return '<p class="madrugada"><span aria-hidden="true">🌙</span> Esta hora es de madrugada. Puede marcarlo antes, al acostarse.</p>';
}

// "¿Por qué es importante?" plegado: junta el aviso de paso clave y la explicación, para que el paso quepa en la pantalla
function porQueCortoHTML(paso) {
  const d = datos.detalles[paso.id];
  if (!paso.critico && !(d && d.por_que)) return "";
  return '<details class="como"><summary>¿Por qué es importante?</summary>' +
    (paso.critico ? '<p class="aviso-critico">' + AVISO_CRITICO + "</p>" : "") +
    (d && d.por_que ? "<p>" + esc(d.por_que) + "</p>" : "") + "</details>";
}

function notaHTML(paso, idPaciente) {
  const nota = recuperar("nota-" + idPaciente + "-" + paso.id, "");
  return nota ? '<p class="nota"><strong>Su anotación:</strong> ' + esc(nota) + "</p>" : "";
}

// Felicitación al marcar un paso: no bloquea, no mueve el foco y el lector de pantalla la lee
const MENSAJE_APLAUSO = "¡Bien hecho! Está más cerca de su intervención. Su equipo le espera.";
function mostrarAplauso() {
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
    '<p class="acompana">Esta es una guía simple que le indica, paso a paso, qué hacer para prepararse antes de su procedimiento. ' +
    "Le diremos el día y la hora de cada paso, y podrá marcar lo que ya hizo.</p>" +
    '<p class="acompana"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong> Si tiene dudas, puede pedir ayuda a enfermería desde esta misma guía, con el botón "Pedir ayuda".</p>' +
    "<p>Para empezar, escriba su número de Historia Clínica. Está en el papel que le entregaron en la consulta.</p>" +
    '<form id="form-codigo" novalidate>' +
    '<label for="codigo">Número de Historia Clínica</label>' +
    // Decisión 91: "PAC-" ya escrito; el paciente escribe solo los números (teclado numérico en el celular).
    // Si pega el código completo (PAC-061 o el de cirugía, CIR-4821) también funciona: buscarPaciente lo limpia.
    '<p class="ayuda" id="codigo-ayuda">Escriba solo los números que van después de PAC-. Por ejemplo: 061.</p>' +
    (error ? '<p class="error" id="codigo-error">' + esc(error) + "</p>" : "") +
    '<div class="tel-grupo"><span class="prefijo" aria-hidden="true">PAC-</span>' +
    '<input type="text" inputmode="numeric" id="codigo" name="codigo" autocomplete="off" autocapitalize="characters" ' +
    'aria-describedby="codigo-ayuda' + (error ? " codigo-error" : "") + '"' + (error ? ' aria-invalid="true"' : "") + "></div>" +
    '<p><button type="submit" class="ancho">Ver mi plan</button></p>' +
    "</form>";
}

// 5b. Siguiente paso (R2) con recordatorio
function pantallaInicio(est) {
  const sig = siguientePaso(est.plan);
  const av = avance(est.plan);
  const cambiados = est.plan.filter(function (p) { return p.cambio; }).length;
  const nombre = recuperar("nombre-" + est.paciente.id, "");
  const tipoId = datos.listas.tipo_identificador[String(est.paciente.tipo_identificador)] || "";
  let html = '<h1 tabindex="-1">Hola' + (nombre ? ", " + esc(nombre) : "") + "</h1>";
  if (esReprogramada(est)) {
    const med = est.plan.find(esMedicamento);
    const conf = confirmacionReprog(est.cambio);
    const id = esc(est.paciente.id);
    html += '<div class="alerta" role="alert">' +
      (conf === "confirmo" ? "<p><strong>Su intervención se cambió.</strong> No se cumplió a tiempo la suspensión de su medicamento, que debía hacerse días antes de la intervención.</p>"
        : "<p><strong>Enfermería le propone una nueva fecha para su intervención.</strong> No se cumplió a tiempo la suspensión de su medicamento, que debía hacerse días antes de la intervención.</p>") +
      (med && !med.hecho ? "<p><strong>Suspenda el medicamento " + esc(med.cuando.charAt(0).toLowerCase() + med.cuando.slice(1)) + ".</strong></p>" : "") +
      "<p><strong>" + (conf === "confirmo" ? "Su nueva intervención es " : "Nueva fecha propuesta: ") + esc(textoCirugia(est.fechaCirugia).toLowerCase()) + ".</strong> Antes era " + esc(textoCirugia(est.fechaOriginal).toLowerCase()) + ".</p>" +
      (conf === "pendiente" ? '<p>¿Puede venir ese día?</p><div class="botones"><button type="button" data-conf-reprog="' + id + '" data-estado="confirmo" data-quien="paciente en su guía">Sí, confirmo la nueva fecha</button>' +
        '<button type="button" class="secundario" data-conf-reprog="' + id + '" data-estado="no-acepta" data-quien="paciente en su guía">No puedo ese día</button></div>' : "") +
      (conf === "no-acepta" ? "<p>Usted nos dijo que no puede ese día. Enfermería le llamará para buscar otra fecha.</p>" : "") +
      '<p>Revisamos todos sus pasos con la nueva fecha. <a href="#plan">Ver qué cambió</a></p></div>';
  }
  html += avisoEnfermeriaHTML(est);
  // Datos de la intervención: van después del siguiente paso para que el paso se vea sin bajar (R2)
  const datosIntervencion = (tipoId ? '<p class="ayuda">' + esc(tipoId) + ": " + esc(est.paciente.id) + "</p>" : "") +
    '<p class="cirugia-top">Su intervención es: <strong>' + esc(est.procedimiento.nombre) + "</strong><br>" +
    esc(textoCirugia(est.fechaCirugia)) + "</p>" +
    // Decisión 81: se abre ahí mismo y muestra la dirección (antes era un botón que bajaba a otra tarjeta y en la primera visita no hacía nada)
    '<details class="donde"><summary>¿Dónde es mi intervención?</summary><div class="donde-detalle">' + lugarHTML() + "</div></details>";
  // Primer paso: pedir los datos del acompañante si todavía no hay teléfono
  if (!acompanante(est.paciente).telefono && !recuperar("ac-despues-" + est.paciente.id, false)) {
    return html + datosIntervencion + '<section class="tarjeta" aria-labelledby="titulo-datos"><h2 id="titulo-datos">Sus datos</h2>' +
      "<p>Revise que sean correctos. Si algo está mal, pida ayuda.</p>" + misDatosHTML(est) + "</section>" +
      formAcompanante(est, true);
  }

  // El día de la intervención: el paciente avisa que llegó a admisión (simulado: no hay sistema real de admisión)
  const llego = recuperar("llegada-" + est.paciente.id, null);
  const esDiaIntervencion = mismoDia(est.fechaCirugia, ahora());
  const sigEsLlegada = sig && sig.titulo === "Llegar al centro";
  if (esDiaIntervencion && (llego || !sigEsLlegada)) {
    html += '<section class="tarjeta principal" aria-labelledby="titulo-llegada"><h2 id="titulo-llegada">Hoy es su intervención</h2>' +
      (llego
        ? '<p class="confirmado"><strong>✔ Usted avisó que llegó</strong> a las ' + formatoHora(new Date(llego)) + " horas. Enfermería ya sabe que está aquí.</p>"
        : "<p>Cuando llegue a admisión (" + esc(datos.establecimiento.recepcion || "mesón de admisión") + "), toque este botón para avisar a enfermería.</p>" +
          '<button type="button" class="ancho" id="ya-llegue">Ya llegué a admisión</button>' + atrasoHTML(est)) +
      "</section>";
  }

  if (!sig) {
    html += '<div class="tarjeta principal"><h2>¡Listo!</h2><p>Ya hizo todos los pasos. Lo esperamos en el centro.</p></div>';
  } else {
    // Recordatorio dentro de la app: si ya es hora o falta poco (menos de 3 horas)
    const horas = (sig.fecha - ahora()) / 3600000;
    let recordatorio = "";
    if (horas <= 0) {
      recordatorio = '<p class="recordatorio-corto"><span aria-hidden="true">⏰</span> <strong>Recordatorio:</strong> ya es hora.</p>';
    } else if (horas <= 3) {
      recordatorio = '<p class="recordatorio-corto"><span aria-hidden="true">⏰</span> <strong>Recordatorio:</strong> es en menos de 3 horas.</p>';
    }
    html += '<section class="tarjeta principal" aria-labelledby="titulo-sig">' +
      // "Muy importante" va al lado del título para ahorrar una línea (Kathy: "compactar")
      '<div class="sig-cabeza"><h2 id="titulo-sig">Su siguiente paso</h2>' +
      (sig.critico ? '<span class="etiqueta critico">Muy importante</span>' : "") + "</div>" +
      '<p class="cuando">' + esc(sig.cuando) + "</p>" +
      recordatorio +
      '<p class="titulo-paso">' + iconoHTML(sig) + "<strong>" + esc(sig.titulo) + "</strong></p>" +
      (sig.cambio ? "<p><del>Antes: " + esc(sig.cuandoAnterior) + "</del></p>" : "") +
      // Todo el paso en una pantalla de celular (decisión de Kathy): qué hacer, el botón y lo demás plegado
      '<p class="texto-paso">' + esc(sig.texto_simple || "") + "</p>" + madrugadaHTML(sig) +
      // "Ya lo hice" y "Escuchar" en la misma fila para que la tarjeta ocupe menos alto (Kathy: "compactar"); con texto grande se ponen uno bajo el otro
      '<div class="sig-botones"><button type="button" class="ancho" data-hecho="' + esc(sig.id) + '">' + (sigEsLlegada && esDiaIntervencion ? "Ya llegué al centro" : "Ya lo hice") + "</button>" +
      (puedeHablar() ? '<button type="button" class="secundario" id="escuchar" aria-pressed="false"><span aria-hidden="true">🔊</span> Escuchar</button>' : "") + "</div>" +
      (sigEsLlegada && esDiaIntervencion && !llego ? atrasoHTML(est) : "") +
      porQueCortoHTML(sig) + notaHTML(sig, est.paciente.id) + detalleHTML(sig, est.paciente.id) +
      "</section>";
  }

  // Decisión 101 (Kathy): la ayuda va justo después del paso, no al final de la pantalla
  html += '<p class="acompana"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong> Si tiene una duda, puede pedir ayuda cuando quiera.</p>' +
    '<p><a class="boton ayuda-btn ancho" href="#ayuda">Tengo una duda o necesito ayuda</a></p>';

  html += '<label for="avance">Avance: ' + av.hechos + " de " + av.total + " pasos listos</label>" +
    '<progress id="avance" max="' + av.total + '" value="' + av.hechos + '">' + av.hechos + " de " + av.total + "</progress>";
  html += datosIntervencion + '<details class="como"><summary>Ver mis datos</summary>' + misDatosHTML(est) + "</details>";
  if (cambiados && !esReprogramada(est)) {
    html += '<div class="alerta" role="alert"><p><strong>Su intervención cambió de fecha.</strong> ' +
      "Antes era " + esc(textoCirugia(est.fechaOriginal).toLowerCase()) + ". " +
      cambiados + (cambiados === 1 ? " instrucción cambió." : " instrucciones cambiaron.") +
      '</p><p><a href="#plan">Ver qué cambió</a></p></div>';
  }

  // Pasos muy importantes sin marcar a menos de 24 h: se avisa al paciente y aparece en la lista de enfermería (R7)
  const criticos = necesitaAyuda(est.fechaCirugia, est.plan, ahora()).filter(function (f) { return !esLlegada(f); });
  if (criticos.length) {
    html += '<div class="recordatorio"><p><strong>Falta poco para su intervención.</strong> Todavía no ha marcado ' +
      (criticos.length === 1 ? "este paso importante:" : "estos pasos importantes:") + "</p><ul>" +
      criticos.map(function (c) { return "<li>" + esc(c.titulo) + "</li>"; }).join("") + "</ul>" +
      "<p>Son clave para que su intervención se pueda hacer el día indicado. Ya le avisamos a enfermería, que podría llamarle. Si ya los hizo, márquelos. Si tiene dudas, estamos para ayudarle.</p>" +
      '<p><a class="boton ancho" href="#ayuda">Pedir ayuda</a></p></div>';
  }

  html += '<div class="tarjeta" id="mi-cirugia" tabindex="-1"><p class="cirugia"><strong>Su intervención:</strong> ' +
    textoCirugia(est.fechaCirugia) + "</p>" + procedimientoHTML(est) + lugarHTML() + "</div>";

  html += '<div class="botones"><a class="boton secundario" href="#plan">Ver todo mi plan</a>' +
    '<a class="boton secundario" href="#simple">Compartir con mi acompañante</a></div>';

  html += panelDemo(est);
  return html;
}

// 5c. Plan completo, agrupado por día, para marcar
function pantallaPlan(est) {
  const porEnf = recuperar("por-enf-" + est.paciente.id, {});
  let html = '<h1 tabindex="-1">Todo mi plan</h1>' +
    '<p class="cirugia"><strong>Su intervención:</strong> ' + esc(est.procedimiento.nombre) + ", " + textoCirugia(est.fechaCirugia).toLowerCase() + "</p>" +
    "<p>Marque cada paso cuando lo haya hecho.</p>";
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
      '<span class="cuando-lista">' + esc(p.cuando) + "</span></span></label>" +
      "<p>" + esc(p.texto_simple || "") + "</p>" + madrugadaHTML(p) + porQueHTML(p) + notaHTML(p, est.paciente.id) + detalleHTML(p, est.paciente.id) +
      // Decisión 102 (Kathy): sin etiqueta de tipo ("Hacer / No hacer / Llevar"); parecía botón y repetía lo que dice la hora
      (p.critico || p.hecho ? "<p>" + (p.critico ? '<span class="etiqueta critico">Muy importante</span> ' : "") +
        (p.hecho ? '<span class="estado-hecho">✔ Hecho</span>' : "") + "</p>" : "") +
      (p.hecho && porEnf[p.id] ? '<p class="por-enfermeria">✔ Lo marcó enfermería: ' + esc(porEnf[p.id].detalle) + "</p>" : "") +
      (p.critico && !p.hecho ? '<p class="aviso-critico">' + AVISO_CRITICO + "</p>" : "") +
      (p.cambio ? "<p><strong>Cambió:</strong><br><del>Antes: " + esc(p.cuandoAnterior) + "</del><br>" +
        "<ins>Ahora: " + esc(p.cuando) + "</ins></p>" : "") +
      "</li>";
  });
  html += "</ul>";
  return html;
}

// 5d. Vista simple para el acompañante (y sus datos de contacto)
function pantallaSimple(est) {
  const enlace = location.origin + location.pathname + "?codigo=" + encodeURIComponent(est.paciente.codigo) + "#simple";
  let html = '<h1 tabindex="-1">Plan para la ' + esc(est.procedimiento.nombre.charAt(0).toLowerCase() + est.procedimiento.nombre.slice(1)) + "</h1>" +
    pacienteHTML(est) +
    '<p class="cirugia"><strong>Intervención:</strong> ' + textoCirugia(est.fechaCirugia) + "</p>" + procedimientoHTML(est) + lugarHTML() +
    "<p><strong>Acompañante:</strong> " + nombreAcompanante(est.paciente) + "</p>" +
    '<ol class="simple">';
  est.plan.forEach(function (p) {
    html += "<li><strong>" + esc(p.cuando) + ":</strong> " + esc(p.titulo) +
      (p.hecho ? " (hecho)" : "") + (p.cambio ? " (cambió)" : "") + "</li>";
  });
  html += "</ol>" +
    '<div class="botones"><button type="button" id="compartir" data-enlace="' + esc(enlace) + '">Compartir este plan</button>' +
    '<button type="button" class="secundario" id="imprimir">Imprimir</button></div>' +
    '<p id="compartir-estado" role="status"></p>';
  html += formAcompanante(est, false);
  return html;
}

// Nombre del paciente (si lo escribió) y su número de historia clínica, para la vista del acompañante
function pacienteHTML(est) {
  const nombre = recuperar("nombre-" + est.paciente.id, "");
  const tipoId = datos.listas.tipo_identificador[String(est.paciente.tipo_identificador)] || "Identificador";
  return '<p class="cirugia"><strong>Paciente:</strong> ' + (nombre ? esc(nombre) : "Nombre no registrado (puede escribirlo más abajo)") +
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
    fila("Código de su cirugía", esc(p.codigo)) +
    fila("Intervención", esc(est.procedimiento.nombre) + (esp ? " (" + esc(esp) + ")" : "")) +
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
        "<p>Así enfermería puede llamarle si es necesario. Si prefiere, puede completarlo después.</p>"
      : "<h2>Datos del paciente y su acompañante</h2><p>Así enfermería sabe a quién llamar si lo necesita.</p>") +
    '<form id="form-acompanante" novalidate' + (primeraVez ? ' data-primera="si"' : "") + ">" +
    '<fieldset class="grupo-datos"><legend>' + (primeraVez ? "1. Sus datos" : "Paciente") + "</legend>" +
    '<label for="pac-nombre">' + (primeraVez ? "Su nombre completo" : "Nombre completo del paciente") + "</label>" +
      '<input type="text" id="pac-nombre" autocomplete="off" value="' + esc(recuperar("nombre-" + est.paciente.id, "")) + '">' +
    campoTelefonoHTML("pac-telefono", primeraVez ? "Su teléfono" : "Teléfono del paciente", "", recuperar("telefono-" + est.paciente.id, "")) +
    "</fieldset>" +
    '<fieldset class="grupo-datos"><legend>' + (primeraVez ? "2. Su acompañante el día de la intervención" : "Acompañante el día de la intervención") + "</legend>" +
    (primeraVez ? '<p class="ayuda">Debe venir con un adulto que le acompañe y le lleve de vuelta a casa. Revise si estos datos son correctos.</p>' : "") +
    '<label for="ac-nombre">Nombre completo del acompañante</label><input type="text" id="ac-nombre" autocomplete="off" value="' + esc(a.nombre) + '">' +
    '<label for="ac-parentesco">Parentesco</label><p class="ayuda" id="ac-parentesco-ayuda">Por ejemplo: hija, esposo, vecina.</p>' +
    '<input type="text" id="ac-parentesco" aria-describedby="ac-parentesco-ayuda" autocomplete="off" value="' + esc(a.parentesco) + '">' +
    campoTelefonoHTML("ac-telefono", "Teléfono del acompañante", "", a.telefono) +
    "</fieldset>" +
    '<p id="ac-estado" role="status" class="error"></p>' +
    '<p><button type="submit" class="ancho">Guardar datos</button></p>' +
    (primeraVez ? '<p><button type="button" class="secundario ancho" id="ac-despues">Lo completo después</button></p>' : "") +
    "</form>" + (primeraVez ? "</section>" : "");
}

// Aviso al paciente: lo que enfermería marcó por usted desde la última vez que tocó "Entendido"
function avisoEnfermeriaHTML(est) {
  const m = recuperar("por-enf-" + est.paciente.id, {});
  const visto = recuperar("visto-enf-" + est.paciente.id, "");
  const nuevos = est.plan.filter(function (p) { return p.hecho && m[p.id] && (!visto || m[p.id].hora > visto); });
  if (!nuevos.length) return "";
  return '<div class="recordatorio enf-actualizo"><p><strong>Enfermería actualizó su plan.</strong></p><ul>' +
    nuevos.map(function (p) { return "<li>✔ <strong>" + esc(p.titulo) + ":</strong> " + esc(m[p.id].detalle) + "</li>"; }).join("") +
    '</ul><p><button type="button" class="secundario" id="visto-enf">Entendido</button></p></div>';
}

// 5d-bis. Pedir ayuda: llamar o pedir que enfermería llame
function pantallaAyuda(est) {
  let pedido = recuperar("ayuda-" + est.paciente.id, null);
  if (typeof pedido === "string") pedido = { hora: pedido, quien: "paciente", duda: "" };
  let html = '<h1 tabindex="-1">Pedir ayuda</h1>' +
    "<p class=\"acompana\"><strong>En este proceso, usted cuenta con nuestro apoyo.</strong> Ninguna pregunta es demasiado pequeña. Si tiene una duda sobre su preparación, hable con enfermería.</p>" +
    '<div class="ayuda-caja"><h2>Que enfermería me llame</h2>';
  if (pedido) {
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
      (ac.telefono ? "" : '<p class="ayuda">Si quiere que llamemos a su acompañante, puede dejar su teléfono en <a href="#simple">Vista para acompañante</a>.</p>') +
      '<label for="duda">¿Cuál es su duda? (no es obligatorio)</label>' +
      '<p class="ayuda" id="duda-ayuda">Por ejemplo: no sé qué medicamento debo dejar de tomar.</p>' +
      '<textarea id="duda" rows="3" aria-describedby="duda-ayuda"></textarea>' +
      '<p><button type="submit" class="ancho" id="pedir-ayuda">Pedir que me llamen</button></p></form>';
  }
  html += "</div>";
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
    const faltanR7 = necesitaAyuda(est.fechaCirugia, est.plan, momento);
    const faltan = faltanR7.filter(function (f) { return !esLlegada(f); });
    const soloLlegada = faltanR7.length > 0 && faltan.length === 0;
    let pidio = recuperar("ayuda-" + pac.id, null);
    if (typeof pidio === "string") pidio = { hora: pidio, quien: "paciente", duda: "" };   // formato anterior
    const llamado = recuperar("llamado-" + pac.id, null);
    const vencidos = pasosVencidos(est.fechaCirugia, est.plan, momento).filter(function (f) { return !esLlegada(f); });
    (faltan.length || pidio ? necesitan : alDia).push({ est: est, faltan: faltan, pidio: pidio, llamado: llamado, vencidos: vencidos,
      soloLlegada: soloLlegada, llegadaR7: faltanR7.filter(esLlegada)[0] || null });
  });
  return { necesitan: necesitan, alDia: alDia };
}

// Observaciones de la enfermera por paciente (ej. "Consultar con el médico", "Volver a llamar")
const OBS_RAPIDAS = ["Volver a llamar al paciente", "Volver a llamar al acompañante"];
function obsHTML(id, sufijo) {
  const lista = recuperar("obs-" + id, []);
  const idCampo = "obs-" + id + (sufijo || "");
  return '<details class="como"><summary>Observaciones' + (lista.length ? " (" + lista.length + ")" : "") + "</summary>" +
    (lista.length ? "<ul>" + lista.map(function (o) {
      const f = new Date(o.hora);
      return "<li>" + formatoHora(f) + " del " + formatoDia(f) + ": " + esc(o.texto) + "</li>"; }).join("") + "</ul>" : "") +
    '<div class="botones">' + OBS_RAPIDAS.map(function (t) {
      return '<button type="button" class="secundario" data-obs-rapida="' + esc(t) + '" data-obs-id="' + esc(id) + '">' + esc(t) + "</button>"; }).join("") + "</div>" +
    consultaMedicoHTML(id, idCampo) +
    '<form class="form-obs" data-obs="' + esc(id) + '"><label for="' + idCampo + '">Otra observación</label>' +
    '<textarea id="' + idCampo + '" rows="2"></textarea>' +
    '<p><button type="submit" class="secundario">Guardar observación</button></p></form></details>';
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
//   menos de 10 min: sin alerta · 10 a 29: atraso leve · 30 a 59: llamar para confirmar · 60 o más: más de 1 hora (prioridad alta)
function nivelAtraso(est, momento) {
  if (!llegaTarde(est, momento)) return null;
  const debe = horaLlegada(est);
  const min = Math.floor((momento - debe) / 60000);
  const avisado = recuperar("atraso-" + est.paciente.id, null);
  const efectivo = min - (avisado ? Math.min(avisado.min, 60) : 0);
  if (efectivo < 10) return null;
  const nivel = efectivo >= 60 ? "grave" : efectivo >= 30 ? "llamar" : "leve";
  return { nivel: nivel, min: min, avisado: avisado ? avisado.min : 0 };
}
function etiquetaAtraso(na) {
  if (!na) return "";
  if (na.nivel === "leve") return '<span class="etiqueta leve">Atraso leve: ' + na.min + " min</span>";
  if (na.nivel === "llamar") return '<span class="etiqueta critico">Atraso de ' + na.min + " min: llamar para confirmar</span>";
  return '<span class="etiqueta critico">Prioridad alta: más de 1 hora de atraso (' + na.min + " min)</span>";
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

function enfocarPaciente(id) {
  const t = document.getElementById("pac-" + id);
  if (t) t.focus();
}

const PESTANAS_ENF = [
  { id: "hoy", texto: "Agenda de hoy" },
  { id: "alertas", texto: "Alertas" },        // lo clínico: medicamento, Necesita ayuda (R7), pasos vencidos
  { id: "verif", texto: "Próximas intervenciones" },
  { id: "llamar", texto: "Verificación de preparación" },
  { id: "reprog", texto: "Reprogramadas" },  // intervenciones con fecha cambiada (decisión de Kathy)
  { id: "ayuda", texto: "Ayuda" }             // solo los pacientes que pidieron ayuda (decisión de Kathy)
];

function pantallaEnfermera() {
  document.getElementById("menu").hidden = true;
  const momento = ahora();
  const revision = revisarPacientes(momento);
  const necesitan = revision.necesitan;
  const todos = necesitan.concat(revision.alDia);
  const porHora = function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; };
  const solicitaron = necesitan.filter(function (n) { return n.pidio; });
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
  const reprogramadas = todos.filter(function (n) { return n.est.cambio; })
    .sort(function (x, y) { return x.est.fechaCirugia - y.est.fechaCirugia; });
  const totalAlertas = new Set(prioridadMed.concat(necesitan.filter(function (n) { return n.faltan.length; }), vencidosAparte)
    .map(function (n) { return n.est.paciente.id; })).size;
  let activa = recuperar("pestana-enf", "hoy");
  if (!PESTANAS_ENF.some(function (t) { return t.id === activa; })) activa = "hoy";

  let html = '<h1 tabindex="-1">Enfermería: agenda de intervenciones</h1>' +
    '<p class="reloj"><span class="reloj-etiqueta">Hora actual' + (recuperar("ahora-demo", null) ? " (simulada)" : "") + '</span> ' +
    '<strong id="reloj-hora">' + formatoHora(momento) + "</strong> horas · " + formatoDiaCompleto(momento) + "</p>";

  // Avisos con campana (simulan la notificación: el envío real está fuera de alcance). Se ven en cualquier pestaña.
  // G. Un solo aviso arriba que junta todo (llegadas, pedidos de ayuda, pasos pendientes y vencidos)
  const sinCriticos = deLista.length + deGuia.length;
  // Aviso compacto (decisión de Kathy: "es demasiado"): una línea por tipo y un botón a la pestaña con el detalle y los teléfonos
  const medSinResolver = prioridadMed.filter(function (n) { const r = contactoRegistro("med", n.est.paciente.id); return !r || r.estado !== "si"; });
  const medNoContesta = medSinResolver.filter(function (n) { const r = contactoRegistro("med", n.est.paciente.id); return r && r.estado === "no"; });
  const conNivel = function (niveles) { return todos.filter(function (n) { const na = nivelAtraso(n.est, momento);
    return na && niveles.indexOf(na.nivel) >= 0 && !vieneEnCamino(n.est.paciente.id); }); };
  const atrasoLeve = conNivel(["leve"]);
  const noLlegan = conNivel(["llamar"]);
  const masDeUnaHora = conNivel(["grave"]);
  const llegaron = todos.filter(function (n) { const id = n.est.paciente.id;
    return mismoDia(n.est.fechaCirugia, momento) && recuperar("llegada-" + id, null) && !recuperar("ingreso-" + id, null); });
  const atrasados = todos.filter(function (n) { const id = n.est.paciente.id;
    return mismoDia(n.est.fechaCirugia, momento) && recuperar("atraso-" + id, null) && !recuperar("llegada-" + id, null) && !recuperar("ingreso-" + id, null) && !llegaTarde(n.est, momento); });
  const otrosVencidos = vencidosAparte.filter(function (n) { return !n.vencidos.some(esMedicamento); });
  const ids = function (g) { return g.map(function (n) { return esc(n.est.paciente.id); }).join(", "); };
  const plural = function (k, uno, varios) { return k + " " + (k === 1 ? uno : varios); };
  const items = [];
  const linea = function (prioridad, texto, pestana, boton) {
    items.push((prioridad ? '<span class="etiqueta critico">Prioridad alta</span> ' : "") + texto +
      ' <button type="button" class="secundario chico" data-pestana="' + pestana + '">' + boton + "</button>");
  };
  if (medSinResolver.length) linea(true, "<strong>" + plural(medSinResolver.length, "paciente no ha", "pacientes no han") + " suspendido el medicamento</strong> (" + ids(medSinResolver) + ")" +
    (medNoContesta.length ? ". " + plural(medNoContesta.length, "no contestó", "no contestaron") : "") + ".", "alertas", "Ver y llamar");
  if (masDeUnaHora.length) linea(true, "<strong>" + plural(masDeUnaHora.length, "paciente lleva", "pacientes llevan") + " más de 1 hora de atraso</strong> (" + ids(masDeUnaHora) + "). Llame para confirmar si viene.", "hoy", "Ver y llamar");
  if (noLlegan.length) linea(true, "<strong>" + plural(noLlegan.length, "paciente lleva", "pacientes llevan") + " 30 minutos o más de atraso</strong> (" + ids(noLlegan) + "). Llame para confirmar si ya está en el centro o viene en camino.", "hoy", "Ver y llamar");
  if (atrasoLeve.length) linea(false, plural(atrasoLeve.length, "paciente con", "pacientes con") + " atraso leve, de 10 a 29 minutos (" + ids(atrasoLeve) + ").", "hoy", "Ver agenda de hoy");
  if (llegaron.length) linea(false, plural(llegaron.length, "paciente llegó", "pacientes llegaron") + " al centro (" + ids(llegaron) + "). Confirme si ingresó.", "hoy", "Ver agenda de hoy");
  if (atrasados.length) linea(false, plural(atrasados.length, "paciente avisó que llegará", "pacientes avisaron que llegarán") + " más tarde (" + ids(atrasados) + ").", "hoy", "Ver agenda de hoy");
  if (solicitaron.length) linea(false, plural(solicitaron.length, "paciente solicitó", "pacientes solicitaron") + " ayuda.", "ayuda", "Ver en Ayuda");
  if (sinCriticos) linea(false, plural(sinCriticos, "paciente no ha", "pacientes no han") + " marcado pasos muy importantes y su intervención es en menos de 24 horas.", "alertas", "Ver en Alertas");
  if (otrosVencidos.length) linea(false, plural(otrosVencidos.length, "paciente tiene", "pacientes tienen") + " otro paso muy importante vencido sin marcar.", "alertas", "Ver en Alertas");
  if (items.length) {
    html += '<div class="alerta aviso-unico" role="alert"><p><span aria-hidden="true">🔔</span> <strong>Avisos (' + items.length + ")</strong></p><ul>" +
      items.map(function (t) { return "<li>" + t + "</li>"; }).join("") + "</ul></div>";
  }

  // E. Buscar un paciente por su código (extra)
  html += '<form id="form-buscar" class="buscar" role="search"><label for="buscar-codigo">Buscar paciente por código</label>' +
    '<p class="ayuda" id="buscar-ayuda">Por ejemplo: PAC-063 o CIR-4821.</p>' +
    '<div class="buscar-fila"><input type="text" id="buscar-codigo" aria-describedby="buscar-ayuda" autocomplete="off">' +
    '<button type="submit">Buscar</button></div><p id="buscar-estado" role="status"></p></form>';

  // Pestañas (patrón de pestañas accesible: flechas izquierda/derecha para moverse)
  html += '<div class="pestanas" role="tablist" aria-label="Secciones de enfermería">' + PESTANAS_ENF.map(function (t) {
    const sel = t.id === activa;
    const pendientes = todos.filter(function (n) { return esManana(n.est.fechaCirugia, momento) && !recuperar("verificado-" + n.est.paciente.id, null); }).length;
    const extra = t.id === "alertas" && totalAlertas
      ? ' <span class="campana"><span aria-hidden="true">⚠️</span> ' + totalAlertas + '<span class="solo-lector"> pacientes con alertas</span></span>'
      : t.id === "ayuda" && solicitaron.length
      ? ' <span class="campana"><span aria-hidden="true">🔔</span> ' + solicitaron.length + '<span class="solo-lector"> pidieron ayuda</span></span>'
      : t.id === "reprog" && reprogramadas.length ? ' <span class="contador">' + reprogramadas.length + '<span class="solo-lector"> reprogramadas</span></span>'
      : t.id === "llamar" && pendientes ? ' <span class="contador">' + pendientes + '<span class="solo-lector"> por llamar</span></span>' : "";
    return '<button type="button" role="tab" id="tab-' + t.id + '" aria-controls="panel-' + t.id + '" aria-selected="' + sel + '"' +
      (sel ? "" : ' tabindex="-1"') + ' data-pestana="' + t.id + '">' + t.texto + extra + "</button>"; }).join("") + "</div>";

  // Pestaña 1: agenda de hoy (llegada a admisión)
  html += panelPestana("hoy", activa, agendaHoyHTML(todos, momento));

  // Pestaña 2: verificación de las próximas intervenciones, por día y por hora
  const dias = {};
  todos.slice().sort(porHora).forEach(function (n) {
    const f = n.est.fechaCirugia;
    const clave = f.getFullYear() + "-" + String(f.getMonth() + 1).padStart(2, "0") + "-" + String(f.getDate()).padStart(2, "0");
    (dias[clave] = dias[clave] || []).push(n);
  });
  const hoy = new Date(momento.getFullYear(), momento.getMonth(), momento.getDate());
  let verif = "<h2>Próximas intervenciones</h2>" +
    "<p>Por día y por hora.</p>";
  Object.keys(dias).sort().forEach(function (clave) {
    const grupo = dias[clave];
    const f = grupo[0].est.fechaCirugia;
    const dif = Math.round((new Date(f.getFullYear(), f.getMonth(), f.getDate()) - hoy) / 86400000);
    const cuando = dif === 0 ? " (hoy)" : dif === 1 ? " (mañana: llamar hoy)" : dif < 0 ? " (ya pasó)" : "";
    const fd = formatoDiaCompleto(f);
    verif += '<h3 class="dia">' + fd.charAt(0).toUpperCase() + fd.slice(1) + cuando + "</h3>" +
      "<p>" + grupo.length + (grupo.length === 1 ? " intervención" : " intervenciones") + "</p>" + '<ul class="pasos agenda">';
    grupo.forEach(function (n) { verif += tarjetaAgenda(n, momento); });
    verif += "</ul>";
  });
  html += panelPestana("verif", activa, verif);

  // Pestaña 3: llamadas del día antes para verificar los pasos previos
  html += panelPestana("llamar", activa, verificarPasosHTML(todos, momento));

  // Pestaña 3: quienes solicitaron ayuda y quienes necesitan ayuda (R7 / CA7). La lista oficial va separada de la demostración.
  function resumen(grupo) {
    return '<ul class="resumen-ayuda">' + grupo.slice().sort(porHora).map(function (n) {
      const p = n.est.paciente;
      return '<li><a href="#pac-' + esc(p.id) + '" data-ir="' + esc(p.id) + '"><strong>' + esc(p.id) + "</strong></a> · " +
        formatoHora(n.est.fechaCirugia) + " del " + formatoDia(n.est.fechaCirugia) +
        (n.pidio ? " · Pidió que le llamen" + (n.pidio.quien === "acompanante" ? " (a su acompañante)" : "") + (n.pidio.duda ? ". Duda: " + esc(n.pidio.duda) : "") : "") +
        (n.faltan.length ? " · No ha marcado: " + n.faltan.map(function (f) {
          return esc(f.titulo) + (f.fecha > momento ? " (aún no es la hora: " + formatoHora(f.fecha) + ")" : ""); }).join(", ") : "") +
        (n.soloLlegada && !n.faltan.length ? ' · <span class="etiqueta suave">Solo falta llegar al centro (se marca el mismo día, a las ' +
          formatoHora(n.llegadaR7.fecha) + " horas)</span>" : "") +
        (n.llamado ? " · ✔ Llamado" : "") + "</li>"; }).join("") + "</ul>";
  }
  let alertas = '<h2 class="prioridad-titulo"><span aria-hidden="true">⚠️</span> Prioridad alta: medicamento sin suspender (' + prioridadMed.length + ")</h2>" +
    '<p class="ayuda">Ya pasó la hora de suspender el medicamento y el paciente no lo ha marcado. Llame hoy: si no lo suspendió a tiempo, la intervención podría no hacerse.</p>' +
    (prioridadMed.length ? '<ul class="resumen-ayuda prioridad">' + prioridadMed.map(function (n) { return "<li>" + prioridadMedHTML(n, momento) + "</li>"; }).join("") + "</ul>"
      : "<p>Nadie tiene la suspensión del medicamento vencida sin marcar.</p>") +
    "<h2>Necesita ayuda (" + deListaPantalla.length + ")</h2>" +
    '<p class="ayuda">Intervención en menos de 24 horas y un paso muy importante sin marcar.</p>' +
    (deListaPantalla.length ? resumen(deListaPantalla) : "<p>Nadie de la lista necesita ayuda en este momento.</p>") +
    (deListaPantalla.some(function (n) { return n.soloLlegada && !n.faltan.length; }) ?
      '<p class="nota-suave">La etiqueta gris no es urgente: antes de esa hora no hay nada que hacer. Si pasa la hora y no llega, aparecen las alertas de atraso en la Agenda de hoy.</p>' : "");
  if (deGuia.length) alertas += "<h2>Pacientes que usan la guía y necesitan ayuda (" + deGuia.length + ")</h2>" + resumen(deGuia);
  alertas += "<h2>Pasos muy importantes vencidos sin marcar (" + vencidosAparte.length + ")</h2>" +
    '<p class="ayuda">Extra: la hora del paso ya pasó y el paciente no lo ha marcado, aunque su intervención sea en más de 24 horas. Así enfermería puede llamar a tiempo.</p>' +
    (vencidosAparte.length ? '<ul class="resumen-ayuda">' + vencidosAparte.map(function (n) {
      const p = n.est.paciente;
      return '<li><a href="#pac-' + esc(p.id) + '" data-ir="' + esc(p.id) + '"><strong>' + esc(p.id) + "</strong></a>" + nombrePaciente(p) + " · intervención " +
        formatoHora(n.est.fechaCirugia) + " del " + formatoDia(n.est.fechaCirugia) + " · Vencido: " +
        n.vencidos.map(function (f) { return esc(f.titulo) + " (" + esc(f.cuando.charAt(0).toLowerCase() + f.cuando.slice(1)) + ")"; }).join(", ") + "</li>"; }).join("") + "</ul>"
      : "<p>No hay pasos muy importantes vencidos fuera de la lista anterior.</p>");
  alertas += "<p>Toque el código de un paciente para ver su ficha, registrar la llamada y dejar observaciones.</p>";
  html += panelPestana("alertas", activa, alertas);

  // Pestaña Reprogramadas: antes, ahora, motivo y quién la cambió
  html += panelPestana("reprog", activa, reprogramadasHTML(reprogramadas));

  // Pestaña Ayuda: solo los pacientes (o acompañantes) que pidieron que enfermería les llame
  const ayuda = "<h2>Pacientes que solicitaron ayuda (" + solicitaron.length + ")</h2>" +
    (solicitaron.length ? resumen(solicitaron) + "<p>Toque el código de un paciente para ver su ficha, registrar la llamada y dejar observaciones.</p>"
      : "<p>Nadie ha pedido que le llamen.</p>");
  html += panelPestana("ayuda", activa, ayuda);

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
    '<label for="acenf-nombre-' + id + '">Nombre</label><input type="text" id="acenf-nombre-' + id + '" autocomplete="off" value="' + esc(a.nombre) + '">' +
    '<label for="acenf-par-' + id + '">Parentesco</label><input type="text" id="acenf-par-' + id + '" autocomplete="off" value="' + esc(a.parentesco) + '">' +
    campoTelefonoHTML("acenf-tel-" + id, "Teléfono", "", a.telefono) +
    '<p><button type="submit">Guardar acompañante</button></p><p id="acenf-estado-' + id + '" role="status"></p></form></details>';
}

function reprogramadasHTML(lista) {
  let html = '<h2 id="titulo-reprog">Intervenciones reprogramadas (' + lista.length + ")</h2>" +
    "<p>Intervenciones con fecha cambiada. Todos sus pasos ya se recalcularon y el paciente ve el aviso en su guía.</p>";
  if (!lista.length) return html + "<p>No hay intervenciones reprogramadas.</p>";
  return html + '<ul class="pasos agenda">' + lista.map(function (n) {
    const p = n.est.paciente;
    const c = n.est.cambio;
    const porEnf = esReprogramada(n.est);
    const cambiados = n.est.plan.filter(function (x) { return x.cambio; }).length;
    return '<li class="paso" id="rep-' + esc(p.id) + '" tabindex="-1">' +
      '<p class="titulo">' + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
      "<p><strong>Ahora:</strong> " + esc(textoCirugia(n.est.fechaCirugia).toLowerCase()) + "</p>" +
      "<p><del>Antes: " + esc(textoCirugia(n.est.fechaOriginal).toLowerCase()) + "</del></p>" +
      "<p><strong>Motivo:</strong> " + esc(c.motivo || "Sin motivo registrado") + "</p>" +
      (porEnf && c.desde ? "<p><strong>Suspende el medicamento desde:</strong> " + esc(textoCirugia(fechaDesdeISO(c.desde)).replace(/^El /, "el ")) + "</p>" : "") +
      (porEnf && recuperar("conf-med-" + p.id, null) ? "<p><strong>Respondió:</strong> " + esc(quienTexto(recuperar("conf-med-" + p.id))) + ", a las " +
        formatoHora(new Date(recuperar("conf-med-" + p.id).hora)) + " del " + formatoDia(new Date(recuperar("conf-med-" + p.id).hora)) + "</p>" : "") +
      "<p>" + (porEnf ? '<span class="etiqueta">Reprogramada por enfermería</span>' : '<span class="etiqueta">Cambio informado por el centro</span>') +
      " " + cambiados + (cambiados === 1 ? " paso cambió de hora." : " pasos cambiaron de hora.") + "</p>" +
      (porEnf ? confirmacionReprogHTML(p.id, c) : "") +
      "<p>Llamar si es necesario: " + contactoHTML(p) + "</p>" +
      (porEnf ? '<p><button type="button" class="secundario" data-deshacer-reprog="' + esc(p.id) + '">Deshacer reprogramación</button></p>' : "") +
      "</li>"; }).join("") + "</ul>";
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
  const manana = todos.filter(function (n) { return esManana(n.est.fechaCirugia, momento); })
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
    return '<li class="paso' + (clave.length || sinAc || n.pidio ? " cambio" : "") + '" id="ver-' + esc(p.id) + '" tabindex="-1">' +
      '<p class="titulo"><span class="hora">' + formatoHora(n.est.fechaCirugia) + "</span> · " + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
      (n.pidio ? '<p><span class="etiqueta critico">Pidió que le llamen</span></p>' : "") +
      (clave.length
        ? "<p><strong>No ha marcado:</strong></p><ul class=\"clave\">" + clave.map(function (x) {
            return '<li><span class="etiqueta critico">' + esc(x.titulo) + "</span> " + esc(x.cuando.charAt(0).toLowerCase() + x.cuando.slice(1)) + "</li>"; }).join("") + "</ul>"
        : '<p class="confirmado">✔ Marcó los pasos clave. Confírmelos en la llamada.</p>') +
      (sinAc
        ? '<p><span class="etiqueta critico">Acompañante sin confirmar</span> Pregunte quién le acompaña y tome sus datos.</p>' + formAcompananteEnfHTML(p)
        : "<p>Acompañante: " + nombreAcompanante(p) + "</p>") +
      (n.pidio && n.pidio.duda ? "<p><strong>Duda:</strong> " + esc(n.pidio.duda) + "</p>" : "") +
      '<details class="como"><summary>Ver los ' + n.est.plan.length + " pasos (" + n.est.plan.filter(function (x) { return !x.hecho; }).length + " sin marcar)</summary><ul>" +
        n.est.plan.map(function (x) {
        return "<li>" + esc(x.titulo) + " (" + esc(x.cuando.charAt(0).toLowerCase() + x.cuando.slice(1)) + ") · " +
          (x.hecho ? "marcó que lo hizo: confirmar" : "<strong>sin marcar: recordar</strong>") + (x.critico ? " · muy importante" : "") + "</li>"; }).join("") + "</ul></details>" +
      (contactoRegistro("diaantes", p.id) && contactoRegistro("diaantes", p.id).estado === "no"
        ? '<p class="sin-contacto"><strong>✖ No pude contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(contactoRegistro("diaantes", p.id).hora)) + " horas). Vuelva a intentar.</p>" : "") +
      '<div class="botones"><button type="button" data-verificado="' + esc(p.id) + '">Llamada hecha y pasos verificados</button>' +
      '<button type="button" class="secundario" data-contacto="diaantes" data-id="' + esc(p.id) + '" data-estado="no">No pude contactar</button></div>' +
      obsHTML(p.id, "-ver") + "</li>"; }).join("") + "</ul>"
    : "<p>No quedan llamadas pendientes para mañana.</p>";
  html += "<h3>Llamadas hechas (" + hechas.length + ")</h3>";
  html += hechas.length ? '<ul class="lista-hoy">' + hechas.map(function (n) {
    const p = n.est.paciente;
    const f = new Date(recuperar("verificado-" + p.id));
    return '<li><p class="confirmado">✔ <strong>' + formatoHora(n.est.fechaCirugia) + "</strong> · " + esc(p.id) + nombrePaciente(p) + " · llamada hecha a las " + formatoHora(f) + " del " + formatoDia(f) + "</p>" +
      '<p><button type="button" class="secundario" data-verificado="' + esc(p.id) + '" data-deshacer="1">Deshacer</button></p></li>'; }).join("") + "</ul>"
    : "<p>Todavía no hay llamadas hechas.</p>";
  return html;
}

function panelPestana(id, activa, contenido) {
  return '<div class="panel-pestana" role="tabpanel" id="panel-' + id + '" aria-labelledby="tab-' + id + '" tabindex="0"' +
    (id === activa ? "" : " hidden") + ">" + contenido + "</div>";
}

// Teléfonos del paciente y del acompañante en el mismo lugar del aviso (decisión de Kathy: no buscar en otra pestaña).
// Los datos oficiales no traen teléfonos: solo aparecen si el paciente o su acompañante los escribieron en la guía.
function contactoHTML(p) {
  const tel = recuperar("telefono-" + p.id, "");
  const a = acompanante(p);
  const enlace = function (t) { return '<a href="tel:' + esc(t.replace(/\s+/g, "")) + '">' + esc(t) + "</a>"; };
  return '<span class="contacto"><span class="contacto-linea"><strong>Paciente:</strong> ' + (tel ? enlace(tel) : "sin teléfono registrado") + "</span>" +
    '<span class="contacto-linea"><strong>Acompañante' + (a.nombre ? " (" + esc(a.nombre) + (a.parentesco ? ", " + esc(a.parentesco) : "") + ")" : "") + ":</strong> " +
    (a.telefono ? enlace(a.telefono) : "sin teléfono registrado") + "</span></span>";
}

// Registro de la llamada: contestó o no se pudo contactar al paciente ni al acompañante (decisión de Kathy).
// clave: contacto-<motivo>-<id> = { estado: "si" | "no", hora }
function contactoRegistro(motivo, id) { return recuperar("contacto-" + motivo + "-" + id, null); }
function botonesContactoHTML(motivo, id, textoSi) {
  const r = contactoRegistro(motivo, id);
  const ident = "contacto-" + motivo + "-" + esc(id);
  if (r && r.estado === "si") {
    return '<p class="confirmado" id="' + ident + '" tabindex="-1"><strong>✔ ' + (textoSi || "Contestó") + "</strong> a las " + formatoHora(new Date(r.hora)) + " horas.</p>" +
      '<p><button type="button" class="secundario" data-contacto="' + motivo + '" data-id="' + esc(id) + '" data-estado="deshacer">Deshacer</button></p>';
  }
  return (r && r.estado === "no"
      ? '<p class="sin-contacto" id="' + ident + '" tabindex="-1"><strong>✖ No pude contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(r.hora)) + " horas). Vuelva a intentar.</p>"
      : "") +
    // Decisión 98 (Kathy): sin botón "No pude contactar" en el medicamento ni en la llegada; si no contesta, la alerta sigue a la vista
    '<div class="botones"><button type="button" data-contacto="' + motivo + '" data-id="' + esc(id) + '" data-estado="si">' + (textoSi || "Contestó") + "</button></div>";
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
  datos.pacientes.forEach(function (pac) { if (pac.id !== idPaciente) ocupados[aFechaLocal(estadoPaciente(pac).fechaCirugia)] = true; });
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
function textoPropuesta(pr) {
  return "<strong>Cupo propuesto: " + esc(textoCirugia(pr.cupo).replace(/^El /, "")) + ".</strong> Es el primer cupo libre desde el " +
    formatoDiaCompleto(pr.minima) + " a las " + formatoHora(pr.minima) + " horas, cuando se cumple el tiempo de suspensión.";
}
// Pasos de medicamento (en los datos: "Suspender el medicamento indicado")
function esMedicamento(f) { return /medicamento/i.test(f.titulo); }
function prioridadMedHTML(n, momento) {
  const p = n.est.paciente;
  return n.vencidos.filter(esMedicamento).map(function (f) {
    const dias = Math.floor((momento - f.fecha) / 86400000);
    return '<span class="etiqueta critico">Prioridad alta</span> <strong>' + esc(p.id) + nombrePaciente(p) + ' no ha marcado "' + esc(f.titulo) + '".</strong> ' +
      "Debía hacerlo " + esc(f.cuando.charAt(0).toLowerCase() + f.cuando.slice(1)) +
      (dias >= 1 ? " (hace " + dias + (dias === 1 ? " día" : " días") + ")" : " (hoy)") + ". Su intervención es " + esc(textoCirugia(n.est.fechaCirugia).toLowerCase()) + ". ";
  }).join("") + "Llame al paciente o a su acompañante: " + contactoHTML(p) +
    medFlujoHTML(n, momento) +
    // Kathy: los botones de la llamada van al final de la tarjeta, después de registrar lo que respondió
    botonesContactoHTML("med", p.id, "Contestó: lo hablamos");
}
// Decisión 92 (Kathy): un solo recorrido para el medicamento vencido sin marcar.
// 1. Quién respondió (paciente o acompañante) 2. ¿Lo suspendió? 3. Desde cuándo.
// Si cumple el tiempo de suspensión se mantiene la fecha; si no, recién ahí se reprograma (cupo automático u otro día y hora).
function quienTexto(conf) {
  if (!conf) return "";
  return conf.quien === "acompanante" ? (conf.nombre ? conf.nombre + (conf.parentesco ? " (" + conf.parentesco + ")" : "") + ", acompañante" : "el acompañante") : "el paciente";
}
function textoHorasSusp(horas) {
  return horas + " horas (" + (horas % 24 === 0 ? horas / 24 + " días" : (horas / 24).toFixed(1).replace(".", ",") + " días") + ")";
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
  return '<details class="como med-flujo"><summary>Registrar lo que respondió</summary>' +
    '<form class="form-med" data-med="' + id + '" novalidate>' +
    '<p class="ayuda" id="med-ayuda-' + id + '">Debía suspenderlo ' + esc(med.cuando.charAt(0).toLowerCase() + med.cuando.slice(1)) +
      ". Este procedimiento pide suspenderlo " + textoHorasSusp(Math.abs(pasoDatos.desfase_horas)) + " antes de la intervención.</p>" +
    "<fieldset><legend>1. ¿Quién respondió?</legend>" + radio("med-quien", "paciente", "El paciente") +
      radio("med-quien", "acompanante", a.nombre ? esc(a.nombre) + (a.parentesco ? " (" + esc(a.parentesco) + ")" : "") + ", acompañante" : "El acompañante") + "</fieldset>" +
    "<fieldset><legend>2. ¿Suspendió el medicamento?</legend>" + radio("med-susp", "si", "Sí, ya lo suspendió") + radio("med-susp", "no", "Todavía no lo suspende") + "</fieldset>" +
    '<div id="med-desde-box-' + id + '" hidden><label for="med-desde-' + id + '" id="med-desde-label-' + id + '">3. ¿Desde qué día y hora lo suspendió?</label>' +
      '<input type="datetime-local" id="med-desde-' + id + '" data-med-flujo="' + id + '" aria-describedby="med-ayuda-' + id + '" value="' + aFechaLocal(med.fecha) + '"></div>' +
    '<div id="med-resultado-' + id + '" class="med-resultado" aria-live="polite"></div>' +
    '<div id="med-reprog-box-' + id + '" hidden>' +
      '<fieldset><legend>4. Nueva fecha de la intervención</legend>' + radio("med-fecha", "auto", "Usar el cupo propuesto") + radio("med-fecha", "otra", "Proponer otro día y hora") + "</fieldset>" +
      '<div id="med-otra-box-' + id + '" hidden><label for="med-otra-' + id + '">Otro día y hora</label>' +
        '<p class="ayuda" id="med-otra-ayuda-' + id + '"></p>' +
        '<input type="datetime-local" id="med-otra-' + id + '" aria-describedby="med-otra-ayuda-' + id + '"></div>' +
      '<p class="nota-suave">Cupos simulados: los datos del desafío no traen la agenda de pabellón. Se usan los horarios de los datos, de lunes a viernes, sin topar con otro paciente.</p>' +
    "</div>" +
    '<p><button type="submit" id="med-boton-' + id + '">Guardar</button></p>' +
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
function actualizarMed(id) {
  const r = evaluarMed(id);
  const caja = document.getElementById("med-desde-box-" + id);
  const res = document.getElementById("med-resultado-" + id);
  const rep = document.getElementById("med-reprog-box-" + id);
  const boton = document.getElementById("med-boton-" + id);
  const campo = document.getElementById("med-desde-" + id);
  caja.hidden = !r.susp;
  if (r.susp) {
    document.getElementById("med-desde-label-" + id).textContent = r.susp === "si" ? "3. ¿Desde qué día y hora lo suspendió?" : "3. ¿Desde qué día y hora lo va a suspender?";
    if (r.susp === "no" && campo.dataset.tipo !== "no") { campo.value = aFechaLocal(ahora()); campo.dataset.tipo = "no"; return actualizarMed(id); }
    if (r.susp === "si" && campo.dataset.tipo === "no") { campo.value = aFechaLocal(r.med.fecha); campo.dataset.tipo = "si"; return actualizarMed(id); }
  }
  rep.hidden = true; boton.textContent = "Guardar"; res.innerHTML = "";
  if (!r.desde) return;
  if (r.cumple) {
    res.innerHTML = '<p class="confirmado"><strong>✔ Cumple el tiempo de suspensión.</strong> Lo suspendió desde el ' + formatoDiaCompleto(r.desde) + " a las " + formatoHora(r.desde) +
      " horas. Se mantiene la fecha de la intervención: " + esc(textoCirugia(r.est.fechaCirugia).toLowerCase()) + ".</p>";
    boton.textContent = "Marcar como suspendido y mantener la fecha";
    return;
  }
  const min = Math.round((r.desde - r.med.fecha) / 60000);
  const h = Math.floor(min / 60), m = min % 60;
  const atraso = (h ? h + (h === 1 ? " hora" : " horas") : "") + (h && m ? " y " : "") + (m || !h ? m + (m === 1 ? " minuto" : " minutos") : "");
  res.innerHTML = '<p class="alerta-suave"><strong>✖ No cumple el tiempo de suspensión.</strong> ' +
    (r.susp === "si" ? "Lo suspendió " + atraso + " después de lo indicado. " : "Todavía no lo suspende. ") +
    "Para cumplirlo, la intervención debe ser desde el " + formatoDiaCompleto(r.pr.minima) + " a las " + formatoHora(r.pr.minima) + " horas.</p>" +
    "<p>" + textoPropuesta(r.pr) + "</p>";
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
const MOTIVOS_NO_PRESENTO = ["No contestó / no se pudo contactar", "Se enfermó", "No suspendió el medicamento", "Decidió no operarse", "Problema de traslado", "Otro motivo"];
function noSePresentoHTML(idPaciente) {
  const id = esc(idPaciente);
  return '<details class="como no-presento"><summary>No se presentó</summary>' +
    '<form class="form-nopres" data-nopres="' + id + '" novalidate><fieldset><legend>¿Por qué no se presentó?</legend>' +
    MOTIVOS_NO_PRESENTO.map(function (m, i) {
      return '<label class="opcion"><input type="radio" name="nopres-' + id + '" value="' + esc(m) + '"> <span>' + esc(m) + "</span></label>"; }).join("") +
    "</fieldset>" +
    '<label for="nopres-det-' + id + '">Detalle</label><p class="ayuda" id="nopres-det-ayuda-' + id + '">Opcional. Si eligió "Otro motivo", escríbalo aquí.</p>' +
    '<input type="text" id="nopres-det-' + id + '" aria-describedby="nopres-det-ayuda-' + id + '" autocomplete="off">' +
    '<p><button type="submit" class="secundario">Registrar que no se presentó</button></p><p id="nopres-estado-' + id + '" role="status"></p></form></details>';
}

// Agenda de intervenciones de hoy: quién ya llegó a admisión y quién no ha llegado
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
  html += "<h3>No se presentaron (" + noIngresaron.length + ")</h3>";
  html += noIngresaron.length ? '<ul class="lista-hoy">' + noIngresaron.map(function (n) {
    const f = new Date(ing(n).hora);
    return "<li>" + linea(n) + '<p><span class="etiqueta critico">No se presentó</span> registrado a las ' + formatoHora(f) + " horas</p>" +
      (ing(n).motivo ? "<p><strong>Motivo:</strong> " + esc(ing(n).motivo) + (ing(n).detalle ? ". " + esc(ing(n).detalle) : "") + "</p>" : "") +
      '<p><button type="button" class="secundario" data-ingreso="deshacer" data-id="' + esc(n.est.paciente.id) + '">Deshacer</button></p></li>'; }).join("") + "</ul>"
    : "<p>Nadie marcado como que no se presentó.</p>";
  return html + "</div></div></section>";
}

// Una intervención en la agenda de enfermería: hora, estado y lo que hay que hacer
function tarjetaAgenda(n, momento) {
  const p = n.est.paciente;
  const manana = esManana(n.est.fechaCirugia, momento);
  const verificado = recuperar("verificado-" + p.id, null);
  const etiquetas = [];
  if (n.faltan.length) etiquetas.push('<span class="etiqueta critico">Necesita ayuda</span>');
  if (n.pidio) etiquetas.push('<span class="etiqueta critico">Pidió que le llamen</span>');
  if (n.vencidos && n.vencidos.some(esMedicamento)) etiquetas.push('<span class="etiqueta critico">Prioridad alta: medicamento sin suspender</span>');
  else if (!n.faltan.length && n.vencidos && n.vencidos.length) etiquetas.push('<span class="etiqueta critico">Paso importante vencido</span>');
  if (manana && !verificado) etiquetas.push('<span class="etiqueta">Llamar hoy (día antes)</span>');
  if (verificado) etiquetas.push('<span class="etiqueta">✔ Llamada del día antes hecha</span>');
  const na = nivelAtraso(n.est, momento);
  if (na) etiquetas.push(etiquetaAtraso(na));
  const ingreso = mismoDia(n.est.fechaCirugia, momento) ? recuperar("ingreso-" + p.id, null) : null;
  if (ingreso) etiquetas.push(ingreso.estado === "si" ? '<span class="etiqueta">✔ Ingresó</span>' : '<span class="etiqueta critico">No se presentó' + (ingreso.motivo ? ": " + esc(ingreso.motivo.toLowerCase()) : "") + "</span>");
  else if (mismoDia(n.est.fechaCirugia, momento) && recuperar("llegada-" + p.id, null)) etiquetas.push('<span class="etiqueta">Avisó que llegó</span>');
  else if (mismoDia(n.est.fechaCirugia, momento) && recuperar("atraso-" + p.id, null)) etiquetas.push('<span class="etiqueta">Avisó atraso: ' + textoAtraso(recuperar("atraso-" + p.id).min) + "</span>");
  if (esReprogramada(n.est)) { etiquetas.push('<span class="etiqueta">Reprogramada</span>'); etiquetas.push(etiquetaConfirmacion(n.est.cambio)); }
  const confMed = recuperar("conf-med-" + p.id, null);
  if (confMed && confMed.cumple !== false) etiquetas.push('<span class="etiqueta">✔ Medicamento confirmado por ' + esc(quienTexto(confMed)) + ", a las " + formatoHora(new Date(confMed.hora)) + "</span>");
  if (!etiquetas.length) etiquetas.push('<span class="etiqueta">Sin alertas</span>');

  let html = '<li class="paso' + (n.faltan.length || n.pidio ? " cambio" : "") + '" id="pac-' + esc(p.id) + '" tabindex="-1">' +
    '<p class="titulo"><span class="hora">' + formatoHora(n.est.fechaCirugia) + "</span> · " + esc(p.id) + nombrePaciente(p) + " · " + esc(n.est.procedimiento.nombre) + "</p>" +
    "<p>" + etiquetas.join(" ") + "</p>" +
    (esReprogramada(n.est) ? '<p class="confirmado"><strong>Reprogramada por enfermería</strong> (no se cumplió la suspensión del medicamento). Antes: ' +
      esc(textoCirugia(n.est.fechaOriginal).toLowerCase()) + '.</p><p><button type="button" class="secundario" data-deshacer-reprog="' + esc(p.id) + '">Deshacer reprogramación</button></p>' : "") +
    (p.acompanante ? "<p>Acompañante: " + nombreAcompanante(p) + "</p>" : "");

  if (n.pidio) {
    html += "<p><strong>Pidió que le llamen</strong> a las " + formatoHora(new Date(n.pidio.hora)) + " del " + formatoDia(new Date(n.pidio.hora)) + ".</p>" +
      "<p><strong>Llamar a:</strong> " + (n.pidio.quien === "acompanante" ? "su acompañante" : "el paciente") + "</p>" +
      (n.pidio.duda ? "<p><strong>Duda:</strong> " + esc(n.pidio.duda) + "</p>" : "");
  }
  if (n.faltan.length) {
    html += "<p><strong>No ha marcado:</strong></p><ul>" + n.faltan.map(function (f) {
      return "<li>" + esc(f.titulo) + " (" + esc(f.cuando.charAt(0).toLowerCase() + f.cuando.slice(1)) + ")" +
        (f.fecha > momento ? " · <em>todavía no es la hora: recordar</em>" : "") + "</li>"; }).join("") + "</ul>" +
      "<p>Faltan " + Math.max(0, Math.floor((n.est.fechaCirugia - momento) / 3600000)) + " horas para la intervención.</p>";
  }
  if ((n.faltan.length || n.pidio) && !manana && !verificado) {   // el día antes, una sola llamada cubre todo (botón de abajo)
    // Los datos no traen teléfonos: la enfermera llama desde la ficha y registra aquí que ya llamó
    html += n.llamado
      ? '<p class="confirmado"><strong>✔ Llamado</strong> a las ' + formatoHora(new Date(n.llamado)) + " del " + formatoDia(new Date(n.llamado)) + "</p>" +
        '<p><button type="button" class="secundario" data-llamado="' + esc(p.id) + '" data-deshacer="1">Deshacer</button></p>'
      : (contactoRegistro("general", p.id) && contactoRegistro("general", p.id).estado === "no"
          ? '<p class="sin-contacto"><strong>✖ No pude contactar</strong> al paciente ni al acompañante (' + formatoHora(new Date(contactoRegistro("general", p.id).hora)) + " horas). Vuelva a intentar.</p>" : "") +
        '<div class="botones"><button type="button" data-llamado="' + esc(p.id) + '">Registrar que ya llamé</button>' +
        '<button type="button" class="secundario" data-contacto="general" data-id="' + esc(p.id) + '" data-estado="no">No pude contactar</button></div>';
  }
  if (manana && !verificado) {
    html += '<p><button type="button" class="secundario" data-pestana="llamar">Verificar su preparación (llamada del día antes)</button></p>';
  }
  return html + obsHTML(p.id) + "</li>";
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
    (cambio && !est.cambio ? '<p><button type="button" id="simular-cambio">Simular cambio de fecha de la intervención</button></p>' : "") +
    (est.cambio ? '<p><button type="button" class="secundario" id="deshacer-cambio">Volver a la fecha original</button></p>' : "") +
    '<p><button type="button" class="secundario" id="salir">Salir y escribir otro código</button></p>' +
    panelHora(true) +
    // El paciente no ve la entrada de enfermería. En la demostración se llega desde aquí o desde enfermeria.html
    '<p><a href="#enfermera" id="enlace-enfermeria">Ver la pantalla de enfermería</a></p>' + "</details>";
}

/* ---------- 6. Navegar entre pantallas ---------- */
const TITULOS = { inicio: "Mi siguiente paso", plan: "Todo mi plan", simple: "Vista para acompañante", ayuda: "Pedir ayuda", enfermera: "Enfermería" };

function mostrar() {
  if (!datos.pacientes) return;          // los datos todavía se están cargando
  const ruta = (location.hash || "#inicio").slice(1);
  const paciente = pacientePorId(recuperar("paciente", null));

  document.body.classList.toggle("vista-enfermera", ruta === "enfermera");
  document.documentElement.classList.toggle("vista-enfermera", ruta === "enfermera");   // enfermería: diseño para computador
  if (ruta === "enfermera") {
    main.innerHTML = pantallaEnfermera();
  } else if (!paciente) {
    main.innerHTML = pantallaCodigo();
  } else {
    document.getElementById("menu").hidden = false;
    const est = estadoPaciente(paciente);
    if (ruta === "plan") main.innerHTML = pantallaPlan(est);
    else if (ruta === "simple") main.innerHTML = pantallaSimple(est);
    else if (ruta === "ayuda") main.innerHTML = pantallaAyuda(est);
    else main.innerHTML = pantallaInicio(est);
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
      guardar("paciente", encontrado.id);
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
  if (e.target.id === "form-acompanante") {
    const id = recuperar("paciente");
    const campoNombre = document.getElementById("pac-nombre");
    const estadoForm = document.getElementById("ac-estado");
    // La primera vez se piden todos los datos (si no, está "Lo completo después")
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
    if (campoNombre) guardar("nombre-" + id, campoNombre.value.trim());
    const campoTel = document.getElementById("pac-telefono");
    const campoAc = document.getElementById("ac-telefono");
    const telPac = campoTel ? leerTelefono(campoTel) : "";
    const telAc = leerTelefono(campoAc);
    [campoTel, campoAc].forEach(function (c) { if (c) c.removeAttribute("aria-invalid"); });
    const malo = telPac === null ? campoTel : (telAc === null ? campoAc : null);
    if (malo) {
      malo.setAttribute("aria-invalid", "true");
      document.getElementById("ac-estado").textContent = mensajeTelefono(malo) + " Revíselo, por favor.";
      malo.focus(); return;
    }
    if (campoTel) guardar("telefono-" + id, telPac);
    guardar("acompanante-" + id, {
      nombre: document.getElementById("ac-nombre").value.trim(),
      parentesco: document.getElementById("ac-parentesco").value.trim(),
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
    guardar("ayuda-" + recuperar("paciente"), {
      hora: ahora().toISOString(),
      quien: e.target.querySelector('input[name="quien"]:checked').value,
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
    const campo = document.getElementById("buscar-codigo");
    const pac = buscarParaEnfermeria(campo.value);
    if (pac && document.getElementById("pac-" + pac.id)) {
      guardar("pestana-enf", "verif");
      mostrar();
      enfocarPaciente(pac.id);
      decir("Paciente " + pac.id + " encontrado.");
    } else {
      document.getElementById("buscar-estado").textContent = pac ? "Ese paciente no tiene intervenciones en la agenda." : "No encontramos ese código. Revíselo e intente de nuevo.";
      campo.focus();
    }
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
    const a = acompanante(r.est.paciente);
    const conf = { quien: r.quien, nombre: r.quien === "acompanante" ? a.nombre : "", parentesco: r.quien === "acompanante" ? a.parentesco : "",
      suspendio: r.susp, desde: r.desdeTexto, cumple: !!r.cumple, hora: ahora().toISOString() };
    const conQuien = r.quien === "acompanante" ? "con su acompañante" + (a.nombre ? " " + a.nombre : "") : "con usted";
    if (r.cumple) {
      marcarPaso(id, r.med.id, true);
      registrarPorEnfermeria(id, r.med.id, "lo confirmó por teléfono " + conQuien + ", desde el " + formatoDiaCompleto(r.desde) + " a las " + formatoHora(r.desde) + " horas. Se mantiene la fecha de su intervención.");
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
    // Se guarda igual que un cambio de fecha (R3): la app recalcula todos los pasos y el paciente ve qué cambió
    guardar("cambio-" + id, { paciente_id: id, nuevo_inicio: aFechaLocal(nueva), motivo: "No se cumplió la suspensión del medicamento",
      por: "enfermeria", desde: r.desdeTexto, eleccion: r.fecha, confirmacion: "pendiente", hora: ahora().toISOString() });
    guardar("conf-med-" + id, conf);
    guardar("contacto-med-" + id, { estado: "si", hora: ahora().toISOString() });
    // Si ya lo suspendió (aunque tarde), ese paso queda hecho
    if (r.susp === "si") { marcarPaso(id, r.med.id, true);
      registrarPorEnfermeria(id, r.med.id, "registró que usted lo suspendió desde el " + formatoDiaCompleto(r.desde) + " a las " + formatoHora(r.desde) + " horas (" + conQuien + ")."); }
    guardar("pestana-enf", "reprog");
    mostrar();
    const t = document.getElementById("rep-" + id); if (t) t.focus();
    decir("Nueva fecha propuesta: " + formatoDiaCompleto(nueva) + " a las " + formatoHora(nueva) + " horas. Falta que el paciente la confirme.");
  }
  if (e.target.classList && e.target.classList.contains("form-nopres")) {
    const id = e.target.getAttribute("data-nopres");
    const elegido = e.target.querySelector('input[type="radio"]:checked');
    const det = document.getElementById("nopres-det-" + id);
    const estado = document.getElementById("nopres-estado-" + id);
    det.removeAttribute("aria-invalid");
    if (!elegido) { estado.textContent = "Marque el motivo."; e.target.querySelector('input[type="radio"]').focus(); return; }
    if (elegido.value === "Otro motivo" && !det.value.trim()) { estado.textContent = "Escriba cuál es el otro motivo."; det.setAttribute("aria-invalid", "true"); det.focus(); return; }
    guardar("ingreso-" + id, { estado: "no", motivo: elegido.value === "Otro motivo" ? det.value.trim() : elegido.value,
      detalle: elegido.value === "Otro motivo" ? "" : det.value.trim(), hora: ahora().toISOString() });
    mostrar();
    const t = document.getElementById("titulo-hoy"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir("Registrado: " + id + " no se presentó.");
    return;
  }
  if (e.target.classList && e.target.classList.contains("form-ac-enf")) {
    const id = e.target.getAttribute("data-ac-enf");
    const tel = leerTelefono(document.getElementById("acenf-tel-" + id));
    if (!tel) {
      document.getElementById("acenf-estado-" + id).textContent = tel === null ? mensajeTelefono(document.getElementById("acenf-tel-" + id)) : "Escriba el teléfono del acompañante.";
      const c = document.getElementById("acenf-tel-" + id); c.setAttribute("aria-invalid", "true"); c.focus(); return;
    }
    guardar("acompanante-" + id, { nombre: document.getElementById("acenf-nombre-" + id).value.trim(),
      parentesco: document.getElementById("acenf-par-" + id).value.trim(), telefono: tel });
    mostrar();
    const t = document.getElementById("ver-" + id); if (t) t.focus();
    decir("Datos del acompañante guardados.");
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
  marcarPaso(recuperar("paciente"), idPaso, e.target.checked);
  const marcado = e.target.checked;
  mostrar();
  const casilla = main.querySelector('[data-paso="' + idPaso + '"]');
  if (casilla) casilla.focus();         // el foco queda donde estaba (CA5)
  if (marcado) mostrarAplauso(); else decir("Paso desmarcado.");
});

main.addEventListener("click", function (e) {
  const ir = e.target.closest("a[data-ir]");
  if (ir) { e.preventDefault(); guardar("pestana-enf", "verif"); mostrar(); enfocarPaciente(ir.dataset.ir); return; }   // salta a la tarjeta sin cambiar de pantalla
  const b = e.target.closest("button");
  if (!b) return;
  const codigo = recuperar("paciente", null);   // id del paciente que está usando la guía

  if (b.dataset.verificado) {
    // Una sola llamada: verificar los pasos también deja registrado que se llamó
    if (b.dataset.deshacer) { almacen.removeItem("verificado-" + b.dataset.verificado); almacen.removeItem("llamado-" + b.dataset.verificado); }
    else { guardar("verificado-" + b.dataset.verificado, ahora().toISOString()); guardar("llamado-" + b.dataset.verificado, ahora().toISOString()); }
    mostrar();
    const t = document.getElementById("titulo-llamar"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
    decir(b.dataset.deshacer ? "Registro deshecho." : "Llamada del día antes registrada.");
  }
  if (b.dataset.pestana) {
    guardar("pestana-enf", b.dataset.pestana);
    mostrar();
    document.getElementById("tab-" + b.dataset.pestana).focus();
    return;
  }
  if (b.dataset.ingreso) {
    const id = b.dataset.id;
    if (b.dataset.ingreso === "deshacer") almacen.removeItem("ingreso-" + id);
    else guardar("ingreso-" + id, { estado: b.dataset.ingreso, hora: ahora().toISOString() });
    mostrar();
    const t = document.getElementById("titulo-hoy"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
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
    const t = document.getElementById("titulo-hoy"); if (t) { t.setAttribute("tabindex", "-1"); t.focus(); }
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
  if (b.dataset.deshacerReprog) {
    almacen.removeItem("cambio-" + b.dataset.deshacerReprog);
    mostrar();
    if (recuperar("pestana-enf", "") === "reprog") { const t = document.getElementById("titulo-reprog"); t.setAttribute("tabindex", "-1"); t.focus(); }
    else enfocarPaciente(b.dataset.deshacerReprog);
    decir("Reprogramación deshecha.");
  }
  if (b.dataset.contacto) {
    const clave = "contacto-" + b.dataset.contacto + "-" + b.dataset.id;
    if (b.dataset.estado === "deshacer") almacen.removeItem(clave);
    else guardar(clave, { estado: b.dataset.estado, hora: ahora().toISOString() });
    mostrar();
    const t = document.getElementById(clave) || (b.dataset.contacto === "general" ? document.getElementById("pac-" + b.dataset.id) : null) ||
      (b.dataset.contacto === "diaantes" ? document.getElementById("ver-" + b.dataset.id) : null) || main.querySelector("h1");
    if (t) t.focus();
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
    mostrar();
    enfocarPaciente(b.dataset.llamado);
    decir(b.dataset.deshacer ? "Registro deshecho." : "Llamada registrada.");
  }
  if (b.dataset.hecho) {
    marcarPaso(codigo, b.dataset.hecho, true);
    mostrar();
    const siguiente = main.querySelector("#titulo-sig") || main.querySelector("h1");
    siguiente.setAttribute("tabindex", "-1");
    siguiente.focus();
    mostrarAplauso();
  }
  if (b.id === "simular-cambio") {
    const cambio = datos.cambios.find(function (c) { return c.paciente_id === codigo; });
    guardar("cambio-" + codigo, cambio);
    mostrarYEnfocar();
    decir("La fecha de la intervención cambió. Revise las instrucciones que cambiaron.");
  }
  if (b.id === "deshacer-cambio") { almacen.removeItem("cambio-" + codigo); mostrarYEnfocar(); }
  if (b.id === "salir") { almacen.removeItem("paciente"); location.hash = "#inicio"; mostrarYEnfocar(); }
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
  if (b.id === "ac-despues") {
    guardar("ac-despues-" + codigo, true);
    mostrar();
    const t = document.getElementById("titulo-sig") || main.querySelector("h1");
    t.setAttribute("tabindex", "-1"); t.focus();
  }
  if (b.id === "imprimir") window.print();
  if (b.id === "compartir") {
    const enlace = b.dataset.enlace;
    const estado = document.getElementById("compartir-estado");
    if (navigator.share) {
      navigator.share({ title: "Plan para la intervención", url: enlace }).catch(function () {});
    } else if (navigator.clipboard) {
      navigator.clipboard.writeText(enlace).then(function () {
        estado.textContent = "Enlace copiado. Péguelo en un mensaje para su acompañante.";
      });
    } else {
      estado.textContent = "Copie este enlace: " + enlace;
    }
  }
});

/* ---------- 8. Arranque ---------- */
window.addEventListener("hashchange", mostrarYEnfocar);

(async function iniciar() {
  try {
    await cargarDatos();
  } catch (err) {
    main.innerHTML = '<h1 tabindex="-1">No se pudo abrir la guía</h1><p>Abra la guía con un servidor local (por ejemplo Live Server). Detalle: ' + esc(err.message) + "</p>";
    return;
  }
  // Si llegó por el enlace compartido (?codigo=CIR-4821), se abre ese plan
  const codigoEnlace = new URLSearchParams(location.search).get("codigo");
  if (codigoEnlace && buscarPaciente(codigoEnlace)) guardar("paciente", buscarPaciente(codigoEnlace).id);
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
  return ["Su siguiente paso."].concat(partes, texto ? texto.textContent : "", aviso ? aviso.textContent : "").map(function (t) { return t.trim().replace(/[.:]+$/, ""); }).filter(Boolean).join(". ") + ".";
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
