# Revisión de "Mi Guía de Preparación": seguridad y uso en un hospital

*Revisión hecha el 19-12-2026 sobre la versión actual (decisión 121). No se cambió código. Todo lo marcado "probado" lo comprobé en una copia local con Chrome automatizado; lo marcado "leído" lo vi en el código.*

## Estado (21-12-2026, decisión 122)

Kathy eligió hacer los arreglos rápidos. **Arreglados y probados:** A1 (Supabase sin borrar, con formato y tamaño), A2 (datos dañados), A6 (número exacto), B1 (enfermería rápida: con 1000 pacientes abre en 0,2 s), B2 (avisos que se recalculan solos), B3 (cambios sin internet quedan pendientes y se envían después) y B4 (trae solo lo que cambió). **Siguen como límites documentados** (necesitan servidor o una decisión clínica): A3, A4, A5, A7, A8, A9, B5, B6, B7, B8 y B9.

## Resumen en 4 líneas

- **Para la demostración del desafío, con datos ficticios, la app está bien.** No encontré forma de inyectar código: probé meter código malicioso en todos los datos que comparte Supabase y no se ejecutó nada. Tampoco usa scripts de otros sitios ni claves secretas.
- **Para un hospital real, todavía no sirve tal como está.** La seguridad la hace el propio teléfono o computador. Eso se puede saltar, porque no hay servidor que controle quién ve qué.
- **Con 1000 pacientes al año, la vista de enfermería se vuelve muy lenta.** Tarda 14 segundos en abrir y entre 19 y 30 segundos en cambiar de pestaña.
- Hay **4 errores reales** que conviene arreglar aunque sea una demo: el número que abre a otro paciente, las alertas que no se actualizan solas, los datos mal formados que dejan la pantalla en blanco y la tabla de Supabase que cualquiera puede borrar.

---

## Parte A. Revisión como atacante (seguridad y protección de datos)

| # | Prioridad | Qué encontré | Qué podría hacer un atacante | Mejora |
|---|---|---|---|---|
| A1 | **Alta** | **Supabase: cualquiera puede leer, cambiar y borrar toda la tabla** (leído en `tabla.sql`: permisos para `anon` con `using (true)`). La clave publicable está en la página, como debe ser, pero con esos permisos basta para todo. | Borrar todos los datos de la demo justo cuando el jurado la revisa, o llenarla de datos falsos. | **Demo:** quitar a `anon` los permisos de borrar y cambiar todo; aceptar solo claves con el formato de la app (`ayuda-PAC-061`, etc.) y valores pequeños; borrar la tabla cada noche. **Hospital:** usuarios con sesión (Supabase Auth) y reglas por persona; escribir solo desde el servidor. La documentación de Supabase dice que `using (true)` para `anon` es "solo para datos que deben ser públicos". |
| A2 | **Alta** | **Un dato mal formado deja la app en blanco** (probado: guardé en la tabla un texto donde la app esperaba un objeto y la pantalla del paciente quedó vacía, con error de JavaScript). | Con A1, una sola fila falsa en Supabase deja la demo sin funcionar para todos. | Revisar cada dato que llega de Supabase antes de usarlo y saltarse el que esté malo, sin romper la pantalla. |
| A3 | **Alta** (real) / Baja (demo) | **Todos los pacientes viajan al navegador**: `datos/pacientes_demo.json` se puede descargar entero desde la página publicada. | En un hospital real, sería entregar la lista completa de pacientes y sus cirugías a cualquiera. | **Hospital:** el servidor entrega a cada persona solo sus propios datos, después de comprobar quién es. OWASP: "los controles de acceso deben hacerse en el servidor". |
| A4 | **Alta** (real) / Media (demo) | **La clave del paciente se puede saltar** (leído): (a) solo existe en ese teléfono; en otro teléfono, cualquiera escribe un número y crea una clave nueva; (b) los números son correlativos (PAC-061, 062…), fáciles de adivinar; (c) "¿Olvidó su clave? → Borrar la clave" deja entrar sin saberla (está marcado "solo en esta demostración"); (d) son 4 números (10.000 posibilidades) y el bloqueo de 5 intentos se reinicia al recargar la página. | Ver el plan y los datos de salud de otra persona. | **Demo:** dejarlo, pero declarado en el README (ya está en la sección 14). **Hospital:** ingreso en un servidor, bloqueo por cuenta (no por pantalla), un segundo factor, por ejemplo un código al celular registrado, e identificadores que no se puedan adivinar. OWASP recomienda el bloqueo por cuenta y dice que el segundo factor es "por lejos la mejor defensa". |
| A5 | **Alta** (real) / Media (demo) | **La clave de enfermería está dentro del código** (su resumen está en `app.js`) y la entrada se controla en el navegador. Basta con cambiar un valor en las herramientas del navegador para entrar sin clave (leído). Además, el usuario "enfermera" es uno solo para todas. | Entrar a la vista de enfermería y ver o cambiar alertas de todos los pacientes. Con un usuario compartido no se sabe quién hizo cada cambio. | **Hospital:** cuentas personales, ingreso en el servidor y registro de quién hizo qué y cuándo. |
| A6 | **Media** | **Escribir "4821" abre a otro paciente** (probado con un paciente PAC-4821 agregado). La app acepta "solo el número" y lo compara con el N.º de Historia Clínica y también con el código de cirugía, y se queda con el primero que encuentra: CIR-4821, que es de PAC-061. | Sin querer, una persona ve el plan de otra. Con más de 1000 pacientes, los números se repiten seguido. | Como la pantalla ya muestra "PAC-" fijo, buscar solo PAC- + número, exacto. |
| A7 | **Media** | **Datos de salud guardados sin cifrar en el teléfono** (localStorage), que **no se borran** después de la cirugía (leído). | Quien use el mismo teléfono o computador puede verlos. OWASP recomienda no guardar información sensible en localStorage. | Guardar lo mínimo; borrar todo unos días después de la intervención; botón "Borrar mis datos de este teléfono". |
| A8 | **Media** | **El enlace y el SMS compartidos llevan datos**: el enlace incluye el código de cirugía y el SMS dice el procedimiento y la fecha (leído). Quedan guardados en el teléfono del acompañante y en la red de mensajería. | Si el acompañante pierde el teléfono o reenvía el mensaje, otra persona sabe de la cirugía. | Enlace sin código, mensaje con lo justo y una línea antes de enviar: "Este mensaje dice qué intervención tendrá". La Ley 19.628 trata los datos de salud como datos sensibles. |
| A9 | Baja | **No hay política de seguridad de contenido (CSP).** Hoy no hace falta porque todo se escapa bien (probado: 0 códigos ejecutados), pero es una segunda barrera. | Si en el futuro un cambio olvida escapar un texto, la CSP lo frenaría. | Agregar una etiqueta `<meta http-equiv="Content-Security-Policy">` (GitHub Pages no deja poner encabezados). Antes hay que pasar los 2 scripts que están dentro de `demo.html` a un archivo aparte. |

**Lo que ya está bien (y conviene decirlo en el README):** todo texto que viene de los datos o de Supabase se muestra como texto, no como código (probado en las 4 pantallas del paciente y las 6 pestañas de enfermería). No hay scripts de otros sitios. No está la clave secreta de Supabase. La clave del paciente no se comparte en Supabase. El service worker solo guarda archivos del propio sitio. La hora de demostración (`?ahora=`) se revisa con un formato fijo.

**Marco legal en Chile (para un uso real, no para la demo):**
- La **Ley 19.628** define como datos sensibles los "estados de salud físicos o psíquicos" (art. 2 g). Esos datos no se pueden tratar salvo que la ley lo autorice, haya consentimiento del titular o sean necesarios para determinar u otorgar beneficios de salud que le correspondan (art. 10). Quien guarda los datos debe cuidarlos "con la debida diligencia" (art. 11).
- La **Ley 21.719** modifica la Ley 19.628 y **entró en vigencia el 1 de diciembre de 2026**, según la Cámara de Diputadas y Diputados. Entre otras cosas, pide publicar una política de tratamiento de datos (art. 14 ter, según el Banco Central).
- La **Ley 20.584** dice que toda la información de la ficha clínica es dato sensible (art. 12) y que los terceros que no participan en la atención no pueden verla (art. 13).

---

## Parte B. Revisión como experto en software: uso intensivo (más de 1000 pacientes al año)

Medí la vista de enfermería con pacientes ficticios repartidos en un año, de lunes a viernes, en un computador de prueba:

| Pacientes | Abrir enfermería | Cambiar de pestaña | Cada actualización | Tamaño de la página |
|---|---|---|---|---|
| 50 | 0,2 s | 0,1 a 0,2 s | 0,02 s | 3.500 elementos |
| **1000** | **14 s** | **4 a 30 s** | **4 s** | **60.000 elementos (3,5 MB)** |

| # | Prioridad | Qué encontré | Por qué importa en un hospital | Mejora |
|---|---|---|---|---|
| B1 | **Alta** | **La vista de enfermería dibuja a todos los pacientes en todas las pestañas cada vez** (medido arriba; el tiempo se va en dibujar la página, no en los cálculos). | Con 1000 pacientes, la pantalla se congela 4 segundos con cada clic. | Mostrar solo el día o la semana elegida, dibujar solo la pestaña abierta, paginar y buscar. |
| B2 | **Alta** | **Las alertas no se actualizan solas** (leído): solo el reloj cambia cada 30 segundos. "No ha llegado", el atraso, "Necesita ayuda" (menos de 24 h) y los vencidos se recalculan solo al hacer clic o recargar. | Una pantalla abierta en el mesón de enfermería muestra alertas viejas. | Recalcular las alertas cada minuto, sin mover el foco. |
| B3 | **Alta** | **Con Supabase, los cambios se pueden perder** (leído): (a) si no hay internet, el cambio no se reintenta y, al volver la conexión, se reemplaza por lo que tiene la tabla; (b) si dos enfermeras escriben una observación al mismo tiempo, gana la última y la otra se pierde. | Un paciente marca "Ya lo hice" sin señal y después aparece como no hecho. | Cola de cambios pendientes con reintento; guardar cada observación como fila propia y no como lista completa; fecha de cambio en cada dato. |
| B4 | **Alta** | **Con Supabase, cada aparato descarga la tabla completa cada 15 segundos** y redibuja la pantalla (4 s con 1000 pacientes). | Con 1000 pacientes y unos 10 datos cada uno, son varios MB por minuto por computador, y la pantalla se congela cada 15 segundos. | Traer solo lo que cambió desde la última vez, o usar avisos en tiempo real, y filtrar por fecha. |
| B5 | **Media** | **Cambio de hora (horario de verano)** (probado con la zona horaria de Chile): si la cirugía es el lunes 5 de abril de 2027 a las 08:30, un paso "48 horas antes" sale el sábado a las **09:30**; en septiembre sale a las **07:30**. | Dos veces al año, algunos pasos quedan corridos una hora. | Decidir con criterio clínico: para el ayuno importan las horas reales que pasan (lo de ahora está bien); para "7 días antes a las 08:30" importa la hora del reloj. Calcular según el tipo de paso y agregar una prueba. |
| B6 | **Media** | **La hora sale del reloj del teléfono** (leído). | Un teléfono con la hora mal da recordatorios y alertas equivocados. | En una versión real, usar la hora del servidor. |
| B7 | **Media** | **Los pacientes están en archivos fijos** (`pacientes_demo.json`). | Agregar 20 pacientes a la semana obliga a editar el archivo y volver a publicar; no hay conexión con la agenda ni con la ficha. | Una versión real necesita servidor y base de datos conectados a la agenda del hospital. |
| B8 | Baja | **Lo guardado en el navegador crece sin límite** y no se borra (leído). | El computador de enfermería acumula datos de todos los pacientes del año. | Borrar lo de intervenciones pasadas (por ejemplo, después de 30 días). |
| B9 | Baja | **Las pruebas automáticas cubren la lógica principal (14 pruebas)**, pero no el cambio de hora, la confusión de números, los datos mal formados ni la carga con muchos pacientes. | Esos errores pueden volver sin que nadie lo note. | Agregar pruebas para B5, A6, A2 y una de carga. |

---

## Qué haría primero

**Para el desafío (arreglos rápidos, sin servidor, aprox. 1 a 2 horas):** A1 (permisos de Supabase), A2 (datos mal formados), A6 (el número que abre a otro paciente), B2 (alertas que se actualizan solas) y B1 en su versión simple (dibujar solo la pestaña abierta). Además, agregar al README esta revisión como "Límites y qué haría para un hospital".

**Para un hospital real (no es para el desafío):** servidor con ingreso de usuarios, cuentas personales, registro de cambios, datos por persona y cumplimiento de las leyes 19.628, 20.584 y 21.719. Eso es otro proyecto.

## Fuentes

- Ley 19.628, Biblioteca del Congreso Nacional: https://www.bcn.cl/leychile/navegar?idNorma=141599
- Ley 20.584, Biblioteca del Congreso Nacional: https://www.bcn.cl/leychile/navegar?idNorma=1039348
- Ley 21.719, Biblioteca del Congreso Nacional: https://www.bcn.cl/leychile/navegar?idNorma=1209272 · Vigencia 1-12-2026, Cámara de Diputadas y Diputados: https://camara.cl/transparencia/leydatospersonales.aspx · Art. 14 ter, Banco Central de Chile: https://www.bcentral.cl/el-banco/ley-sobre-proteccion-de-datos-personales
- OWASP, *Authorization Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html
- OWASP, *Authentication Cheat Sheet*: https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html
- OWASP, *HTML5 Security Cheat Sheet* (localStorage): https://cheatsheetseries.owasp.org/cheatsheets/HTML5_Security_Cheat_Sheet.html
- Supabase, *Row Level Security*: https://supabase.com/docs/guides/database/postgres/row-level-security
- MDN, *Content Security Policy*: https://developer.mozilla.org/en-US/docs/Web/HTTP/Guides/CSP
