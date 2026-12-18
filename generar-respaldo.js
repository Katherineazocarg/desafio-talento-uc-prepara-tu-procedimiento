// Copia los JSON de datos/ dentro de datos/respaldo.js.
// Así la guía también funciona abriendo index.html con doble clic (sin servidor, R8).
// Ejecutar cada vez que cambien los JSON:  node generar-respaldo.js
const fs = require("fs");
const leer = (n) => JSON.parse(fs.readFileSync(__dirname + "/datos/" + n, "utf8"));
const datos = {
  procedimientos: leer("procedimientos.json"),
  pacientes: leer("pacientes_demo.json"),
  cambios: leer("cambios_simulados.json"),
  establecimiento: leer("establecimiento.json"),
  detalles: leer("detalles_pasos.json"),
  usted: leer("textos_usted.json"),
  codigos_n231: {}
};
const listas = { tipo_via: "tipo_via_v1.0.0.csv", comuna: "comuna_v1.0.0.csv",
  region: "region_v1.0.0.csv", especialidad: "especialidad-subespecialidad_medica_v1.0.0.csv",
  tipo_identificador: "tipo_identificador_v1.0.0.csv" };
for (const k in listas) datos.codigos_n231[k] = fs.readFileSync(__dirname + "/datos/codigos_n231/" + listas[k], "utf8");
fs.writeFileSync(__dirname + "/datos/respaldo.js",
  "// Archivo generado por generar-respaldo.js. No editar a mano.\nwindow.DATOS_RESPALDO = " + JSON.stringify(datos, null, 2) + ";\n");
console.log("datos/respaldo.js actualizado");
