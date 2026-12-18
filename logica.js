/* logica.js
   Cálculos puros de la guía (sin pantalla). Se usan en la app y en las pruebas.
   R1: cada paso se define en horas ANTES de la cirugía y aquí se calcula la fecha y hora exacta. */

const MESES = ["enero", "febrero", "marzo", "abril", "mayo", "junio", "julio",
  "agosto", "septiembre", "octubre", "noviembre", "diciembre"];

// "2027-01-12T08:30" (formato de los archivos del desafío) -> Date en hora local
function fechaDesdeISO(texto) {
  const [fecha, hora] = texto.split("T");
  return crearFecha(fecha, hora || "00:00");
}

// "2027-01-12" + "08:30" -> Date en hora local
function crearFecha(fechaTexto, horaTexto) {
  const [a, m, d] = fechaTexto.split("-").map(Number);
  const [h, min] = horaTexto.split(":").map(Number);
  return new Date(a, m - 1, d, h, min);
}

// R1: desfase_horas es negativo cuando el paso va ANTES de la cirugía (ver LEEME.txt)
function calcularHoraPaso(fechaCirugia, desfaseHoras) {
  return new Date(fechaCirugia.getTime() + desfaseHoras * 60 * 60 * 1000);
}

function dosDigitos(n) { return String(n).padStart(2, "0"); }

// Date -> "00:30"
// Date -> "2027-01-12T00:30" (para comparar con ejemplos_aceptacion.json)
function formatoISO(f) {
  return f.getFullYear() + "-" + dosDigitos(f.getMonth() + 1) + "-" + dosDigitos(f.getDate()) + "T" + formatoHora(f);
}

function formatoHora(fecha) {
  return dosDigitos(fecha.getHours()) + ":" + dosDigitos(fecha.getMinutes());
}

// Date -> "12 de enero"
function formatoDia(fecha) {
  return fecha.getDate() + " de " + MESES[fecha.getMonth()];
}

// Date -> "lunes 12 de enero de 2027" (con día de la semana y año, para la intervención y los títulos de cada día)
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];
function formatoDiaCompleto(fecha) {
  return DIAS[fecha.getDay()] + " " + formatoDia(fecha) + " de " + fecha.getFullYear();
}

// Texto claro según el tipo de paso (R4). CA1: "Desde las 00:30 del 12 de enero de 2027" (con año, pedido de Kathy)
function textoCuando(paso, fecha) {
  const cuando = formatoHora(fecha) + " del " + formatoDia(fecha) + " de " + fecha.getFullYear();
  return paso.tipo === "no hacer" ? "Desde las " + cuando : "A las " + cuando;
}

// Arma el plan completo de un paciente, ordenado por hora
function armarPlan(procedimiento, fechaCirugia, marcados) {
  return procedimiento.pasos
    .map(function (paso) {
      const fecha = calcularHoraPaso(fechaCirugia, paso.desfase_horas);
      return Object.assign({}, paso, {
        id: paso.paso_id,
        fecha: fecha,
        cuando: textoCuando(paso, fecha),
        hecho: marcados.indexOf(paso.paso_id) !== -1
      });
    })
    .sort(function (a, b) { return a.fecha - b.fecha; });
}

// R2: el siguiente paso es el primero sin marcar
function siguientePaso(plan) {
  return plan.find(function (p) { return !p.hecho; }) || null;
}

function avance(plan) {
  const hechos = plan.filter(function (p) { return p.hecho; }).length;
  return { hechos: hechos, total: plan.length };
}

// R3: compara el plan antes y después de un cambio de fecha
function compararPlanes(planAntes, planDespues) {
  return planDespues.map(function (nuevo) {
    const viejo = planAntes.find(function (p) { return p.id === nuevo.id; });
    const cambio = viejo && viejo.fecha.getTime() !== nuevo.fecha.getTime();
    return Object.assign({}, nuevo, {
      cambio: Boolean(cambio),
      cuandoAnterior: cambio ? viejo.cuando : null
    });
  });
}

// R7: necesita ayuda si faltan menos de 24 h y tiene un paso crítico sin marcar
function necesitaAyuda(fechaCirugia, plan, ahora) {
  const horasQueFaltan = (fechaCirugia - ahora) / (60 * 60 * 1000);
  if (horasQueFaltan < 0 || horasQueFaltan >= 24) return [];
  return plan.filter(function (p) { return p.critico && !p.hecho; });
}

// Extra (no lo pide el desafío): pasos muy importantes cuya hora ya pasó y siguen sin marcar,
// aunque falten más de 24 horas. Va aparte de necesitaAyuda para no cambiar la lista de R7/CA7.
function pasosVencidos(fechaCirugia, plan, ahora) {
  if (ahora >= fechaCirugia) return [];
  return plan.filter(function (p) { return p.critico && !p.hecho && p.fecha <= ahora; });
}

// Lee una lista de la Norma Técnica N°231 ("Código;Valor") y la deja como { código: valor }
function leerListaN231(textoCSV) {
  const lista = {};
  textoCSV.replace(/^\uFEFF/, "").split(/\r?\n/).slice(1).forEach(function (linea) {
    const partes = linea.split(";");
    if (partes.length >= 2 && partes[0].trim()) lista[partes[0].trim()] = partes.slice(1).join(";").trim();
  });
  return lista;
}

// Arma la dirección legible a partir de los códigos N°231 del establecimiento
function direccionN231(direccion, listas) {
  const tipoVia = listas.tipo_via[String(direccion.tipo_via_codigo)] || "";
  const nombreVia = direccion.nombre_via.indexOf(tipoVia) === 0 ? direccion.nombre_via : (tipoVia + " " + direccion.nombre_via).trim();
  return {
    calle: nombreVia + " " + direccion.numero,
    comuna: listas.comuna[String(direccion.comuna_codigo)] || "",
    region: listas.region[String(direccion.region_codigo)] || ""
  };
}

// Exporta para las pruebas en Node; en el navegador las funciones quedan globales
if (typeof module !== "undefined") {
  module.exports = { formatoDiaCompleto, fechaDesdeISO, formatoISO, leerListaN231, direccionN231, crearFecha, calcularHoraPaso, formatoHora, formatoDia, textoCuando,
    armarPlan, siguientePaso, avance, compararPlanes, necesitaAyuda, pasosVencidos };
}
