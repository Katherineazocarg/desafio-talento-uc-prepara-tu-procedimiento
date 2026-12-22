# Mi Guía de Preparación

**Qué resuelve y para quién:** una guía en el celular que le dice al paciente, y a su acompañante, qué tiene que hacer ahora para prepararse para su intervención, con el día y la hora ya calculados, y que avisa a enfermería a tiempo cuando un paso importante no se cumplió, para que no se suspenda el procedimiento.

Problema 4 de UC CHRISTUS Talento: "Prepara tu procedimiento: la guía del paciente y su familia".

**Enlaces para probar** (cómo abrirla y qué recorrer, en la sección 4):

- **Demostración completa, paciente y enfermería:** https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/demo.html
- **Para pacientes y personas que quieran probarla, sin guardar sus datos:** https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html (se usa como la primera vez de verdad: escribe **061**, crea su clave y anota su nombre, su teléfono y el de su acompañante, o toca "Lo completo después"; todo queda solo en esa pestaña, se borra al cerrarla y no se comparte).
- **Paciente al que le cambiaron la hora de su intervención (PAC-062):** https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html?caso=cambio (parte en la pantalla del número, como la primera vez: se escribe **062**, se crea una clave y se ven los datos de contacto)

### Inicio rápido

- **Requisitos:** un navegador web actualizado, en el celular o en el computador (las pruebas automáticas se hicieron en Chrome). No hay nada que instalar ni variables de entorno que configurar: la app no usa librerías ni servidor propio (R8). Solo para correr las pruebas hace falta [Node.js](https://nodejs.org/) (las corrí con la versión 22).
- **Abrirla:** con los enlaces de arriba, o descargando el repositorio y haciendo doble clic en `demo.html`:

  ```
  git clone https://github.com/katherineazocarg/desafio-talento-uc-prepara-tu-procedimiento.git
  ```

  El modo sin conexión y el recorrido de la demostración están en la sección 4.
- **Correr las pruebas:** en la carpeta donde está `pruebas.test.js`, escribir:

  ```
  node pruebas.test.js
  ```

  Compara las reglas de `logica.js` con los resultados oficiales de `datos/ejemplos_aceptacion.json` (CA1, CA2, CA3 y CA7). Resultado esperado: 14 líneas que empiezan con `OK` y, al final, `Todas las pruebas pasaron`. Las pruebas de pantalla y accesibilidad (Playwright y axe-core) las preparó y corrió la IA durante el desarrollo; sus resultados están en la sección 10, pero esos scripts no están en este repositorio.

### Tecnologías

- **HTML, CSS y JavaScript, sin frameworks ni librerías.** Así la app abre con doble clic y sin servidor, como pide el desafío (R8).
- **`logica.js` separado de las pantallas (`app.js`).** Las reglas R1, R2, R3 y R7 se pueden probar solas con Node.js (sección 7).
- **Web App Manifest y *service worker* (`manifest.json`, `sw.js`).** Se puede instalar en el celular y funciona sin conexión después de la primera carga.
- **Almacenamiento del navegador (`localStorage`; `sessionStorage` en `paciente.html`).** Lo que marca el paciente se guarda en su aparato; en el enlace de prueba se borra al cerrar la pestaña.
- **Lectura en voz alta del navegador (Web Speech API).** Para el botón "Escuchar".
- **GitHub Pages** para publicarla y, como extra aparte, **Supabase** para compartir datos ficticios entre aparatos (`extra-supabase/`).

Lo que agregué y no pide el desafío está en la sección 3; las decisiones, en las secciones 2, 6 y 9; y el proceso de iteración, en la sección 12.

## Lo que vi como enfermera y por qué lo hice

*[Revisar: borrador a partir de lo que dije; reescribirlo con mis palabras.]*

Desde mi experiencia previa ejerciendo por 14 años la enfermería, he visto a muchos pacientes que han tenido que suspender procedimientos por no entender bien los pasos de su preparación. Usé la IA como herramienta para construir la solución que yo diseñé. El código lo escribió la IA siguiendo mis indicaciones; las decisiones sobre qué necesita el paciente y qué necesita la enfermera las tomé yo, desde mi experiencia (el detalle está en las secciones 3, 9 y 12, y en `registro-decisiones.md`).

**Lo que he vivido.** Muchas veces los pacientes no entienden las instrucciones o les cuesta calcular las horas, entonces se equivocan en la preparación, y eso es un motivo de suspensión del procedimiento. O no suspenden el medicamento a tiempo. Por eso la aplicación está enfocada en que el paciente entienda lo que debe hacer en el momento en que debe hacerlo, y que pueda contactar al equipo de enfermería de forma oportuna para pedir ayuda. Y, al mismo tiempo, que el equipo de enfermería reciba en el tiempo adecuado una alerta de que un paciente requiere ayuda o tiene dudas sobre su preparación. No tiene mucho sentido, y en el fondo se pierde el objetivo de una buena preparación, que la alerta de un medicamento que debe suspenderse 7 días antes se reciba recién el día antes de la cirugía.

Además, agregué verificar la preparación el día anterior. ¿Para qué? Para confirmar los datos del paciente y el acompañante, porque eso se puede editar en la aplicación; recordarle al paciente lo que tiene pendiente, y asegurarme de que no tenga dudas o, si tiene dudas de última hora, poder resolverlas.

Lo que identifiqué desde mi experiencia y cómo quedó en la app:

- **El paciente se confunde con el día.** Cree que hoy es 5 de enero cuando es 4, y toma o deja el medicamento el día equivocado. Por eso la pantalla de inicio dice la fecha y la hora de hoy (decisiones 118 y 151).
- **Una alerta no sirve si llega tarde.** Si el paciente debía suspender el medicamento días antes y no lo marcó, enfermería tiene que saberlo a tiempo y no la víspera, cuando ya no se puede cumplir. Por eso es prioridad alta apenas vence el paso (sección 3).
- **Una alerta tampoco sirve si no se puede hacer nada con ella.** Hay que poder llamar, anotar quién contestó, qué respondió y desde cuándo suspendió el medicamento, y registrar "No se pudo contactar" cuando nadie contesta (sección 3).
- **Lo que llega antes de tiempo es ruido.** Que el paciente todavía no llegue al centro horas antes de su hora no es un problema: la alerta aparece cuando de verdad hay que llamar, según los minutos de atraso (sección 3 y decisión 85).
- **Buscar el teléfono en otro programa quita tiempo.** Por eso los teléfonos del paciente y del acompañante están en la misma agenda, junto al aviso (sección 3).
- **Un adulto mayor que ve poco y al que le cuesta el celular** fue mi usuario de referencia desde el comienzo: letra grande, un paso a la vez, lenguaje simple en "usted", el aviso "Hay más abajo ↓" y compartir el plan por WhatsApp con un toque (secciones 1 y 6).

## 1. El problema que prioricé

Pensé primero en **un adulto mayor que no se maneja con el celular y ve poco**. La hoja impresa de tres páginas le exige leer todo y calcular horas ("8 horas antes de las 08:30"). Ahí se puede equivocar y aumentar la posibilidad de suspender el procedimiento.

Por eso la historia que puse al centro es: *"Como paciente, quiero ver ahora mismo qué es lo siguiente que debo hacer."* Todo lo demás (plan completo, acompañante, enfermera) se arma alrededor de esa pantalla.

## 2. Arquitectura elegida y modelo de priorización

### 2.1 Arquitectura

- **Qué es:** una aplicación web estática hecha con HTML, CSS y JavaScript, sin frameworks ni librerías. No tiene servidor propio (R8). Se puede instalar en el celular (`manifest.json`) y funciona sin conexión después de la primera carga (`sw.js`, *service worker*).
- **Cómo está armada:**

  | Archivo o carpeta | Qué hace |
  |---|---|
  | `datos/` | Los JSON oficiales del desafío (procedimientos, pacientes, cambios de fecha, establecimiento y listas N°231), más dos archivos míos: `textos_usted.json` (textos en "usted") y `detalles_pasos.json` (frases de ejemplo "¿Por qué es importante?"). `respaldo.js` es una copia de los datos para que la app abra con doble clic |
  | `logica.js` | Las reglas, sin pantalla: calcula la hora de cada paso (R1), elige el siguiente paso (R2), compara el plan antes y después de un cambio de fecha (R3), arma la lista "Necesita ayuda" (R7) y la dirección según la N°231. Por estar separado, se prueba solo con `node pruebas.test.js` |
  | `app.js` | Las pantallas y lo que se guarda. Rutas: `#inicio`, `#plan`, `#simple` (acompañante), `#ayuda` y `#enfermera` |
  | `index.html`, `estilos.css` | La estructura y el diseño (celular primero, medidas en `rem`) |
  | `enfermeria.html` | Entrada separada de enfermería: el paciente no ve ese enlace |
  | `paciente.html` | Enlace de pacientes y de prueba: la misma app, sin la portada ni enfermería, sin conexión a Supabase, y lo escrito queda solo en esa pestaña (decisiones 149 y 156) |
  | `demo.html` | Portada solo para la demostración: "Soy paciente / Soy profesional de la salud" |
  | `extra-supabase/` | Extra opcional: datos compartidos entre aparatos, activo en la demostración con datos ficticios (ver sección 3) |

- **Cómo viajan los datos:** la app lee los JSON (o `respaldo.js` si se abre con doble clic). `logica.js` arma el plan de cada paciente: hora de inicio + `desfase_horas` de cada paso, ordenado por hora. `app.js` lo muestra. Lo que marca cada persona (pasos hechos, pedido de ayuda, llegada, cambio de fecha, llamadas de enfermería) se guarda en el navegador (`localStorage`), con una clave por paciente, por ejemplo `marcados-PAC-061` o `ayuda-PAC-061`. Las dos vistas leen ese mismo lugar, así que se retroalimentan en el mismo navegador. Entre aparatos distintos se necesita el extra de Supabase.
- **Por qué esta arquitectura:** el desafío pide trabajar con datos locales (los archivos JSON) y sin servidor (R8). Por eso la app es estática: se abre en cualquier navegador, incluso con doble clic y sin internet. Además, dejé las reglas y las pantallas en archivos separados: las reglas en `logica.js` y las pantallas en `app.js`. Así puedo definir, cambiar y revisar cada regla por sí sola sin tocar las pantallas, y cada pantalla sin tocar las reglas. Por ejemplo, la regla de "Necesita ayuda" (R7) es una sola función, `necesitaAyuda`, y la prueba automática la revisa con los ejemplos oficiales sin abrir la app (`node pruebas.test.js`: 14 de 14).

### 2.2 Modelo de priorización

**Paciente: una sola cosa importante primero.**
1. Los pasos se ordenan por hora. "Su siguiente paso" es el primero sin marcar (R2) y va arriba de todo, con fecha, hora y "Muy importante" si es crítico.
2. Justo después va la ayuda ("Tengo una duda o necesito ayuda") y luego el avance ("X de Y pasos listos").
3. Si falta menos de 24 horas y hay un paso crítico sin marcar, el paciente ve un aviso con el botón para pedir ayuda (R7), y la enfermera lo ve al mismo tiempo.

**Enfermería: primero lo que puede suspender una intervención.** El aviso 🔔 de arriba ordena por urgencia:
1. **Prioridad alta:** medicamento sin suspender cuando ya pasó su hora (si se espera a las 24 horas, ya no se cumple el tiempo de suspensión).
2. **Prioridad alta:** ayuno sin confirmar (ya pasó la hora de la "Última comida" y el paciente no la marcó). Sin ayuno no se puede hacer la intervención. Lo mismo con la "Preparación de limpieza" sin confirmar.
3. **Prioridad alta:** pacientes que llevan 30 minutos o más de atraso, todos en un solo grupo (no separo los de más de 1 hora). Desde los 30 minutos ya es un problema: retrasa el pabellón, al médico y toda la distribución se vuelve más caótica, así que la enfermera debe llamar para confirmar si viene o no viene, porque eso puede cambiar el horario del procedimiento.
4. Atraso leve (10 a 29 minutos), pacientes que llegaron al centro y falta confirmar su ingreso, y pacientes que avisaron que llegarán más tarde.
5. Pacientes que pidieron ayuda.
6. Pacientes con pasos muy importantes sin marcar a menos de 24 horas (la lista "Necesita ayuda" de R7 y CA7).
7. Otros pasos muy importantes vencidos sin marcar.

Las seis pestañas separan el trabajo: "Agenda de hoy" (por hora de intervención), "Alertas" (lo clínico: medicamento primero, después ayuno, preparación de limpieza, atraso de 30 minutos o más, "Necesita ayuda" y pasos vencidos), "Próximas intervenciones" (por día y hora), "Verificación de preparación" (la llamada del día antes), "Reprogramadas" y "Ayuda y dudas" (lo que pidió el paciente y, más abajo, las consultas al médico sin resolver). La regla oficial "Necesita ayuda" (R7) está tal cual en `logica.necesitaAyuda`: intervención en menos de 24 horas y algún paso crítico sin marcar.

### 2.3 Cómo pensé la solución

1. **Una sola app con tres vistas** (paciente, acompañante y enfermera), porque las tres personas miran los mismos datos. Así no hay que mantener tres sistemas.
2. **Primero el celular** (360 px). Después reviso que en escritorio también se vea bien.
3. **Una sola cosa importante por pantalla**: la hora de la cirugía y el siguiente paso, con un botón grande "Ya lo hice".
4. **La app calcula las horas**, no la persona. Muestra "Desde las 00:30 del 12 de enero", nunca "8 horas antes".
5. **Zoom hasta 200 % sin perder nada**, pensando en personas con muy poca visión.
6. **Avisos dentro de la app.** El enunciado deja fuera el envío real de notificaciones, así que el recordatorio al paciente y la alerta a la enfermera se ven al abrir la app.
7. **El paciente puede pedir ayuda**: toca "Pedir que me llamen", elige si llaman a él o a su acompañante y escribe su duda. Aparece en la lista de la enfermera.
8. **El acompañante desde el primer momento**: al entrar se explica que debe venir con un adulto y se piden nombre, parentesco y teléfono.
9. **Sin conexión** después de la primera carga, porque en la sala de espera o en el traslado puede no haber señal.

## 3. Lo que agregué yo: extras que el desafío no pide

*Todo lo de esta lista lo agregué yo, con mi criterio de enfermera, pensando en el paciente mayor, su familia y la enfermera. El desafío no lo pide. En cada uno escribo por qué lo agregué.*

**Vista del paciente**

- **Botón "Pedir ayuda"** (el paciente elige si llaman a él o a su acompañante y escribe su duda; enfermería lo ve con una campana 🔔). **Por qué:** un adulto mayor con dudas no debe quedarse solo. También sirve para lo mismo que las observaciones: resolver dudas, como cuál medicamento suspender.
- **Frase "En este proceso, usted cuenta con nuestro apoyo"** (antes "Usted no está solo ni sola en este proceso"), en la bienvenida, el inicio y Pedir ayuda. **Por qué:** de esta forma el paciente se siente acompañado en el proceso, pese a que es una aplicación. Tiene la certeza de que puede pedir ayuda en cualquier momento y de que detrás de esta tecnología hay alguien que está verificando si realmente necesita ayuda.
- **Aplauso con mensaje de ánimo al marcar un paso.** **Por qué:** el aplauso y marcar lo que ya está hecho le dan una especie de recompensa, un refuerzo positivo de que está haciendo bien las cosas.
- **En cada paso: ícono, "¿Por qué es importante?" y "¿Cómo lo hago?"** (lista de documentos y un espacio para anotar el medicamento). **Por qué:** para que el paciente y el acompañante entiendan la relevancia de cada paso.
- **Fecha y hora de hoy bajo el saludo** (por ejemplo, "Hoy es domingo 10 de enero de 2027 y son las 09:00 horas."; en la demostración son la fecha y la hora simuladas; la hora se actualiza sola cada 30 segundos). **Por qué:** quise poner específicamente la fecha del día en que el paciente abre la aplicación, para que no se confunda. Muchas veces los pacientes se confunden y creen que hoy es 5 de enero, cuando en realidad es 4, y quizás tienen que empezar a suspender su medicamento mañana y no hoy. Por eso va la fecha de hoy, para que el paciente sepa, por ejemplo: "Hoy es 3 de enero y me toca suspender el medicamento a partir del 5. Entonces hoy todavía me tengo que tomar el medicamento". Después agregué también la hora (decisión 151), porque los pasos tienen hora (por ejemplo, el ayuno) y no basta con la fecha. *[Revisar: confirmar el porqué con mis palabras.]*
- **Datos del paciente y del acompañante desde el primer ingreso** (nombre, parentesco y teléfono). **Por qué:** a veces los adultos mayores se pueden confundir o no entender las instrucciones; así, en caso de cualquier cosa, se tienen los datos del acompañante. Y si al adulto mayor le resulta incómodo que la enfermera lo llame, puede escoger que llamen a su acompañante. **Por qué pido también el teléfono del acompañante:** puede ser que el paciente no conteste. Si es necesario marcar o confirmar algo (por ejemplo, al paciente se le olvidó anotar que suspendió el medicamento), lo llamo y, si no me contesta, llamo al familiar. Él le pregunta y me confirma que lo suspendió desde el día y la hora que le dijeron. Así la enfermera lo puede marcar y queda comprobado. El acompañante puede ingresar con el mismo número de Historia Clínica del paciente si al adulto mayor se le complica. [Revisar] Pensé en un perfil aparte para el acompañante, pero lo dejé como mejora futura: agregaba un paso extra.
- **Teléfono con "+56 9" ya escrito, y opción de teléfono fijo.** **Por qué:** el paciente escribe solo los números, que es más fácil para un adulto mayor. [Revisar: escribir por qué pedí también el teléfono fijo.]
- **"Sus datos" al entrar**, y el nombre del paciente si lo escribe (los archivos no lo traen, no se inventa). **Por qué:** por la misma razón que los datos del acompañante, y para que el paciente confirme que es su plan.
- **Botón "Escuchar"**, que lee el paso en voz alta (lo propuso la IA en la revisión y yo lo elegí). **Por qué:** lo puse porque a un paciente con una dificultad visual muy severa se le puede facilitar escuchar la instrucción de forma verbal. Más que nada por eso, por un tema de accesibilidad.
- **Aviso de pasos de madrugada** ("🌙 Puede marcarlo antes, al acostarse"). **Por qué:** no tiene sentido que un paciente marque algo a las 3 de la mañana si se durmió a las 12. Si el paciente se durmió a las 12 y tenía que estar en ayunas desde las 3, basta con que marque que ya empezó el ayuno a las 12 de la noche. No tiene que despertarse en la madrugada para confirmar esa acción en la aplicación; no es muy lógico.
- **Aviso "Hay más abajo ↓"**, abajo de la pantalla, mientras quede contenido por ver. Al tocarlo baja solo un poco, no salta al final, y se va cuando la persona llega al final. **Por qué:** muchas veces a los adultos mayores les pasa que ven la pantalla y dicen "ah, esto es todo", y no bajan. Les faltaba algo que les indique que hay más contenido bajando la pantalla y que los invite a seguir deslizando. Lo pensé por lo que he visto en personas mayores cercanas: **todavía no lo pruebo con un adulto mayor** (eso queda pendiente, sección 10).
- **Enviar el plan al acompañante por WhatsApp**, con un toque: se abre WhatsApp con el número del acompañante y el plan ya escrito, y el paciente solo toca Enviar. Debajo, más pequeño, queda "Compartir de otra forma" para quien no usa WhatsApp (decisión 153). **Por qué:** dejé WhatsApp como lo principal porque es lo más fácil: el paciente no tiene que copiar nada ni abrir los mensajes de texto, y creo que la mayoría lo usa. Es una **hipótesis mía**: no tengo un dato oficial de cuántos adultos mayores en Chile usan WhatsApp, así que la voy a comprobar con la pregunta "¿Qué usa más para mandar mensajes?" del formulario de prueba.
- **"¿Llegará más tarde de la hora?" y "Ya llegué al centro"** el día de la intervención. **Por qué:** enfermería recibe el aviso y sabe si el paciente viene atrasado o ya llegó (ver "Conexión con admisión", más abajo).
- **Confirmar o rechazar una nueva fecha propuesta** ("Sí, confirmo la nueva fecha" / "No puedo ese día"). **Por qué:** [Revisar: escribir mi razón.]
- **Colores institucionales y botón "Alto contraste".** **Por qué:** [Revisar: escribir mi razón.]
- **Ingreso con clave de 4 números** (simulado; ver sección 13, "Seguridad"). **Por qué:** para asegurar el ingreso de los pacientes y de las enfermeras. Al principio sugerí los 4 primeros números del RUT, para que fuera fácil de recordar. Después lo saqué: si se sugiere el RUT, la clave es más fácil de adivinar y de alterar. Ahora la app solo pide crear una clave de 4 números, y el paciente la puede cambiar después.

**Vista de enfermería**

- **Observaciones por paciente.** **Por qué:** algunos pacientes pueden tener dudas. Muchas veces los médicos no indican, o se les olvida indicar de forma clara, qué medicamento se debe suspender. Así queda una nota para que la enfermera corrobore, por ejemplo, qué medicamento debe suspender el paciente. Muchas veces los pacientes dudan ("¿era este o este otro?"), y cuando uno llama o pregunta, puede corroborarlo.
- **"Consultar con el médico" con detalle** (qué consultar y con qué médico), **y "Dudas pendientes" en la pestaña "Ayuda y dudas"**. **Por qué:** muchas veces los pacientes tienen dudas sobre ciertos medicamentos que tienen que tomar o no, o quedan con la duda de cuál era el medicamento que realmente tenían que suspender. Cuando el paciente pide ayuda y es una duda que la enfermera no puede resolver, puede anotar "Consultar con el médico". Así queda el registro de que hay que consultar con el médico. Además pedí una pestaña con todos los pacientes con dudas pendientes por resolver, para marcarlas como resueltas cuando el médico responda: qué indicó el médico y a quién se le avisó.
- **Verificación de preparación (llamada del día antes).** **Por qué:** es importante chequear la preparación previa. Además sirve para recordar la intervención el día previo, recordar la hora de llegada y verificar si el paciente efectivamente comprendió todo o si tiene alguna duda, al igual que el familiar. También es para evitar la suspensión: volver a corroborar los pasos asegura que el paciente llegue bien preparado el día de su intervención. Así puedo comprobar, como enfermera, que el paciente está bien preparado y cumplió los pasos. Al llamar se pueden resolver dudas de última hora, confirmar que el acompañante que registró es efectivamente su acompañante y recordarle los pasos que quedan pendientes. Por ejemplo: "Recuerde que mañana tiene que estar en el centro a tal hora, traer su documentación y venir con ropa cómoda", o confirmar la hora del ayuno: "Recuerde que a partir de tal hora no puede comer ni beber líquidos".
- **Entrada diferenciada de enfermería, y las dos vistas se retroalimentan** (simulado). **Por qué:** evita que el paciente se confunda e ingrese por error a otra sección. La idea es separar lo del paciente de lo de la enfermera, pero que ambos muestren los mismos datos. Si el paciente no marcó algo, pero la enfermera lo marcó, al paciente también le indica que ya está marcado. Y si enfermería reprograma la intervención porque el paciente no cumplió con la preparación, al paciente le avisa la nueva fecha y los nuevos pasos.
- **Prioridad alta: medicamento sin suspender, y lista "Pasos muy importantes vencidos sin marcar".** **Por qué:** si el paciente debe suspender el medicamento el 7 de enero y no lo marca, no sirve que enfermería se entere el 10 (cuando faltan menos de 24 horas), porque ya no se cumple y la intervención podría no hacerse. Tiene que ser un aviso a tiempo, para que la enfermera pueda intervenir, evitar la suspensión y brindar la ayuda de forma oportuna.
- **Prioridad alta: ayuno y preparación de limpieza sin confirmar.** **Por qué:** sin ayuno no hay intervención. Si ya pasó la hora de la última comida y el paciente no la marcó, hay que llamarlo antes de que llegue al centro. Lo prioritario es suspender el medicamento, el ayuno y la preparación de limpieza, así que la limpieza quedó igual que el ayuno.
- **Un solo recorrido para el medicamento** (quién respondió, si lo suspendió y desde cuándo, si cumple o no) y **"No se pudo contactar al paciente ni al acompañante"**. **Por qué:** si bien es importante poner la alerta, le faltaban cosas: no saco nada con tener una alerta de que no se cumplió, tengo que poder hacer algo con ella. Por ejemplo, contactar al paciente, registrar lo que respondió y registrar la hora efectiva de suspensión para reprogramar el procedimiento. Tengo que saber cuándo y a qué hora lo suspendió y quién me contestó, para corroborar la información. Si el paciente no marcó en la app que suspendió el medicamento, pero efectivamente lo suspendió a la hora, se puede seguir con el procedimiento. Además, no sacamos nada con que la aplicación alerte a la enfermera un día antes si el paciente debió suspenderlo 6 días antes: si no se cumple el tiempo de suspensión del medicamento, el procedimiento debe reprogramarse. Por eso la alerta tiene que aparecer apenas pasó la hora en que debía suspenderlo, y ahí se confirma desde cuándo lo suspendió. Volví a poner "No se pudo contactar" porque, en la realidad, muchas veces los pacientes no contestan o uno no logra comunicarse; entonces llama al familiar o insiste. Es importante registrarlo: si no logré registrar los pasos, hacer la verificación, contactar al paciente o resolver su duda o su pedido de ayuda, debe quedar registrado por qué no pude (por ejemplo, no pude contactar al paciente ni al acompañante).
- **Confirmar desde cuándo está en ayuno** (quién respondió, si está en ayuno y desde qué día y hora, igual que con el medicamento). **Por qué:** no basta con saber que está en ayuno: hay que confirmar desde cuándo, con la fecha y la hora.
- **Reprogramar con cupo simulado y pestaña "Reprogramadas", con el motivo del médico.** **Por qué:** así puedo ver el motivo por el que se cambió la intervención y estar atenta a que no se repita. Por eso agregué también el motivo que dio el médico, que la enfermera anota en la misma tarjeta.
- **Alertas de llegada según el atraso y "Ya llegó (lo confirmé por teléfono)".** **Por qué:** la llegada al centro antes de su hora es ruido para la enfermera; la alerta tiene que aparecer cuando de verdad hay que llamar. Si el paciente dice por teléfono que ya está en el centro, la enfermera lo marca ella misma.
- **"No se presentó" con el motivo.** **Por qué:** muchas veces los pacientes no logran llegar a tiempo, ya sea por inconvenientes en su traslado, porque se enfermaron o porque decidieron a última hora no hacerse el procedimiento. Así queda registrado por qué no se presentó.
- **Aviso 🔔 corto y seis pestañas** (Agenda de hoy, Alertas, Próximas intervenciones, Verificación de preparación, Reprogramadas, y Ayuda y dudas). **Por qué:** el aviso de arriba era demasiado largo. Separé Alertas de Ayuda para que lo que el paciente pide no se mezcle con lo que detecta la app. Después junté "Ayuda" y "Dudas pendientes" en una sola pestaña, porque estaban separadas inútilmente: las dos son dudas o pedidos que hay que resolver.
- **Alerta "Un paciente llegó al centro".** Cuando el paciente toca "Ya llegué al centro", a enfermería le aparece una alerta verde arriba, con la hora en que llegó y el botón "Ingresó" ahí mismo. Si el paciente no lo marca, no hay alerta. Al tocar "Ingresó", la alerta se va y el paciente pasa a "Ingresaron". **Por qué:** ver "Conexión con admisión", más abajo.
- **Teléfonos a mano en la Agenda de hoy.** **Por qué:** así la enfermera, o la persona que está viendo la agenda, no tiene que ir a buscar el teléfono del paciente a otra parte: revisa todo ahí mismo y le es más fácil llamar al paciente y al acompañante. No tiene que buscar la ficha en otro programa, y eso ahorra tiempo. Por ejemplo, si el paciente va atrasado, el aviso lo indica y junto al paciente están su teléfono y el del acompañante, para comprobar si llegó o no, si está atrasado, o si reprogramó o se enfermó.
- **Buscar un paciente por su código** (lo propuso la IA en la revisión y yo lo elegí), solo con el código del paciente (PAC-063 o 063), no con el código de cirugía. **Por qué:** en los pedidos de ayuda puedo buscar específicamente a un paciente y ver qué es lo que le falta. También sirve si llama alguien a recepción o me pregunta, por ejemplo, "¿y cuándo es mi cirugía? Tengo dudas": le pido su código de paciente, lo busco y ahí le puedo dar la explicación.
- **Ingreso de enfermería con usuario y clave, y botón "Finalizar sesión"** (simulado; ver sección 13, "Seguridad"). **Por qué:** para asegurar el ingreso de las enfermeras, igual que el de los pacientes, y que puedan cerrar su sesión al terminar. En una versión real lo haría con un usuario personal para cada enfermera, porque así queda registrado quién llamó y a qué hora, y además se protegen los datos de los pacientes. Incluso le daría un nivel de seguridad mayor: una sesión única para cada enfermera, no una sesión general, y resguardo y respaldo de todos los datos. *(Esto necesita un servidor; en esta demostración hay un solo usuario de prueba. Ver sección 13.)*
- **Base de datos compartida para la demostración (Supabase), en la carpeta `extra-supabase/`.** **Por qué:** quería que la enfermera viera más cosas: por ejemplo, que el paciente pidió ayuda desde su propio celular, los teléfonos de los acompañantes, el aviso de un paciente que va atrasado, o que ella note que viene atrasado y pueda confirmar que llegó, y que pueda confirmar ciertos pasos. Sin base de datos, cada aparato guarda lo suyo y las dos vistas solo se conectan en el mismo navegador. Trae datos de ejemplo ficticios: teléfonos de pacientes, nombres y teléfonos de acompañantes, pedidos de ayuda, pacientes que avisaron que llegarán atrasados y una intervención reprogramada (PAC-064). Es aparte: si la carpeta no tiene los datos de conexión, la app funciona igual, sin servidor, como pide el desafío (R8).

**Conexión con admisión (simulada)**

- **Qué hace:** el día de la intervención, el paciente toca "Ya llegué al centro" (o avisa "¿Llegará más tarde de la hora?") y enfermería recibe una alerta verde, "Un paciente llegó al centro" (o el aviso 🔔 de que llegará más tarde), y lo ve en la "Agenda de hoy". Ahí la enfermera ve, con un reloj con la hora actual, quiénes llegaron y quiénes aún no; marca "Ingresó" cuando el paciente pasa por admisión o "No se presentó" con el motivo. Si el paciente va atrasado, la alerta sube según los minutos de atraso, y si por teléfono dice que ya está en el centro, la enfermera marca "Ya llegó (lo confirmé por teléfono)".
- **Por qué:** esto debería estar conectado con admisión: si el paciente se registra en admisión o toca "Ya llegué al centro", la enfermera recibe una alerta de que el paciente ya ingresó. Así ve, con un reloj con la hora actual, quiénes llegaron, quiénes aún no han marcado y quiénes no se presentaron. Puede revisar quiénes van llegando y a quiénes tiene que llamar porque todavía no han llegado a su procedimiento, sin estar revisando papeles u otras cosas.
- **Límite:** es una simulación. No hay conexión con un sistema real de admisión del hospital; en una versión real, el ingreso vendría de ese sistema (fuera del alcance).

**Para la demostración**

- **Portada "Soy paciente / Soy profesional de la salud" y botón "Volver al inicio".** **Por qué:** para que el jurado pruebe las dos vistas desde un mismo enlace y pueda volver a la portada. En la versión real el paciente y enfermería entran por direcciones separadas.
- **Enlace de prueba sin guardar datos (`paciente.html`)**, para que cualquier persona pruebe la guía del paciente: lo que escribe queda solo en esa pestaña y no se conecta a la base de datos compartida. **Por qué:** quiero que las personas la prueben sin miedo a dejar sus datos.

### 3.1 Cómo funciona la base de datos compartida (Supabase) y cómo la configuré

Sirve para que, en la demostración, lo que el paciente marca en su celular se vea en el computador de enfermería. Está en la carpeta `extra-supabase/` y está **activo** con mi proyecto de Supabase (solo datos ficticios). Para apagarlo, basta con dejar vacíos los dos datos de `config.js`.
1. En Supabase: **SQL Editor → New query**, pegar `extra-supabase/tabla.sql` y **Run**. Después, igual con `extra-supabase/datos-ejemplo.sql` (datos de ejemplo ficticios). `tabla.sql` (versión 2) se puede correr encima de una tabla que ya existe: no borra filas.
2. En `extra-supabase/config.js` van la **Project URL** y la **Publishable key** (`sb_publishable_…`). Nunca la Secret key.
3. Abrir la app. Al pie dice "Demostración con datos compartidos (Supabase, extra)". Cada 15 segundos trae lo nuevo.
4. En la portada (`demo.html`) aparece "Volver a los datos de ejemplo": deja la tabla como al comienzo en todos los aparatos (función `reiniciar_demo` de `tabla.sql`). También se puede correr de nuevo `datos-ejemplo.sql`.

No se comparte lo que es de cada aparato: quién entró, la clave del paciente, la hora simulada, el alto contraste y la sesión de enfermería. Si no hay internet, la app sigue funcionando y lo dice al pie.

**Cómo lo configuré (21-12-2026).** En el **SQL Editor** de mi proyecto corrí `tabla.sql` versión 2 (respondió "Success") y después `select public.reiniciar_demo();`, que dejó la tabla con los datos de ejemplo. Por qué cada parte:
- **RLS (Row Level Security, seguridad por filas):** es una regla de la base de datos que decide qué puede hacer cada visitante con cada fila. Supabase la recomienda para toda tabla que se lee desde el navegador. La activé y dejé permiso solo para **leer, crear y cambiar**: no hay permiso para **borrar**, así que nadie puede vaciar la tabla desde la página.
- **Forma y tamaño de cada dato:** la tabla solo acepta claves con la forma de la app (por ejemplo `ayuda-PAC-062`) y valores de hasta 8 KB. Así no se puede llenar con basura.
- **La hora la pone el servidor:** cada fila guarda cuándo cambió según el reloj de Supabase, no el del teléfono, que puede estar mal.
- **"Volver a los datos de ejemplo" en vez de "borrar todo":** la función `reiniciar_demo()` deja la tabla como al comienzo y es lo único que puede reiniciarla.
- **Las claves:** en la página va solo la **Publishable key**, que está hecha para ser pública. La **Secret key** nunca sale de Supabase.

## 4. Cómo abrirla y recorrer la demostración

### 4.1 Cómo abrirla

**En internet (lo más fácil):** https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/demo.html. Es la portada de la demostración, publicada en GitHub Pages. Para pacientes hay un enlace exclusivo, que se usa como la primera vez de verdad y no comparte datos con Supabase (decisión 152), https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html, que abre directo la guía del paciente; y https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html?caso=cambio abre directo al paciente PAC-062, al que le cambiaron la hora.

**Desde la carpeta, en el computador:**
- **Doble clic en `demo.html`** (la portada) o en `index.html` (directo a la vista del paciente). Funciona sin servidor, porque los datos también están copiados en `datos/respaldo.js` (R8).
- **Para que funcione sin conexión:** en VS Code, clic derecho en `index.html` → **Open with Live Server**. El modo sin conexión solo se activa abriéndola así, porque el navegador no lo permite con doble clic. Con internet, la app siempre carga la última versión; sin internet, usa la copia que guardó.

Si cambian los JSON de `datos/`, hay que correr `node generar-respaldo.js` para actualizar la copia.

### 4.2 Cómo entrar

La portada tiene dos botones y, más abajo, cuatro casos listos para ver lo que agregué.
- **"Soy paciente":** escribir el número de Historia Clínica. "PAC-" ya está escrito, así que basta con **061** (también 062 o 064). Si se pega el número completo (PAC-061) o el código de cirugía (CIR-4821, CIR-5530, CIR-6107), también funciona. La primera vez se crea una **clave de 4 números** (cualquier combinación sirve en la demostración, por ejemplo 4826); las siguientes veces se pide esa clave. Usa la hora real.
- **"Soy profesional de la salud":** usuario **enfermera** y clave **demo2027** (son de demostración y están escritos en la misma pantalla). Abre con la hora simulada del 11-01-2027 a las 09:00, la de CA7. En la versión real, enfermería entra por su propia dirección (`enfermeria.html`) y el paciente no ve ese enlace.
- **"Modo demostración":** panel cerrado al final de la pantalla del paciente. Sirve para simular el cambio de fecha (CA3), fijar la hora simulada, salir y escribir otro número, y ver la pantalla de enfermería.

### 4.3 Recorrido: primero lo obligatorio, después lo que agregué

Los criterios del desafío se muestran siempre con sus pacientes oficiales (`ejemplos_aceptacion.json`), también con Supabase activo. Ningún dato extra los tapa.

| Qué mostrar | Cómo | Qué se ve |
|---|---|---|
| CA1 y CA2 | "Soy paciente", escribir **061** y abrir "Pasos" | Última comida: "Desde las 00:30 del 12 de enero de 2027". Llegada al centro: 06:30 del 12 de enero de 2027 |
| CA3 | Con PAC-061, en "Modo demostración", tocar "Simular cambio de fecha" | La intervención pasa al 13-01-2027 a las 10:00 y cada paso cambiado muestra "Antes" tachado y "Ahora". "Volver a la fecha original" la deja como estaba |
| CA4, CA5 y CA6 | Celular de 360 px, letra al 200 %, solo teclado | Nada se corta, todo se usa con teclado y el foco se ve |
| CA7 | "Soy profesional de la salud" (usuario enfermera, clave demo2027; hora simulada 11-01-2027 09:00) y pestaña "Alertas" | "Necesita ayuda": PAC-063, PAC-067 (con etiqueta gris) y PAC-070. PAC-066 no aparece |
| Caso: le cambiaron la hora | En la portada, "Paciente: le cambiaron la hora de su intervención" (PAC-062, hora simulada 12-01-2027 09:00) | Aviso "Su intervención cambió de hora": el cambio oficial del desafío, del 14-01-2027 07:00 a las 09:30. Cada paso muestra "Antes" y la hora nueva (R2) |
| Caso: va atrasado | "Paciente: va atrasado a su intervención" (PAC-062, 14-01-2027 09:05, pasos anteriores hechos) | "Llegar al centro" (08:00) aparece como "⚠️ Atrasado" y puede avisar "¿Llegará más tarde de la hora?" |
| Caso: no ha llegado | "Profesional de la salud: paciente que no ha llegado" (11-01-2027 13:10) | En "Agenda de hoy", PAC-067 (debía llegar a las 12:30) aparece con el aviso para llamarlo. En "Alertas" aparece en "Prioridad alta: 30 minutos o más de atraso" |
| Caso: ayuno sin confirmar | "Profesional de la salud: pacientes sin confirmar el ayuno" (12-01-2027 06:00) | Abre en "Alertas": "Prioridad alta: ayuno sin confirmar" con PAC-061, PAC-066 y PAC-070 (ya pasó la hora de su "Última comida" y no la marcaron). La enfermera registra "Confirmó que está en ayuno", "No está en ayuno" (queda la consulta al médico en Observaciones) o "No se pudo contactar" |
| Extra: Supabase | Con la carpeta `extra-supabase/` activa y `datos-ejemplo.sql` cargado | Al pie dice "Demostración con datos compartidos". En enfermería: teléfonos y acompañantes ficticios, 3 pedidos de ayuda en "Ayuda" (PAC-062, PAC-068 y PAC-071), 2 avisos de atraso en "Agenda de hoy" (PAC-067 y PAC-069) y PAC-064 en "Reprogramadas". Si el paciente pide ayuda en su celular, la enfermera lo ve en su computador en unos 15 segundos |

Los datos de ejemplo de Supabase no marcan pasos ni tocan a PAC-061, así que no cambian CA1, CA2, CA3 ni CA7. Lo comprobé con una copia simulada de Supabase: CA1 y CA2 se ven con PAC-061, "Simular cambio de fecha" muestra CA3 (y "Volver a la fecha original" lo borra también de la tabla compartida) y la lista de CA7 sigue igual.

## 5. Supuestos

*[Revisar: confirmar cada supuesto con mi criterio.]*

- **Datos:** todos los datos son ficticios y las instrucciones son ejemplos, no indicaciones médicas reales (R8).
- **Hora:** las fechas de los datos no traen zona horaria; la app las lee como hora local del aparato (Chile).
- **Cálculo de horas:** `desfase_horas` negativo significa "antes de la intervención". La hora de cada paso es la hora de inicio más ese desfase (R1).
- **"Necesita ayuda" (R7):** entra quien tiene la intervención en menos de 24 horas y algún paso crítico sin marcar. Si la hora de la intervención ya pasó, no entra.
- **"Llegar al centro"** es crítico en los datos oficiales. Por eso sigue contando para R7 (PAC-067 en CA7), aunque en pantalla lleva una etiqueta gris porque se cumple el mismo día.
- **Paso marcado = paso hecho.** La app no puede comprobarlo; por eso enfermería verifica por teléfono los pasos clave.
- **Lo que no traen los datos no se inventa:** teléfonos, nombre del paciente, médicos, pabellón, agenda y RUT. El paciente escribe su teléfono y el de su acompañante. Los cupos para reprogramar son simulados (horarios de inicio que aparecen en los datos, de 07:00 a 14:00, de lunes a viernes, sin topes).
- **Avisos:** se ven dentro de la app; no se envían notificaciones reales (fuera de alcance).
- **Guardado:** lo que se marca queda en ese navegador. Entre aparatos solo se comparte con el extra de Supabase, y solo con datos ficticios.
- **Textos:** trato de "usted" en toda la app, sin cambiar los archivos oficiales (`textos_usted.json`). El texto del medicamento es más corto que el oficial, como diferencia consciente (sección 12.3).
- **Ingreso con clave:** es simulado; sin servidor no hay seguridad real (sección 13).

## 6. Decisiones de diseño

| Decisión | Por qué |
|---|---|
| Texto base de 18 px y medidas en `rem` | Si la persona agranda la letra, todo crece junto y nada se corta (R5). |
| Fondo blanco, texto casi negro y el morado institucional de UC CHRISTUS | Contraste muy por sobre el mínimo 4,5:1 de WCAG 2.1 AA (R6). Detalle de los colores en la sección 12.3 ("Colores institucionales y alto contraste"). |
| Cada estado dice su nombre: "Hecho", "Muy importante", "Antes / Ahora" | El significado no depende solo del color (R6). |
| Botones y casillas grandes (mínimo 48 px) | Más fáciles de tocar con poca precisión. |
| Foco amarillo y negro muy visible | Quien usa teclado siempre ve dónde está (CA5). |
| Al marcar un paso, un lector de pantalla lo anuncia | Para personas que usan lector de pantalla. |
| Frases cortas, trato de "usted", sin palabras técnicas | Español claro (R4). |
| Cambio de fecha: aviso arriba y cada paso con "Antes" tachado y "Ahora" | Se ve exactamente qué cambió (R3). |
| Enfermería: ve a quién llamar (paciente o acompañante, con su teléfono), la duda y qué pasos faltan; registra "Ya llamé" | El objetivo es llamar y ayudar (R7). Los datos oficiales no traen teléfonos, por eso los deja el paciente. |
| Arriba: "Su intervención es: …" con día y hora, y botón "¿Dónde es mi intervención?" | El paciente sabe de inmediato qué le harán, cuándo y dónde. |
| Enfermería: observaciones por paciente (botones rápidos "Consultar con el médico", "Volver a llamar…" y texto libre) | La enfermera deja registro de lo que falta hacer. |
| Enfermería en seis pestañas: "Agenda de hoy" (reloj con la hora actual; la enfermera marca "Ingresó" o "No se presentó" (con el motivo), y recibe una alerta verde "Un paciente llegó al centro" cuando el paciente avisa que llegó; **esto es un extra, el desafío no lo pide**), "Alertas" (lo clínico: medicamento sin suspender, ayuno y preparación de limpieza sin confirmar, atraso de 30 minutos o más, la lista "Necesita ayuda" de R7 y pasos vencidos, con ⚠️ y número de pacientes), "Próximas intervenciones" (por día y por hora), "Verificación de preparación" (llamada a los pacientes de mañana, con contador; **también es un extra: el desafío solo pide la lista "necesita ayuda" de R7**) "Reprogramadas" (intervenciones con fecha cambiada: antes, ahora, motivo y quién la cambió) y "Ayuda y dudas" (arriba, los pacientes o acompañantes que pidieron que les llamen, con 🔔 y número; abajo, las consultas al médico que faltan por resolver, de todos los pacientes, con su número). Separé "Alertas" de "Ayuda" para que lo que el paciente pide no se mezcle con lo que detecta la app. Si el paciente no llega, la alerta sube según los minutos de atraso (ver sección 12.2). En computador las tarjetas van en dos columnas; en celular, en una | La enfermera organiza su jornada por día y hora, no paciente por paciente, y no se le pasa un pedido de ayuda. El ingreso es simulado (no hay sistema real de admisión). Después de este extra decidí no agregar más funciones y enfocarme en lo obligatorio. Los datos no traen pabellón, así que no se muestra. |
| Enfermería (extra, idea mía): llamada del día antes a **todos** los pacientes que se intervienen mañana, en la pestaña "Verificación de preparación", con la lista de pasos (marcado: confirmar; sin marcar: recordar) y el botón "Llamada hecha y pasos verificados" (una sola llamada) | Una persona mayor puede marcar por error o olvidar un paso. No cambia el resumen "Necesita ayuda" (CA7). |
| Entrada de enfermería separada (`enfermeria.html`) | El paciente no ve la pantalla de enfermería. |
| Cada paso crítico explica, en tono amable: "Este paso es clave para que su cirugía se pueda hacer el día indicado." | El paciente entiende por qué importa sin asustarse. Primero escribí "su cirugía se puede suspender", pero sonaba a amenaza y lo cambié. |
| Fechas con día de la semana y año: "El martes 12 de enero de 2027, a las 08:30 horas" | Evita confusiones de fecha en una persona mayor. |
| Al ingresar el código se muestran "Sus datos" (N° de historia clínica, código, intervención, día y hora, lugar, acompañante) para que el paciente confirme que es su plan; después quedan en "Ver mis datos" | Solo se muestran los datos que traen los archivos; no se inventa RUT, nombre ni fecha de nacimiento. Para proteger estos datos agregué un ingreso con clave simulado (sección 13, "Seguridad"); uno real necesita un servidor (fuera de alcance). |
| Pasos críticos marcados "Muy importante"; si a menos de 24 h siguen sin marcar, **al mismo tiempo** el paciente ve un aviso con botón "Pedir ayuda" y la enfermera recibe un aviso 🔔 arriba de su pantalla, un contador en su entrada y el detalle de qué paso falta y cuántas horas quedan | Lo más grave (ayuno, medicamento) no puede pasar desapercibido para ninguno de los dos (R7). |
| Frase "En este proceso, usted cuenta con nuestro apoyo" junto al botón de ayuda | Un adulto mayor puede sentir miedo o vergüenza de preguntar; la app le recuerda que tiene apoyo. Primero usé "no está solo ni sola"; después la cambié por una frase neutra, sin doble género. |
| Al marcar un paso: 👏 "¡Bien hecho! Está más cerca de su cirugía. Su equipo le espera." con una animación suave | Idea mía para dar ánimo. Es un mensaje de apoyo, no puntos ni premios como en Primer Paso, mi app anterior. No parpadea, no bloquea la pantalla, se apaga si el teléfono pide "reducir movimiento" y el lector de pantalla lo lee. |
| Cada paso tiene un ícono (💊 medicamento, 📄 documentos, 🧼 ducha, 🍽️ comida…) y una frase corta "¿Por qué es importante?" | Se reconoce el paso de un vistazo y se entiende para qué sirve. Los íconos son decorativos: el lector de pantalla los salta. Las frases son de **ejemplo** (archivo `detalles_pasos.json`, creado por mí) y las debe validar el equipo clínico. |
| "¿Cómo lo hago?" desplegable: lista de documentos y un campo para anotar el nombre del medicamento que le indicó su médico | Los datos oficiales no dicen qué medicamento ni qué jabón; no los inventé. El paciente anota el suyo. |
| Al pedir ayuda elige "a mí" o "a mi acompañante" y puede escribir su duda | La enfermera llama a la persona correcta y ya sabe qué preguntar. |
| El paciente puede dejar nombre, parentesco y teléfono de su acompañante | Enfermería sabe a quién llamar. |
| Botón rojo "Tengo una duda o necesito ayuda" en el inicio | Un adulto mayor con dudas no debe quedarse solo; la enfermera ve "Pidió que le llamen". |

## 7. Alternativas que descarté

- **Hacer tres apps separadas** (paciente, acompañante, enfermera): más trabajo y datos que se pueden desordenar.
- **Notificaciones reales** (push o SMS): están fuera del alcance del desafío.
- **Mostrar el plan como lista desde el inicio**: obliga al adulto mayor a buscar cuál le toca.
- **Mostrar los pasos como "X horas antes"**: obliga a calcular.
- **Chat con enfermería dentro de la app**: un adulto mayor que no se maneja con el celular prefiere llamar o que lo llamen.
- **Solo un archivo HTML**, como mis apps anteriores: lo separé en `index.html`, `estilos.css`, `logica.js` y `app.js` para poder probar los cálculos por separado y explicarlo mejor.

## 8. Cómo cumple las reglas de negocio

| Regla | Cómo se cumple | Evidencia |
|---|---|---|
| R1 | Cada paso tiene `desfase_horas`; `logica.js` resta esas horas a la hora de la cirugía y muestra fecha y hora exactas | Pruebas CA1 y CA2 |
| R2 | El inicio muestra primero el siguiente paso sin marcar, con fecha y hora, y debajo el avance "X de Y pasos listos" | Captura `capturas/paciente/05-siguiente-paso.png` |
| R3 | "Simular cambio de fecha" recalcula todo; cada paso cambiado muestra "Antes" tachado y "Ahora" | Prueba CA3, captura `capturas/paciente/10-plan-antes-y-ahora.png` |
| R4 | Frases cortas, trato de "usted", sin palabras técnicas; los pasos críticos explican por qué importan | Revisión de textos |
| R5 | Medidas en `rem`, sin anchos fijos | 360 px con texto al 200 %: sin desplazamiento horizontal en ninguna pantalla del paciente ni en las 7 pestañas de enfermería |
| R6 | Todo es botón, enlace o casilla real; foco visible de 4 px; cada estado tiene texto ("✔ Hecho", "Muy importante", "Antes / Ahora") | axe-core WCAG 2.1 AA: 0 errores; recorrido con teclado |
| R7 | `critico: true` en los datos; a menos de 24 h con un crítico sin marcar, la persona aparece en "Necesita ayuda". La regla está tal cual en `logica.js` (`necesitaAyuda`). En pantalla, quien solo no ha marcado "Llegar al centro" aparece con etiqueta gris, no urgente (ver sección 12.2) | Prueba CA7, captura `capturas/enfermeria/04-alertas-ca7-necesita-ayuda.png` |
| Extra N°231 | La dirección del centro se arma con los códigos de `establecimiento.json` traducidos con las listas oficiales de `codigos_n231/`: "Avenida Ficticia 1234, Providencia, Región Metropolitana de Santiago". La especialidad del procedimiento también sale de la lista N°231 | Captura `capturas/paciente/03b-donde-es-mi-intervencion.png` |
| R8 | Lee JSON locales (o su copia `respaldo.js`); sin servidor propio. Aviso visible en todas las pantallas: "Datos e instrucciones de ejemplo. No son indicaciones médicas reales." | Abierta con doble clic: funciona |

## 9. Lo que decidí con mi propio criterio en lo obligatorio

*[Revisar y reescribir con mis palabras: por qué tomé cada decisión.]*


- Una sola app con tres vistas (paciente, acompañante y enfermera). En una sola aplicación puedo manejar todos los datos, pero con distintas versiones: los datos que ingresa el paciente los ve enfermería y también el acompañante. Está centrada en el paciente, con la opción de ver y compartir la información con el acompañante, y la enfermera tiene una central con todos los pacientes que piden ayuda o que tienen dudas sobre los pasos de su intervención.
- Paciente en celular; enfermería en computador, adaptable a celular.
- Zoom al 200 % pensando en personas con muy poca visión.
- Trato de "usted" en toda la app, también en los textos oficiales, porque mantiene el respeto con el paciente: a muchos adultos mayores no les gusta que los tuteen. Es una línea de respeto, bastante neutral. Igual que la frase "usted cuenta con nuestro apoyo", busca que el paciente se sienta acompañado aunque sea una aplicación.
- Pasos muy importantes explicados en positivo ("clave para que su intervención se pueda hacer el día indicado") en vez de asustar. También es para que el paciente se sienta acompañado y no solo, y reciba un refuerzo positivo.
- Aviso a la enfermera **al mismo tiempo** que el paciente ve que le falta un paso importante. Es para evitar retrasos. No tiene sentido que a la enfermera le llegue, el mismo día de la cirugía, el aviso de que el paciente no suspendió el medicamento hace 4 días. Tiene que ser una notificación real y a tiempo, para que ella pueda intervenir, evitar la suspensión de la cirugía y brindar la ayuda de forma oportuna, asegurando el acceso, la oportunidad y la atención del paciente en su procedimiento. La idea es que el paciente no llegue mal preparado y que por eso no se suspendan las cirugías. Por eso agregué, como extra, la lista "Pasos muy importantes vencidos sin marcar": enfermería ve el aviso apenas pasa la hora del paso (por ejemplo, suspender el medicamento 7 días antes), y no recién a menos de 24 horas. La lista "Necesita ayuda" que pide R7 no cambia.
- La palabra "intervención", más genérica que "cirugía", porque no todos los procedimientos son cirugías. También el día de la semana y el año en las fechas, y "08:30 horas".
- Recálculo automático cuando cambia la fecha (R3), mostrando la hora anterior y la nueva. Lo prioricé porque a muchos adultos mayores les cuesta recalcular tiempos o se pueden confundir. Por ejemplo, si la cirugía se atrasa un día, el ayuno debe empezar al día siguiente y a otra hora, y la ducha con jabón también cambia de hora. Así el paciente identifica qué debe hacer realmente pese a los cambios, y la enfermera puede verificarlo.
- El código se acepta con mayúsculas o minúsculas, con o sin guion. Lo decidí porque al momento de escribir, a un adulto mayor se le puede complicar poner el texto en mayúscula o minúscula; así la app identifica ambos usos.
- **"Llegar al centro" en gris dentro de "Necesita ayuda" (R7).** Lo cambié respecto a cómo lo plantean las reglas del desafío, porque marcar como que necesita ayuda a alguien que no ha llegado al centro, pero que tiene su cirugía en 12 horas, es ruido visual para la enfermera o para la persona que está atendiendo. Lo que nos importa en ese contexto es que el paciente cumpla con la hora de llegada a admisión; por eso puse además las alertas de atraso (de 10 minutos, de 30 minutos y de más de 1 hora). Ese paso se confirma el mismo día, así que no tiene lógica marcarlo como que necesita ayuda si le faltan 8 horas para llegar, ni ponerlo en la priorización de alertas. Por eso quedó en gris. Lo prioritario es suspender el medicamento, el ayuno y la preparación de limpieza; igual, esas prioridades las debería definir el equipo clínico. *(La regla R7 sigue igual en `logica.js` y en pantalla PAC-067 sí aparece, con la etiqueta gris, así que CA7 se cumple; ver sección 12.2.)*

**Dónde puse el límite:** después del ingreso a admisión decidí no agregar más funciones y enfocarme en lo obligatorio. Después hice excepciones pensadas: el aviso de pasos muy importantes vencidos, las mejoras de la revisión de toda la app (D "Escuchar" y E "Buscar" como extras) y la llegada al centro con atrasos y teléfonos, y el ingreso con clave simulado. Están explicadas en la sección 12 y reunidas en la sección 3. *[Revisar: esta última frase la redactó la IA]*

## 10. Cómo validé los casos límite y probé el flujo

### 10.1 Casos límite revisados

| Caso límite | Cómo lo validé | Resultado |
|---|---|---|
| Paso a medianoche o de madrugada | CA1: la última comida de PAC-061 queda a las 00:30 del día de la intervención. PAC-064 tiene un paso a las 03:30 | Prueba automática pasa; en pantalla se ve "🌙 Puede marcarlo antes, al acostarse", sin cambiar la hora de R1 |
| Cambio de fecha | CA3: PAC-061 pasa al 13-01-2027 10:00 | Se recalculan todos los pasos y se ven "Antes" y "Ahora"; "Deshacer" vuelve a la fecha original |
| Justo en el límite de 24 horas | CA7: PAC-066 tiene la intervención en 25 horas | No aparece en "Necesita ayuda"; PAC-063, PAC-067 y PAC-070 sí |
| Paciente que solo debe "Llegar al centro" | PAC-067 en CA7 | Aparece en la lista, con etiqueta gris porque se marca el mismo día |
| Medicamento: suspendido a tiempo o tarde | Recorrido del medicamento en Alertas | Si cumple, se mantiene la fecha y se marca el paso; si no cumple, la app calcula desde cuándo puede ser la intervención y propone un cupo que no tope con otro paciente |
| Atraso al llegar | Umbrales de 10, 30 y 60 minutos | Menos de 10 minutos: nada; 10 a 29: leve; 30 a 59: llamar; 60 o más: prioridad alta. Si el paciente avisó que llegaría tarde, ese tiempo se descuenta |
| Código mal escrito | Mayúsculas o minúsculas, con o sin guion, solo los números (061) o el código de cirugía completo | Se reconoce el paciente |
| El mismo número en dos códigos | Paciente de prueba PAC-4821 y código de cirugía CIR-4821 (de PAC-061); escribir "4821" | Abre PAC-4821. Antes abría a PAC-061: se veía el plan de otra persona (arreglado, decisión 122) |
| Dato dañado o fila falsa en la base compartida | Texto donde se espera un objeto, listas, código HTML y filas con otra forma, en todas las claves | La pantalla ya no queda en blanco: el dato se ignora. Ningún código inyectado se ejecuta (4 pantallas del paciente y 6 pestañas de enfermería) |
| Muchos pacientes (uso de un hospital) | 1000 y 3000 pacientes ficticios repartidos en un año | Enfermería abre en 0,2 s y cambia de pestaña en 0,1 s (antes: 15 s y 4,5 s con 1000) |
| Sin internet con la base compartida | Marcar un paso con la conexión cortada y volver a conectar | El cambio queda pendiente, se avisa al pie y se envía al volver la conexión; no se pierde |
| Pantalla abierta mucho rato | Reloj del navegador adelantado 2 horas sin tocar nada | El recordatorio pasa solo de "es en menos de 3 horas" a "Atrasado" |
| Cambio de hora (horario de verano) | Zona horaria de Chile, intervención el 5-04-2027 a las 08:30 | Un paso "48 horas antes" queda a las 09:30 (y en septiembre, a las 07:30). No lo cambié: ver sección 13 |
| Teléfono mal escrito | Menos o más números, fijo escrito como celular | La app avisa y no guarda |
| Clave del paciente | Menos de 4 números, dos claves distintas, 5 errores seguidos | Avisa el error; tras 5 errores pide esperar 30 segundos |
| Pantalla chica y letra grande | 360 px con texto al 200 % (CA4) | Sin desplazamiento horizontal en ninguna pantalla |
| Solo teclado y accesibilidad | CA5 y CA6 (axe-core, WCAG 2.1 AA) | Todo se usa con teclado, el foco se ve y hay 0 errores |
| Sin internet o con doble clic | R8 | Funciona: los datos también están en `respaldo.js` |
| Base de datos extra apagada o sin internet | `extra-supabase/` vacío o sin conexión | La app funciona igual y lo dice al pie |


### 10.2 Pruebas automáticas y revisión de interfaz

**Pruebas automáticas con los archivos oficiales** (`node pruebas.test.js`): 14 de 14 pasan. El resultado esperado se lee directamente de `datos/ejemplos_aceptacion.json`.

| Criterio | Qué se prueba | Resultado |
|---|---|---|
| CA1 | PAC-061, cirugía 12-01-2027 08:30, S4 última comida → 2027-01-12T00:30 ("Desde las 00:30 del 12 de enero de 2027") | Pasa |
| CA2 | S5 llegar al centro → 2027-01-12T06:30 | Pasa |
| CA3 | Cambio de PAC-061 a 13-01-2027 10:00 → S4 y S5 muestran antes y después esperados | Pasa |
| CA7 | 11-01-2027 09:00, lista de la enfermera → PAC-063, PAC-067 y PAC-070; PAC-066 no aparece | La regla (`logica.necesitaAyuda`) da exactamente esos tres: la prueba pasa. En pantalla también aparecen los tres. PAC-067 entra solo por "Llegar al centro", así que lleva una etiqueta gris "Solo falta llegar al centro (se marca el mismo día, a las 12:30 horas)", sin alerta roja (ver sección 12.2) |

**Revisión de interfaz** con navegador automático (Playwright) y axe-core (reglas WCAG 2.1 A y AA), en todas las pantallas del paciente y las 7 pestañas de enfermería:

| Criterio | Prueba | Resultado |
|---|---|---|
| CA4 | 360 px con texto al 200 %: ¿hay desplazamiento horizontal? | No hay |
| CA6 | axe-core en todas las pantallas, en celular, celular con texto al 200 % y escritorio | 0 errores |
| Sin conexión | Cargar una vez, cortar internet y recargar | Funciona |
| CA5 | Solo teclado: escribir el código, crear la clave, llegar a "Ya lo hice" y marcarlo | Funciona; el foco se ve (borde de 4 px). *[pendiente: probarlo yo a mano y grabarlo]* |

**Lo que corregí gracias a las pruebas:** con el texto al 200 % las palabras se cortaban por la mitad ("Enfermerí-a") y la lista del plan se salía de la pantalla. Ajusté los márgenes y el tamaño del título.

Con los archivos oficiales del desafío y `ejemplos_aceptacion.json`: 14 de 14 pruebas pasan.

**Revisión final (18-12-2026), después de todos los cambios:** axe-core sin errores en todas las pantallas del paciente (código, bienvenida, siguiente paso, plan, acompañante, ayuda, cambio de fecha, intervención reprogramada y día de la intervención) y en las 6 pestañas de enfermería, en celular de 360 px, celular con texto al 200 % y computador; sin desplazamiento horizontal. CA1, CA2 y CA3 se ven bien en pantalla, CA5 funciona solo con teclado, la app abre con doble clic y funciona sin conexión. CA7: la regla y la pantalla dan PAC-063, PAC-067 y PAC-070; PAC-067 con etiqueta gris porque solo le falta llegar al centro (ver sección 12).
**Prueba del ingreso con clave (18-12-2026):** crear la clave (con errores: menos de 4 números y claves distintas), entrar, cambiarla, cerrar sesión, volver a entrar, clave equivocada, espera de 30 segundos tras 5 errores, "¿Olvidó su clave?", ingreso de enfermería con clave mala y buena, cerrar sesión, y que funcione abriendo con doble clic. axe-core sin errores en celular, celular al 200 %, computador y alto contraste. CA7 se sigue viendo igual después de entrar.
*[pendiente: prueba con una persona mayor real y qué cambié después]*

**Capturas:** *(no están en este repositorio público; se entregan en la plataforma del desafío)*. En `capturas/paciente/` está cada pantalla del paciente como se ve en un teléfono (360 × 740 px, una imagen por pantalla, del 01 al 16; la 02b es "Cree su clave"). En `capturas/enfermeria/` están las de enfermería en **modo escritorio** (computador de 1440 px de ancho), porque enfermería trabaja en el computador: una imagen por pantalla, del 01 (ingreso) al 17 (dudas pendientes), con la hora simulada de cada caso; la 13, la 14 y la 15 muestran las prioridades altas de ayuno, atraso y preparación de limpieza. La 18 muestra las dos vistas al mismo tiempo: enfermería confirma el ayuno por teléfono y el paciente lo ve en su celular. En `capturas/historias/` hay cuatro historias cortas, con capturas pequeñas paso a paso (el paciente en el celular y enfermería en vista de computador, 1366 px de ancho): el paciente avisa que llegará tarde, va atrasado y la enfermera lo llama, llega al centro y enfermería recibe la alerta, y una duda hasta que se resuelve. En `capturas/paciente-extra/` hay pantallas sueltas del paciente (alto contraste, enviar el plan por mensaje, paso atrasado). En `capturas/mejoras/` hay nueve comparaciones de antes y después de las mejoras de las decisiones 165 a 176, cada una con su explicación. En `capturas/anteriores/` quedan las de versiones anteriores, como registro de cómo fue cambiando la app.

### 10.3 Recorridos completos y mi propia revisión

**Recorridos automáticos (navegador automático Playwright):** además de las pruebas de CA1 a CA7, la IA armó recorridos completos que se repiten en cada cambio: el paciente entra, crea su clave, marca un paso y pide ayuda, y la enfermera lo ve en su pestaña "Ayuda"; el recorrido del medicamento (cumple y no cumple, con reprogramación); la llegada con atrasos; el ingreso con clave; y los datos compartidos con una copia simulada de Supabase.

**Mi propia revisión:** recorrí la app como paciente y como enfermera, en el celular y en el computador, pantalla por pantalla. Ahí encontré la mayoría de los cambios de la sección 12 (por ejemplo, que el pedido de ayuda no aparecía en enfermería). *[pendiente: prueba con una persona mayor real y qué cambié después]*

**Prueba en un teléfono real (21-12-2026):** con el enlace publicado en GitHub Pages, probé en mi propio teléfono el botón "Enviar mi plan por WhatsApp": abre WhatsApp con el plan ya escrito y el mensaje se envía. El mensaje llegó con el aviso "ESTO ES UNA PRUEBA", los pasos que faltaban con las horas del cambio (intervención el 14-01-2027 a las 09:30, llegada a las 08:00) y el enlace al plan. Es una prueba mía con datos inventados, no una prueba con una persona mayor. Captura: `capturas/pruebas-kathy/01-whatsapp-plan-enviado.png`. Después mandé otro plan, que llegó con los 7 pasos que faltaban (captura `capturas/pruebas-kathy/05-whatsapp-plan-enviado-v28.png`). Esas dos pruebas son de la versión publicada en ese momento (guia-v28), que mandaba solo los pasos que faltan; todavía no tienen el aviso del cambio de hora ni cada paso con "✔ Realizado" u "○ Pendiente" (decisiones 158 y 159). El 21-12-2026 a las 23:03 la repetí con la versión guia-v36: el mensaje llegó con "⚠️ CAMBIÓ LA HORA DE MI INTERVENCIÓN. Ahora… Antes…", "1 de 8 pasos realizados" y los 8 pasos con ✔ Realizado u ○ Pendiente (captura `capturas/pruebas-kathy/09-v36-whatsapp-plan-completo.jpg`). En la misma prueba grabé el zoom de Chrome entre 192 % y 241 %: el texto se reacomoda en una columna, sin cortarse (`capturas/pruebas-kathy/10-v36-video-zoom-200.mp4`).

## 11. Herramientas de IA que usé y qué corregí manualmente

**Herramientas:** Claude (Anthropic), en conversación, para escribir el código, el README y el registro de decisiones. Las pruebas usan herramientas que preparó y corrió la IA: Node.js (`pruebas.test.js`), Playwright (navegador automático) y axe-core (accesibilidad). Para publicar uso GitHub Pages, y como extra, Supabase.

Usé Claude durante todo el desafío. Si bien no sé programar propiamente tal, la inteligencia artificial escribió todo el código basada en los prompts que le di. La decisión de incluir o excluir cosas, y qué priorizar, fue netamente mía. El código en sí no lo escribí yo: lo escribió la IA, y eso es algo que sé que tengo que aprender. Pero logré identificar la necesidad y resolver el problema: que los pacientes lleguen bien preparados y se evite la suspensión de las cirugías o procedimientos. Le di a la IA las directrices generales para que escribiera el código centrándose en los problemas. Por ejemplo, le dije que tenía que ser una aplicación con 3 vistas, centrada en el paciente, con la opción de ver al acompañante y de compartirle la información, y que la enfermera tuviera una vista con los pedidos de ayuda, como una central de todos los pacientes que piden ayuda o tienen dudas sobre los pasos de su intervención.

**Tiempo dedicado (aproximado):** unas 8 horas en las dos primeras sesiones de trabajo e iteración con la IA, en dos sesiones (hora de Chile): el martes 16-12-2026, de 22:28 a 23:40 (cerca de 1 hora y 10 minutos, para elegir el problema y revisar mi app anterior), y desde el miércoles 17-12-2026 a las 17:29 hasta la madrugada del jueves 18-12-2026 (cerca de 7 horas, para construir y mejorar la app, con 89 decisiones anotadas en `registro-decisiones.md`). Después seguí el jueves 18-12-2026 en la tarde y la noche (ingreso con clave, extras y Supabase), hasta llegar a 115 decisiones. *[Revisar: sumar el tiempo de esa sesión.]* Lo calculé con la hora de los mensajes. No incluye el tiempo fuera del chat, como leer el enunciado o descargar los archivos, ni lo que aprendí antes con mi app anterior.

**Resumen de mis prompts (en orden):**
1. **Elegir y entender el problema:** confirmé el Problema 4 y le pasé el enunciado con las reglas R1 a R8 y los criterios CA1 a CA7, recalcando que debía cumplirlos.
2. **Definir la app:** una sola aplicación con vistas para paciente, acompañante y enfermera; formato de celular; zoom hasta 200 % sin perder lo esencial; lenguaje amigable para adultos mayores; que funcione sin conexión.
3. **Pantalla principal:** el siguiente paso con fecha, hora y avance total; identificar los pasos críticos y explicar por qué importan, en un tono amable y no alarmante.
4. **Acompañar al paciente:** "usted cuenta con nuestro apoyo", botón para pedir ayuda (elegir a quién llamar y escribir la duda), aplauso al marcar un paso, íconos y "¿Por qué es importante?".
5. **Datos:** subí los archivos oficiales y el logo; pedí la dirección según la Norma Técnica N°231, el nombre de la intervención, los datos del paciente y del acompañante (nombre, parentesco y teléfono), y trato de "usted" en toda la app.
6. **Enfermería:** aviso al mismo tiempo que el paciente, observaciones, llamada del día antes para verificar los pasos, entrada separada del paciente, agenda por día y hora en pestañas, pantalla para computador, ingreso a admisión y aviso de pasos vencidos.
7. **Revisar:** le pedí revisar si cumplía los criterios de aceptación, qué le faltaba y qué corregir, y ver la app en celular y en computador.

**Qué corregí manualmente.** No corregí el código a mano: lo escribió la IA. Lo que hice fue revisar el resultado en pantalla, encontrar errores o cosas que no servían para un adulto mayor o para la enfermera, y pedir que se cambiaran. Esto es lo que corregí o decidí distinto a lo que me propuso:
- El aviso de pasos críticos sonaba alarmante: pedí un lenguaje más amigable.
- Al probar el ingreso, vi que no reconocía minúsculas: pedí que aceptara mayúsculas y minúsculas.
- Pedí "intervención" en vez de "cirugía", el año en las fechas y "08:30 horas".
- Pedí que el paciente no viera la entrada de enfermería.
- Reorganicé enfermería por día y hora en vez de por paciente, en pestañas, y achiqué la pantalla para computador.
- **Errores que encontré al probar:** el pedido de ayuda del paciente no aparecía en la vista de enfermería (se borraba al volver a la portada); "¿Dónde es mi intervención?" no hacía nada la primera vez; el botón del paso no se veía sin bajar en el celular.
- **Recorrido del medicamento:** sentía que le faltaba algo. Pedí que primero se registre quién respondió, si lo suspendió y desde cuándo, y recién después reprogramar.
- **Llegada al centro:** para la enfermera era ruido verla antes de la hora. Pedí alertas según los minutos de atraso, "Ya llegó (lo confirmé por teléfono)" y "No se presentó" con el motivo.
- **CA7:** primero saqué "Llegar al centro" de "Necesita ayuda", pero eso dejaba la pantalla sin cumplir CA7. Al final elegí mostrar a PAC-067 con una etiqueta gris.
- **Textos:** acorté el texto del medicamento, pedí palabras neutras sin doble género y saqué la etiqueta "Hacer / No hacer / Llevar", que parecía un botón.
- **Avisos y tarjetas:** el aviso de enfermería era demasiado largo y la tarjeta del medicamento tenía mucho texto: pedí hacerlos más cortos.
- **Datos de ejemplo:** la IA reprogramó a PAC-061, pero lo cambié a PAC-064 para que la demostración siga mostrando los criterios obligatorios.
- Me di cuenta de que algunas funciones (verificación del día antes, ingreso a admisión) no las pedía el desafío: las dejé como extras declarados y decidí no agregar más.

**Redacción de este README.** El borrador de este documento lo redactó la IA a partir de la información que yo le entregué durante el desarrollo. Mi trabajo consistió en revisarlo de forma continua: aclarar y precisar conceptos, decidir qué contenido incluir y cuál descartar, corregir lo que no reflejaba fielmente mis decisiones y redactar con mis propias palabras la justificación de cada una, así como la sección sobre mi experiencia como enfermera. Además, solicité a la IA que mantuviera un registro de cada decisión que fui tomando (`registro-decisiones.md`), con lo que propuso, lo que elegí y lo que descarté.

**Lo que propuso la IA y yo acepté:** separar los cálculos de horas para probarlos con pruebas automáticas, una copia de los datos para que la app abra con doble clic, separar la lista oficial de CA7 de los pacientes de la demostración, y revisar la accesibilidad con axe. También me recomendó, con un "comité" de puntos de vista, cerrar las funciones y enfocarme en lo obligatorio. Ese comité es una instrucción que yo había creado antes en mis preferencias de Claude: le pido que, ante decisiones importantes, opinen varios asesores con miradas distintas (ejecución, riesgo, oportunidad, impacto en el usuario y números) y que después entregue una recomendación en conjunto.

**Cómo comprobé que funciona:** con los criterios CA1 a CA7, las pruebas automáticas (14 de 14) y revisando yo misma las capturas y las versiones interactivas en celular y computador.

El detalle de cada decisión, con lo que propuso la IA y lo que decidí yo, está en `registro-decisiones.md`.

## 12. Proceso de iteración, por orden de relevancia

*Aquí resumo cómo fue cambiando la app después de la primera versión, ordenado por importancia para el diseño y no por fecha. Las letras A a G son mejoras que propuso la IA al revisar toda la app y que yo elegí; lo demás lo pedí yo al probarla como paciente y como enfermera. "Extra" significa que el desafío no lo pide. La única diferencia consciente con los criterios del desafío es el texto del medicamento (CA1). La lista completa de lo que agregué y no pide el desafío, con el porqué de cada cosa, está en la sección 3. El detalle de cada cambio, con su fecha, está en `registro-decisiones.md`.*

### 12.1 Lo que puede suspender una intervención (enfermería)

- **Prioridad alta antes de las 24 horas (extra).** Si el paciente debía suspender el medicamento el 7 de enero y no lo marcó, no sirve que enfermería se entere el 10, cuando faltan menos de 24 horas: ya no se cumple el tiempo de suspensión. Por eso, apenas pasa la hora del paso, salen primero en el aviso 🔔 y en "Alertas", en este orden: **medicamento sin suspender** (con los días que lleva vencido), **ayuno sin confirmar** (sin ayuno no hay intervención) y **preparación de limpieza sin confirmar** (en los datos solo la tiene PAC-062). Cada tarjeta muestra en tres líneas cortas quién es y cuándo es su intervención, desde cuándo debía hacerlo y a quién llamar. La regla R7 y la lista de CA7 no cambian: solo se ordena lo que ya estaba.
- **Confirmar por teléfono con fecha y hora (medicamento y ayuno; decisiones 92 y 175).** En la llamada, la enfermera registra en orden: 1) quién respondió (el paciente o el acompañante, y si es el acompañante puede anotar o corregir su nombre, parentesco y teléfono); 2) si lo suspendió o si está en ayuno; 3) desde qué día y hora. Si **cumple**, el paso queda marcado por enfermería y la agenda dice, por ejemplo, "✔ Medicamento confirmado por Rosa (hija), acompañante, a las 10:00" o "✔ Ayuno confirmado por…". Si **no cumple** el ayuno, queda "No cumple el ayuno" con quién respondió y desde cuándo, y la consulta al médico en Observaciones. Si no cumple el medicamento, la app dice cuánto tarde fue y desde cuándo puede ser la intervención, y recién ahí propone una nueva fecha. En la preparación de limpieza los botones son "Confirmó que la tomó", "No la tomó" y "No se pudo contactar". **Por qué:** primero hay que saber qué pasó y desde cuándo; no basta con saber que está en ayuno o que suspendió el medicamento.
- **Reprogramar por medicamento (solo enfermería, extra).** La app suma las horas de suspensión que indica el paso en los datos (por ejemplo, cataratas 72 horas; vesícula 168 horas) y busca el primer cupo libre. **Los cupos son simulados:** los datos no traen la agenda de pabellón, así que uso los horarios de inicio de los datos (07:00 a 14:00), de lunes a viernes, sin topar con otro paciente; también se puede "Proponer otro día y hora", y la app revisa que cumpla. Se guarda como un cambio de fecha (R3), se recalculan todos los pasos y la nueva fecha queda **pendiente de confirmar**: el paciente toca "Sí, confirmo la nueva fecha" o "No puedo ese día", o la enfermera lo registra; si no acepta, se abre "Consultar con el médico". Se puede deshacer. La pestaña **"Reprogramadas"** muestra ahora y antes (tachado), el motivo, quién la cambió, cuántos pasos cambiaron, los teléfonos y "Agregar el motivo del médico", para ver por qué se cambió cada intervención y estar atenta a que no se repita.
- **Llegada al centro según los minutos de atraso (decisiones 85, 170 y 173).** En vez de "No se presentó", la alerta sube según el atraso desde la hora de llegada: menos de 10 minutos, nada; de 10 a 29, "Atraso leve" en amarillo; **30 minutos o más, prioridad alta**, todos en un solo grupo: "Llame para confirmar si viene o no viene, y avise al equipo de enfermería". Si el paciente avisó desde la guía que llegaría más tarde, ese tiempo se descuenta. Con la alerta aparecen los teléfonos y los botones "Viene en camino" y "Ya llegó (lo confirmé por teléfono)". Cuando el paciente toca "Ya llegué al centro", enfermería recibe una alerta verde propia con la hora y el botón "Ingresó". "No se presentó" pide el motivo (no contestó, se enfermó, no suspendió el medicamento, decidió no operarse, problema de traslado u otro). **Por qué:** desde los 30 minutos ya es un problema, porque implica retrasar los pabellones y al médico, y toda la distribución se vuelve más caótica; la enfermera debe llamar y confirmar si viene o no viene.
- **"Llegar al centro" en "Necesita ayuda", con etiqueta gris (cumple CA7).** CA7 pide que el 11-01-2027 a las 09:00 la lista muestre a PAC-063, PAC-067 y PAC-070. PAC-067 entra solo porque todavía no marca "Llegar al centro", un paso que se cumple el mismo día; para la enfermera es ruido si se ve igual que un paso urgente. Primero decidí no mostrarlo, pero la pantalla quedaba con 2 pacientes en vez de 3. Al final lo muestro con una etiqueta gris ("Solo falta llegar al centro…"), sin rojo, y una nota que dice que no es urgente. Así se cumple CA7 y se respeta mi criterio; si no llega a su hora, mandan las alertas de atraso.

### 12.2 Enfermería: ver lo urgente sin buscar

- **Seis pestañas y un solo aviso arriba (G).** Agenda de hoy, Alertas ⚠️ (lo clínico), Próximas intervenciones, Verificación de preparación, Reprogramadas y "Ayuda y dudas" 🔔. Separé Alertas de Ayuda para que lo que pide el paciente no se mezcle con lo que detecta la app. El aviso 🔔 de arriba era demasiado largo: ahora tiene una línea por tipo (por ejemplo, "8 pacientes no han suspendido el medicamento (PAC-070, …)") con un botón a la pestaña donde están el detalle y los teléfonos.
- **Verificación de preparación (llamada del día antes, extra; F).** Cada paciente de mañana muestra los pasos clave que no ha marcado (medicamento, preparación de limpieza, última comida y ducha con jabón especial) y, si el acompañante no tiene teléfono, "Acompañante sin confirmar", con un formulario para tomar sus datos ahí mismo. La lista completa de pasos queda plegada. No cambia qué pasos son "muy importantes" en los datos, así que R7 y CA7 siguen igual.
- **Consultas al médico que no se pierden.** "Consultar con el médico" pide qué consultar y con quién (los datos no traen médicos, así que se escribe a mano); queda **Pendiente** hasta que la enfermera marca a quién le avisó la respuesta. En "Ayuda y dudas" están juntas todas las dudas pendientes de todos los pacientes, con un número en la pestaña. **Por qué:** una duda anotada no sirve si nadie sabe si ya se respondió.
- **Llamar sin buscar.** En la Agenda de hoy y en cada alerta están los teléfonos del paciente y del acompañante. Los datos oficiales no traen teléfonos: aparecen solo si los escribieron en la guía; si no, dice "sin teléfono registrado". Cada llamada se puede registrar como "Contestó" o "No se pudo contactar al paciente ni al acompañante", con la hora; si no contestó, sigue en el aviso.
- **Buscar un paciente por su código (E; decisión 142).** Solo con el código del paciente (PAC-063 o 063), no con el de cirugía. **Por qué:** en los pedidos de ayuda puedo buscar a un paciente y ver qué le falta, y si alguien llama a recepción preguntando "¿y cuándo es mi cirugía?", le pido su código, lo busco y le doy la explicación.
- **Las dos vistas se retroalimentan (simulado).** Cuando enfermería marca un paso o reprograma, el paciente ve arriba "Enfermería actualizó su plan" y, en "Pasos", "✔ Lo marcó enfermería: …". Funciona en el mismo navegador y, con el extra Supabase, entre el celular y el computador (captura `capturas/enfermeria/18-dos-vistas-se-retroalimentan.png`).
- **Orden visual y sesión.** El nombre de la app es el título más grande y cada nivel de título es un poco más chico. Enfermería entra con usuario y clave (simulado, extra) y tiene "Finalizar sesión" bien a la vista.

### 12.3 Pensada para una persona mayor (vista del paciente)

- **Explica cómo se usa (decisiones 185 y 189).** Al entrar aparece una pantalla completa, "Cómo se usa esta guía", que dice en tres frases cortas qué va a ver y qué tiene que hacer: "Aquí verá, uno por uno, los pasos para prepararse para su intervención", "Cuando haga un paso, toque «Ya lo hice» y le mostraremos el siguiente" y "Si tiene dudas, toque «Pedir ayuda»". Se pasa con "Entendido, ver mi plan" y se puede volver a abrir desde Inicio. También compacté el encabezado (menú en una fila cuando cabe, botones de 44 px) y quité "(fecha y hora simuladas…)" (decisiones 187 y 188), para que la fecha del paso siga en la primera pantalla.
- **"Su siguiente paso" en la primera pantalla (A).** En un celular de 360 × 740 px, "Ya lo hice" quedaba a 1.548 px; ahora queda a 654 px, sin bajar. Lo logré con un encabezado más chico, el orden cuándo, título, qué hacer, "Ya lo hice", y "¿Por qué es importante?" plegado. Las fechas muestran el año ("Desde las 08:30 del 5 de enero de 2027") y bajo el saludo dice la fecha y la hora de hoy, para que el paciente se ubique. Si un paso lleva más de una hora atrasado, dice en rojo "⚠️ Atrasado. Si ya lo hizo, márquelo. Si no, pida ayuda." La ayuda ("Tengo una duda o necesito ayuda") va justo después del paso. Si el paso es el primero de la preparación, la tarjeta se titula "Su primer paso" (decisión 182), para que se entienda por dónde se empieza. Antes del paso van el N.º de Historia Clínica y "Su intervención es:", con el día y la hora vigentes (decisión 184).
- **Fácil de tocar (B).** Casillas de 45 px y botones del menú de 44 px de alto, que es lo recomendado por WCAG 2.1, criterio 2.5.5 (nivel AAA): vamos más allá del nivel AA a propósito. El menú va de a dos también con letra al 200 % (decisión 168), y sus botones dicen "🏠 Inicio", "Pasos", "Acompañante" y "Pedir ayuda".
- **Palabras simples (C).** "Intervención" en vez de "cirugía", trato de "usted" y palabras neutras ("Le damos la bienvenida", "En este proceso, usted cuenta con nuestro apoyo"). Saqué la etiqueta "Hacer / No hacer / Llevar", que parecía un botón. **Diferencia consciente con CA1:** el texto del medicamento dice "Deje de tomar el medicamento que le indicó su médico. Si tiene dudas, pida ayuda.", más corto que el oficial; el archivo oficial no se cambia (el texto está en `datos/textos_usted.json`) y las pruebas de CA1, que comparan horas, siguen pasando.
- **Botón "Escuchar" (D).** Lee el siguiente paso en voz alta con la voz del celular, un poco más lento; si el celular no tiene voz, no aparece.
- **Colores y alto contraste.** Morado `#671E75` y azul `#307FE2`, tomados del logo de UC CHRISTUS (no encontré un manual de marca oficial con los códigos; la Red presentó en 2013 su imagen con "azul, morado y gris", [Escuela de Medicina UC, 12-11-2013](https://medicina.uc.cl/extension-y-vinculacion-con-el-medio/extension/noticias/fue-lanzada-la-nueva-imagen-de-la-red-de-salud-uc-christus/)). Contraste con la fórmula de WCAG 2.1 sobre blanco:

  | Color | Uso | Contraste | WCAG 2.1 AA |
  |---|---|---|---|
  | Morado `#671E75` | Botones, títulos de la app, enlaces | 10,4:1 | Cumple (texto: mínimo 4,5:1) |
  | Azul `#307FE2` | Solo la barra de avance (no es texto) | 3,99:1 | Cumple (elementos gráficos: mínimo 3:1); no se usa para texto porque no llega a 4,5:1 |
  | Texto `#1A1A1A` | Todo el texto | 17,4:1 | Cumple |

  El botón **"Alto contraste"**, al pie de todas las pantallas, primero era negro sobre blanco y no servía mucho, así que pedí **fondo negro y letras claras**: morado `#E6B3F2` (12,1:1), azul `#8CC2FF` (11,3:1), texto blanco (21:1), avisos en rosado `#FF9E9E` (10,6:1) y lo hecho en verde `#8FE3A0` (13,7:1). Todos pasan 4,5:1 (AA) y también 7:1 (AAA). Revisado con axe-core en celular, celular con texto al 200 % y computador: sin errores.
- **"Hay más abajo ↓" (decisiones 147 y 161).** Muchas personas mayores creen que lo que ven es todo y no bajan. El aviso sale solo arriba de la pantalla, baja un poco al tocarlo, se esconde apenas la persona baja y no sale si solo queda el pie de página. Es una observación mía.
- **Pasos de madrugada.** Si un paso cae entre las 00:00 y las 05:59, la tarjeta dice "🌙 Esta hora es de madrugada. Puede marcarlo antes, al acostarse." No cambié la hora del paso: sale de la regla R1 y CA1 revisa justamente esa hora.
- **Entrar y registrarse sin trabas.** La primera pantalla pide el "Número de Historia Clínica" con "PAC-" ya escrito: el paciente escribe solo 061 y el celular muestra el teclado numérico. Los teléfonos tienen "+56 9" fijo (o "+56" si elige teléfono fijo, con 9 números como indica la Subsecretaría de Telecomunicaciones desde 2016). La clave es de 4 números y no sugiere el RUT (decisión 145). En la demostración acepta cualquier clave (decisión 150), porque las advertencias de "clave muy fácil" entorpecían a un adulto mayor; en uso real se vuelven a bloquear las claves obvias, como recomiendan NIST y OWASP (detalle en la sección 13).
- **Primero lo que tiene que hacer (decisiones 160, 162 y 163).** La primera vez, la tarjeta "Antes de empezar: sus datos de contacto" va arriba y los datos de la intervención quedan plegados. En "Pasos", la frase de paso clave ya no se repite en cada paso, y al final del inicio quité lo repetido. "¿Dónde es mi intervención?" se abre ahí mismo, con la dirección y dónde presentarse. **Por qué:** una persona mayor necesita ver primero lo que tiene que hacer, sin cosas repetidas ni botones que tapen el texto.

### 12.4 El acompañante y los cambios de hora

- **WhatsApp como botón principal (decisiones 148, 153 y 158).** En el inicio y en "Acompañante", el botón grande es "💬 Enviar mi plan a (nombre) por WhatsApp" (enlace oficial `https://wa.me/`): abre el chat con el número del acompañante y la preparación completa escrita, cada paso con "✔ Realizado" u "○ Pendiente" y cuántos van realizados. Debajo, pequeño, "Compartir de otra forma" (o el texto para copiar en el computador). Antes había un botón de SMS (enlace `sms:`, norma IETF RFC 5724), que quité. **Por qué:** es lo más fácil, no hay que copiar nada y creo que la mayoría lo usa (es una hipótesis que comprobaré con el formulario de prueba); el acompañante tiene que ver toda la preparación para poder ayudar. El 21-12-2026 lo probé en mi teléfono y el plan se envía.
- **El cambio de hora, arriba de una (decisiones 159, 167 y 182).** Apenas se entra, arriba de todo, dice "Su intervención cambió de hora. Ahora es…" y la hora de antes; el mensaje de WhatsApp parte con "⚠️ CAMBIÓ LA HORA DE MI INTERVENCIÓN". "Su siguiente paso" (R2) sigue en la primera pantalla y CA3 sigue igual: en "Pasos", cada paso cambiado muestra el antes tachado y el ahora. El aviso es un solo renglón, igual en Inicio, "Pasos" y "Acompañante": "Su intervención cambió de hora: ahora a las 09:30 horas (antes a las 07:00)" (decisión 186). Las tres pantallas lo muestran arriba, y "Acompañante" muestra cada paso con ✔ u ○.
- **El día de la intervención (extra).** En "Llegar al centro" el paciente puede avisar "¿Llegará más tarde de la hora?" (unos 15 minutos, 30 minutos o 1 hora o más), y el botón "Ya llegué al centro" avisa a enfermería que llegó.
- **Sin botón Imprimir.** La idea es no depender del papel; si alguien lo necesita, la impresión del navegador sigue funcionando.

### 12.5 Probar la app sin riesgo

- **Un enlace para probar sin guardar datos (decisiones 149, 152, 155, 156, 157, 164, 165 y 166).** `paciente.html` es la misma app, pero sin Supabase, sin enlace a enfermería ni "Modo demostración", y todo lo que se escribe queda solo en esa pestaña y se borra al cerrarla. Así no puede repetirse la fuga que encontró una prueba automática (decisión 155), por diseño y no por una marca. La persona parte de cero, como la primera vez de verdad: escribe el número, crea su clave, nada viene marcado y el acompañante de ejemplo no viene escrito. Con `?caso=cambio` prueba el caso de PAC-062, al que le cambiaron la hora, con la fecha simulada del domingo 10 de enero de 2027 a las 09:00 (la pantalla lo dice). El mensaje de WhatsApp empieza con "ESTO ES UNA PRUEBA de una app, los datos son inventados.". **Por qué:** quiero que las personas la prueben sin miedo a dejar sus datos, y que quien prueba viva el ingreso completo. *[Revisar: escribir con sus palabras por qué quiso un enlace solo para pacientes.]*
- **Portada de la demostración.** `demo.html` tiene "Soy paciente" y "Soy profesional de la salud" (enfermería con la hora simulada de CA7) y cuatro casos listos para ver lo que agregué: un cambio de hora, un paciente atrasado, un paciente que no ha llegado y pacientes que no han confirmado el ayuno. Usan solo datos del desafío y no tocan a PAC-061 ni la hora de CA7, así que los criterios obligatorios se siguen viendo. Arriba hay "← Volver al inicio de la demostración", que la app real no muestra. Es solo para el jurado: en la versión real, paciente y enfermería entran por direcciones separadas.
- **Datos compartidos con Supabase (extra).** Pedí una base de datos para que la enfermera vea, por ejemplo, que un paciente pidió ayuda desde otro aparato. Está aparte, en `extra-supabase/` (sección 3), solo con datos ficticios. La reprogramación de ejemplo es de PAC-064 y no de PAC-061, para no cambiar CA1, CA2 y CA3; los datos de ejemplo no marcan pasos, así que CA7 sigue igual. Probado con una copia simulada de Supabase: el pedido de ayuda llega al computador de enfermería en 15 segundos y sin internet la app sigue funcionando.
- **Sin el logo de UC CHRISTUS (decisión 176).** En la cabecera solo queda "Prototipo con datos ficticios". **Por qué:** lo que piden es una versión prototipo, así que el logo no corresponde. También lo quité de las capturas que se tomaron antes de este cambio: solo se borró el logo y el texto "Prototipo con datos ficticios" quedó en su lugar, como se ve hoy en la app.

### 12.6 Revisión de seguridad y de uso intensivo (decisión 122)

Pedí revisar la app "como si fuera un atacante" y "como un experto en software, pensando en un hospital con más de 1000 pacientes al año". La revisión completa, con fuentes, está en `revision-seguridad-y-escala.md`. Elegí hacer los arreglos rápidos que no necesitan servidor y dejar documentado lo demás:

- **El número abre al paciente correcto.** Si se escriben solo números, la app busca solo el número de Historia Clínica. Antes, "4821" también coincidía con el código de cirugía CIR-4821 y abría a PAC-061: con muchos pacientes, alguien podía ver el plan de otra persona.
- **Un dato dañado ya no deja la pantalla en blanco.** Cada dato tiene una forma esperada y lo que no calza se ignora; si algo falla, aparece "No se pudo mostrar esta pantalla" con un botón para volver a empezar.
- **Enfermería rápida con muchos pacientes.** Se dibuja solo la pestaña abierta y "Próximas intervenciones" muestra 7 días a la vez. Con 1000 pacientes ficticios, abrir enfermería bajó de 15 s a 0,2 s, y cambiar de pestaña de 4,5 s a 0,1 s.
- **Los avisos se recalculan solos.** Cada minuto se revisan los avisos que dependen de la hora, sin redibujar mientras la persona escribe o usa el teclado.
- **Supabase más protegido (`tabla.sql` versión 2).** No se puede borrar desde la página, solo acepta claves con el formato de la app y valores de hasta 8 KB, y la hora la pone el servidor. Probado en PostgreSQL 16.
- **No se pierden cambios sin internet.** Los cambios quedan pendientes en el aparato y se envían cuando vuelve la conexión, sin pisar lo que llega de la tabla.

## 13. Límites de esta versión y seguridad

- La pantalla de enfermería muestra primero la lista oficial (`lista_enfermera`). La regla da PAC-063, PAC-067 y PAC-070 (CA7) y los tres se ven en "Necesita ayuda"; PAC-067 con etiqueta gris porque solo le falta llegar al centro (ver sección 12.2). Aparte, en otra sección, muestra a los pacientes de la demostración que usan la guía (por ejemplo PAC-061, que no marcó S1).
- La educación detallada de la ducha (zonas en que poner énfasis) queda pendiente: es contenido clínico y debe venir de una fuente validada. *[Completar en `detalles_pasos.json`, paso S3.]*
- Los datos no traen teléfonos ni nombres de pacientes, así que no inventé ninguno: el paciente pide "que me llamen" y la enfermera registra "Ya llamé" en la app.
- Los textos de los pasos vienen del archivo oficial y usan "tú". Decidí tratar al paciente de **usted** en toda la app: `datos/textos_usted.json` muestra cada texto oficial en usted, sin modificar el archivo original. También explica "anticoagulante" (R4).
- La app no lleva el logo de UC CHRISTUS (decisión 176): es un prototipo, y la cabecera dice "Prototipo con datos ficticios", para que no se confunda con indicaciones reales de la Red.

- Lo que marca el paciente y los pedidos de ayuda se guardan en el mismo teléfono o computador (localStorage). En la demostración, la enfermera los ve si usa el mismo navegador, y lo mismo pasa al revés (lo que marca la enfermera lo ve el paciente). **Entre el celular del paciente y el computador de la enfermera esto no funciona sin un servidor.** Una versión real necesitaría un servidor, que está fuera del alcance.
- El ingreso con clave es **simulado** (ver "Seguridad", abajo). La entrada de enfermería está separada para que el paciente no la vea.
- El plan no se envía solo al acompañante: enviar mensajes automáticos necesitaría un servidor y un servicio de mensajería pagado. El botón "Enviar mi plan" abre WhatsApp con todo escrito, y el paciente toca Enviar; "Compartir de otra forma" abre las opciones de compartir del teléfono o, en el computador, muestra el texto para copiarlo. En algunos teléfonos (por ejemplo iPhone) el texto ya escrito podría no aparecer igual: falta probarlo en un Android y un iPhone reales.
- Los avisos se ven al abrir la app; no se envían notificaciones reales. El aviso 🔔 de la enfermera **simula** la notificación que en una versión real llegaría a su teléfono o sistema.

### Seguridad (ingreso con clave simulado)

Pedí un ingreso con clave para asegurar la entrada de los pacientes y de las enfermeras. Lo hice **simulado**, y lo digo claramente:

- **Paciente:** después de escribir su número de Historia Clínica, la primera vez crea una clave de 4 números (se escribe dos veces). La app no sugiere qué números usar: antes sugería los 4 primeros números del RUT, pero así la clave es más fácil de adivinar (decisión 145). La puede cambiar en "Ver mis datos" → "Cambiar mi clave". Las siguientes veces la app pide esa clave. Hay "Cerrar sesión", "Mostrar la clave mientras escribo" y "¿Olvidó su clave?" (en la vida real, enfermería le ayuda a crear otra; en la demostración se puede borrar y crear de nuevo). Desde el 5.º error seguido debe esperar cada vez más, y al 10.º la clave se bloquea (ver "Revisión de ciberseguridad de la clave", más abajo).
- **Revisión de ciberseguridad de la clave (decisión 146).** Le pedí a la IA revisar la clave como si fuera experta en ciberseguridad, con fuentes oficiales: [NIST SP 800-63B-4](https://pages.nist.gov/800-63-4/sp800-63b.html) (guía de autenticación del Instituto Nacional de Estándares y Tecnología de EE. UU., secciones 3.1.1.2, 3.2.2 y "Activation Secrets") y [OWASP, Authentication Cheat Sheet](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).
  - **Qué dicen:** una clave que se usa sola para entrar debería tener al menos 15 caracteres (NIST 3.1.1.2). Un PIN de solo números se acepta como "secreto de activación", que desbloquea algo en el propio teléfono: mínimo 4 números (se recomiendan 6), con una lista de claves bloqueadas por ser muy comunes, y no más de 10 intentos fallidos seguidos; después se bloquea. NIST también pide permitir ver la clave mientras se escribe y no obligar a cambiarla cada cierto tiempo. OWASP recomienda que los intentos fallidos se cuenten por cuenta, con esperas que aumentan, y que siempre haya una forma de recuperar el acceso.
  - **Lo que apliqué (sin servidor):** (1) la app puede rechazar claves fáciles de adivinar: el mismo número cuatro veces (1111), números seguidos (1234, 9876), pares repetidos (1212, 1122) y su número de Historia Clínica (PAC-061 → 0061). **En la demostración lo dejé apagado (decisión 150)**, para que la gente la pruebe sin trabas; en uso real se encendería (`BLOQUEAR_CLAVES_FACILES = true`); (2) ya no sugiere el RUT (decisión 145); (3) los intentos fallidos se cuentan por paciente y quedan guardados en el teléfono, así que recargar la página ya no los borra; desde el 5.º hay que esperar 30 segundos, luego 1, 2, 4 y 8 minutos, y desde el 3.º se avisa cuántos intentos quedan; (4) al 10.º la clave se bloquea y se abre "¿Olvidó su clave?": enfermería le ayuda a crear una nueva; (5) se mantiene "Mostrar la clave mientras escribo", que ayuda a una persona mayor a no equivocarse.
  - **Lo que decidí con mi criterio:** mantuve 4 números y no 6, pensando en el adulto mayor. Es un equilibrio entre seguridad y que la persona pueda recordarla y escribirla. *[Revisar: confirmar con mis palabras.]* Y en la demostración no bloqueo las claves fáciles: pedir algo tan exigente entorpecería a los adultos mayores, y la idea es que la gente la pruebe (decisión 150).
  - **Lo que no se puede arreglar sin servidor:** todo se guarda en el teléfono, así que alguien que borra los datos del navegador reinicia el contador. En una versión real, la clave se revisaría en un servidor, el PIN solo serviría para desbloquear la app en el propio teléfono de la persona, y el bloqueo y la recuperación los manejaría el centro. El ingreso de enfermería sigue con la espera simple de 30 segundos tras 5 errores (es de demostración).
- **Enfermería:** usuario y clave. En la demostración son **enfermera** y **demo2027**, y están escritos en la misma pantalla para que el jurado pueda entrar. La sesión dura mientras la pestaña esté abierta, y hay "Cerrar sesión".
- **Cómo se guarda:** la clave no se guarda como texto. Se guarda un resumen SHA-256 (con la función del navegador `crypto.subtle`), y solo en ese navegador. Por eso, la clave creada en un celular no sirve en otro.
- **Por qué no es seguridad real:** la app no tiene servidor (R8). Todos los datos y el código se descargan al navegador, así que alguien con conocimientos podría leerlos sin pasar por la clave.
- **Enlace de pacientes y de prueba (`paciente.html`):** no carga la conexión con Supabase y no guarda nada en el teléfono: lo que escribe la persona queda solo en esa pestaña (`sessionStorage`) y se borra al cerrarla (decisiones 152, 155 y 156). Así, por diseño, no hay cómo compartir esos datos.
- **Base de datos compartida (extra, Supabase):** la clave publicable queda dentro de la página, así que cualquiera que abra la demostración puede leer y cambiar la tabla `demo_estado`. Después de la revisión de seguridad (decisión 122) **ya no se puede borrar** desde la página, la tabla solo acepta claves con el formato de la app y valores de hasta 8 KB, la hora de cada cambio la pone el servidor y "Volver a los datos de ejemplo" deja siempre la demo lista. Supabase dice que esa clave es segura para una página web, pero solo llega hasta donde lo permiten las reglas de seguridad por fila (RLS) ([Supabase, API keys](https://supabase.com/docs/guides/getting-started/api-keys)). En esta demostración las reglas dejan leer y escribir solo esa tabla, sin inicio de sesión. Por eso **solo lleva datos ficticios**: los teléfonos de ejemplo tienen el formato `+56 9 0000 0NNN` y dicen "(ficticio)", y los nombres dicen "(acompañante ficticio/a)". Nunca deben ir datos reales de pacientes. La "Secret key" no se usa ni se publica.
- **Lo que la revisión encontró y no arreglé (necesita servidor):** las claves del paciente y de enfermería se pueden saltar porque se revisan en el navegador; todos los pacientes viajan al navegador (`pacientes_demo.json`); los números de paciente son correlativos y fáciles de adivinar; los datos quedan sin cifrar en el teléfono después de la cirugía; el enlace y el SMS compartidos dicen el procedimiento; dos enfermeras que escriben a la vez una observación pueden pisarse; la hora sale del reloj del teléfono; y con el **cambio de hora** de abril y septiembre algunos pasos quedan corridos una hora (hay que decidir con criterio clínico: para el ayuno importan las horas reales, que es lo que hace hoy; para "7 días antes a las 08:30", la hora del reloj). Todo esto está explicado en `revision-seguridad-y-escala.md`, con la Ley 19.628, la Ley 20.584 y la Ley 21.719 (vigente desde el 1-12-2026).
- **Qué necesitaría una versión real:** un servidor con inicio de sesión verdadero, conexión segura (HTTPS), claves guardadas en el servidor y no en el teléfono, cuentas personales para cada enfermera con sesión única (no una sesión general), un registro de quién entró a cada ficha y de quién llamó y a qué hora, y respaldo de todos los datos, porque la información clínica del paciente es reservada.

*Todos los datos son ficticios. Las instrucciones son ejemplos y no son indicaciones médicas reales.*
