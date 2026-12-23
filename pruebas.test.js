// Pruebas automáticas con los archivos OFICIALES del desafío.
// Usa datos/ejemplos_aceptacion.json como resultado esperado. Ejecutar con: node pruebas.test.js
const L = require("./logica.js");
const procs = require("./datos/procedimientos.json").procedimientos;
const pacientes = require("./datos/pacientes_demo.json");
const cambios = require("./datos/cambios_simulados.json");
const ej = require("./datos/ejemplos_aceptacion.json");

let fallas = 0;
let total = 0;
function prueba(nombre, obtenido, esperado) {
  const ok = JSON.stringify(obtenido) === JSON.stringify(esperado);
  total++;
  if (!ok) fallas++;
  console.log((ok ? "OK   " : "FALLA") + " " + nombre + (ok ? "" :
    "\n      esperado: " + JSON.stringify(esperado) + "\n      obtenido: " + JSON.stringify(obtenido)));
}
const proc = id => procs.find(p => p.procedimiento_id === id);
const paso = (plan, id) => plan.find(p => p.id === id);

// CA1 y CA2: PAC-061
const p061 = pacientes.pacientes.find(p => p.paciente_id === ej.CA1.paciente_id);
const inicio = L.fechaDesdeISO(p061.inicio);
prueba("CA1 dato de partida (inicio de PAC-061)", p061.inicio, ej.CA1.inicio);
const plan = L.armarPlan(proc(p061.procedimiento_id), inicio, []);
prueba("CA1 última comida (S4)", L.formatoISO(paso(plan, "S4").fecha), ej.CA1.esperado);
prueba("CA1 texto en pantalla", paso(plan, "S4").cuando, "Desde las 00:30 del 12 de enero de 2027");
prueba("CA2 llegar al centro (S5)", L.formatoISO(paso(plan, "S5").fecha), ej.CA2.esperado);

// CA3: cambio simulado de PAC-061
const cambio = cambios.find(c => c.paciente_id === ej.CA3.paciente_id);
prueba("CA3 cambio simulado es el esperado", cambio.nuevo_inicio, ej.CA3.cambio.nuevo_inicio);
const plan2 = L.armarPlan(proc(p061.procedimiento_id), L.fechaDesdeISO(cambio.nuevo_inicio), []);
const comp = L.compararPlanes(plan, plan2);
for (const [clave, esp] of Object.entries(ej.CA3.esperado)) {
  const id = clave.split(" ")[0];
  prueba("CA3 " + clave + " antes", L.formatoISO(paso(plan, id).fecha), esp.antes);
  prueba("CA3 " + clave + " después", L.formatoISO(paso(comp, id).fecha), esp.despues);
  prueba("CA3 " + clave + " marcado como cambiado", paso(comp, id).cambio, true);
}

// CA7: lista de la enfermera a las 09:00 del 11-01-2027
const ahora = L.fechaDesdeISO(ej.CA7.ahora);
const necesitan = pacientes.lista_enfermera.pacientes.filter(p =>
  L.necesitaAyuda(L.fechaDesdeISO(p.inicio), L.armarPlan(proc(p.procedimiento_id), L.fechaDesdeISO(p.inicio), p.pasos_marcados), ahora).length
).map(p => p.paciente_id);
prueba("CA7 lista «necesita ayuda»", necesitan, ej.CA7.esperado_necesita_ayuda);
prueba("CA7 PAC-066 no aparece (faltan 25 h)", necesitan.includes("PAC-066"), false);

// R2: siguiente paso pendiente
prueba("R2 siguiente paso de PAC-062 (ya marcó S2)", L.siguientePaso(L.armarPlan(proc("PROC-03"),
  L.fechaDesdeISO("2027-01-14T07:00"), ["S2"])).id, "S1");

console.log("\nTotal: " + total + " pruebas · Pasaron: " + (total - fallas) + " · Fallaron: " + fallas);
console.log(fallas ? fallas + " prueba(s) fallaron" : "Todas las pruebas pasaron");
process.exit(fallas ? 1 : 0);
