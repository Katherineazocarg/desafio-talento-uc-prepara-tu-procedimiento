# Mi Guía de Preparación

Una guía en el celular que le dice al paciente, y a su acompañante, qué tiene que hacer ahora para llegar bien preparado a su cirugía o examen. Al mismo tiempo, avisa a enfermería cuando todavía se puede hacer algo.

Desafío UC CHRISTUS Talento, Problema 4: "Prepara tu procedimiento: la guía del paciente y su familia". Todos los datos son ficticios.

- **[Abrir la demostración](https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/demo.html)** (paciente y enfermería). No escriba datos reales: lo que se escribe ahí se comparte entre aparatos.
- **[Probar solo la vista del paciente](https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html)**. Escriba **061**. Lo que anote se borra al cerrar la pestaña.

## Por qué esta solución

Desde mi experiencia previa ejerciendo por 14 años la enfermería, he visto a muchos pacientes que han tenido que suspender procedimientos por no entender bien los pasos de su preparación. Les cuesta calcular las horas, se equivocan, o no suspenden el medicamento a tiempo.

El desafío pide avisar a la enfermera cuando faltan menos de 24 horas y hay un paso crítico sin marcar. Lo cumplo, pero para un medicamento que se deja 5 o 7 días antes, ese aviso llega tarde. Con los datos oficiales, el 11 de enero a las 09:00 pasa esto:

| Paciente | Intervención | Debía dejar el medicamento | Regla de 24 horas | Mi guía |
|---|---|---|---|---|
| PAC-066 | En 25 horas | 7 de enero | No aparece | Prioridad alta desde el 7 |
| PAC-068 | En 47 horas | 6 de enero | No aparece | Prioridad alta desde el 6 |
| PAC-071 | En 4 días | 8 de enero | No aparece | Prioridad alta desde el 8 |

Por eso busqué ver el problema de forma integral. No me quedé solo en el paciente: también integré a la enfermera en todo el proceso, porque lo que de verdad importa es que la intervención no se suspenda.

## 1. Problema de usuario que prioricé

Pensé primero en **un adulto mayor que no se maneja con el celular y ve poco**. La hoja impresa de tres páginas le exige leer todo y calcular horas. Por eso puse al centro esta historia: *"Como paciente, quiero ver ahora mismo qué es lo siguiente que debo hacer."*

## 2. Reglas de negocio y criterios de aceptación

| Regla | Criterio | Qué se ve en la app | Cómo se comprobó |
|---|---|---|---|
| **R1** Horas calculadas | **CA1**, **CA2** | PAC-061: última comida desde las 12:30 AM (00:30) del 12 de enero de 2027; llegar al centro a las 6:30 AM | Prueba automática y pantalla |
| **R2** Siguiente paso y avance | — | Inicio: un solo paso, con fecha, hora y "0 de 7 pasos listos" | Prueba automática y pantalla |
| **R3** Cambio de fecha | **CA3** | Al pasar al 13 de enero a las 10:00, cada paso muestra "Ahora" y "Antes" | Prueba automática y pantalla |
| **R4** Español claro | — | Frases cortas y trato de "usted" | Revisión de textos y prueba con una persona mayor |
| **R5** 360 px y texto al 200 % | **CA4** | Sin texto cortado ni desplazamiento horizontal | Navegador automático |
| **R6** Teclado, contraste y estados | **CA5**, **CA6** | El foco siempre se ve; cada estado tiene texto, no solo color | Recorrido con teclado; axe-core: 0 errores |
| **R7** "Necesita ayuda" | **CA7** | El 11 de enero a las 09:00: PAC-063, PAC-067 y PAC-070 | Prueba automática y pantalla |
| **R8** Sin servidor | — | Lee los JSON locales y abre con doble clic; avisa que no son indicaciones médicas | Abierta con doble clic |

**Para verlo en 3 minutos,** desde la demostración:

1. **CA1 y CA2:** "Soy paciente", número **061**, cree una clave de 4 números, toque "Entendido, ver mi plan" y abra "Mi plan" en el menú.
2. **CA3:** en Inicio, abra "Modo demostración" y toque "Simular cambio de fecha de la cirugía".
3. **CA7:** "Soy profesional de la salud" (usuario **enfermera**, clave **demo2027**) y abra "Alertas". Arriba dice "Necesita ayuda (3)".

**También suma:** funciona sin conexión después de la primera carga y muestra la dirección del centro con los códigos de la Norma Técnica N°231.

## 3. Arquitectura y priorización

Es una página web hecha con HTML, CSS y JavaScript, sin librerías ni servidor propio, porque el desafío pide datos locales (R8).

- **`datos/`:** los JSON oficiales, sin modificar, más mis textos en "usted".
- **`logica.js`:** las reglas, sin pantalla. Así cada regla se prueba por sí sola.
- **`app.js`:** las pantallas de paciente, acompañante y enfermería.

**Qué va primero para el paciente:** su siguiente paso, con día y hora. Después, la ayuda y el avance.

**Qué va primero para enfermería:** lo que puede suspender una intervención. Prioridad alta tienen el medicamento, el ayuno, la preparación de limpieza y el atraso de 30 minutos o más. La lista oficial "Necesita ayuda" (R7) va aparte, con su regla original.

## 4. Decisiones de diseño más relevantes

| Decisión | Por qué |
|---|---|
| **Una sola app con tres vistas:** paciente, acompañante y enfermera | Las tres personas miran los mismos datos |
| **Un paso a la vez en la pantalla de inicio** | Una persona mayor necesita ver primero lo que tiene que hacer, sin buscarlo en una lista |
| **La app calcula las horas** y nunca dice "8 horas antes" | Calcular es justo donde el paciente se equivoca |
| **Si cambia la fecha, los pasos se desmarcan.** La hora nueva va destacada y la antigua dice "ya no vale" | A muchos adultos mayores les cuesta recalcular, y un ayuno ya hecho no sirve para la fecha nueva |
| **Letra y botones grandes,** con zoom hasta 200 % | Pensé en personas con muy poca visión |
| **Trato de "usted"** | Es una línea de respeto: a muchos adultos mayores no les gusta que los tuteen |
| **Pasos críticos explicados en positivo:** "Este paso es clave…" | Que el paciente entienda por qué importa, sin asustarse |
| **Paciente en celular, enfermería en computador** | Es donde cada uno la va a usar |
| **Una cosa por pestaña en enfermería** | La enfermera organiza su jornada por día y hora |
| **"Llegar al centro" en gris dentro de "Necesita ayuda"** | A quien le faltan horas para llegar no hay que llamarlo. PAC-067 sigue en la lista, como espera CA7, pero sin alarma |

## 5. Lo que agregué yo: la solución integral

**El desafío no pide lo que sigue.** Lo agregué con mi criterio de enfermera, porque un paciente llega bien preparado cuando él entiende, su familia lo ayuda y enfermería se entera a tiempo.

### Mis tres aportes principales

1. **La alerta llega a tiempo.** Aparece apenas vence la hora de suspender el medicamento. No saco nada con avisarle a la enfermera un día antes si el paciente lo tenía que suspender 5 días antes.
2. **La alerta permite hacer algo.** La enfermera registra quién contestó, desde cuándo se suspendió el medicamento y si cumple. Si no cumple, la app propone otra fecha.
3. **La llegada no hace ruido.** La alerta aparece cuando de verdad hay que llamar: desde los 10 minutos de atraso, y con prioridad alta desde los 30.

### Para el paciente y su acompañante

| Qué agregué | Por qué |
|---|---|
| **"Pedir ayuda":** elige si lo llaman a él o a su acompañante, y escribe su duda | Un adulto mayor con dudas no debe quedarse solo |
| **Fecha y hora de hoy bajo el saludo** | Muchas veces los pacientes creen que hoy es 5 de enero cuando es 4 |
| **"¿Por qué es importante?" y "¿Cómo lo hago?"** | Para que entiendan la relevancia de cada paso |
| **Mensaje de ánimo al marcar un paso** | Es un refuerzo positivo de que está haciendo bien las cosas |
| **Botón "Escuchar"** | A una persona con una dificultad visual severa le facilita escuchar la instrucción |
| **"Puede marcarlo antes, al acostarse"** solo en el ayuno, si empieza de madrugada | No tiene sentido despertarse a las 3 de la mañana para marcar que empezó el ayuno |
| **Botón "Más" cuando queda contenido abajo** | Muchas personas mayores creen que lo que ven es todo y no bajan |
| **Ingreso con clave de 4 números** (simulado) | Para asegurar el ingreso. No sugiere usar el RUT, porque sería más fácil de adivinar |
| **Datos del acompañante desde el primer ingreso** | Si el paciente no contesta, la enfermera llama al familiar |
| **Enviar el plan por WhatsApp,** con lo realizado y lo pendiente | El acompañante tiene que ver toda la preparación para poder ayudar |

### Para enfermería

| Qué agregué | Por qué |
|---|---|
| **Una tarjeta por paciente,** con todo lo que le falta y sus teléfonos | Basta una llamada, sin buscar el teléfono en otro programa |
| **Registro de la llamada:** quién respondió y desde qué día y hora cumplió, o "No se pudo contactar" | No basta con saber que está en ayuno: hay que confirmar desde cuándo |
| **Reprogramar,** con un cupo simulado y el motivo. El paciente confirma o dice "No puedo ese día" | Si no se cumple el tiempo de suspensión, el procedimiento debe reprogramarse |
| **"Confirmar mañana":** una llamada el día antes a cada paciente | Una persona mayor puede marcar por error u olvidar un paso. También resuelve dudas de última hora |
| **Llegada al centro:** el paciente avisa que llegó o que viene tarde | La enfermera ve quién llegó y a quién llamar, sin revisar papeles |
| **"No se realizó" y pestaña "Por reagendar"** | El caso sigue ahí hasta que tiene otra fecha o se cierra con un motivo |
| **Calendario semanal,** con lo reprogramado marcado | Para ver la semana completa |
| **Observaciones y "Consultar con el médico"** | A veces no queda claro qué medicamento suspender. La duda sigue pendiente hasta que se responde |
| **Buscar a un paciente por su código** | Si alguien llama preguntando cuándo es su intervención, lo encuentro y le explico |
| **Registro de acciones de enfermería,** que se llena solo | Para saber qué se hizo y cuándo, sin copiar nada |

**Las dos vistas se conectan.** Lo que marca la enfermera lo ve el paciente, y al revés. Para mostrarlo entre un celular y un computador agregué una base compartida (Supabase), solo para la demostración y con datos ficticios. Sin ella, la app funciona igual.

## 6. Pruebas con personas

El 22 de diciembre de 2026 la probó una persona de entre 60 y 69 años, en la vista del paciente. Las instrucciones y la letra le quedaron claras y no le costó usarla. Le gustó mucho enviar el plan por WhatsApp: el mensaje ya sale dirigido al número del acompañante, así que compartirlo era apretar dos botones. También me mostró qué mejorar:

| Qué pasó en la prueba | Qué cambié |
|---|---|
| La palabra "procedimiento" no se entendía bien | La guía dice "cirugía" o "examen", según el caso |
| Le costó volver a los pasos después de compartir el plan | Botón "Volver a mi plan" |
| Elegir entre celular y teléfono fijo sobraba | Un solo campo, con "+56" ya escrito |
| "07:00" no decía si era de la mañana o de la tarde, y pidió que se aclarara | Cada hora dice AM o PM: "7:00 AM" |

Después de la prueba también decidí yo estos cambios, casi todos de palabras puntuales, para que se entienda mejor:

| Antes decía | Ahora dice |
|---|---|
| "¿Dónde es mi intervención?" | "¿Dónde me van a operar?" o "¿Dónde me harán el examen?" |
| "Junte su cédula" | "Junte su carnet de identidad" |
| "Si tiene dudas, toque «Pedir ayuda»" | Lo mismo, y agrega: "arriba en la pantalla. Ahí puede pedir que enfermería le llame" |
| "Teléfono del acompañante" | "Escriba el teléfono del acompañante" |
| "Plan para la cirugía…", como título | "Compartir con mi acompañante" |
| "Ya hizo todos los pasos. Lo esperamos en el centro" | "¡Listo! Ya terminó su preparación", con el día, la hora y el lugar en que lo esperamos |
| "Pasos", en el menú | "Mi plan" |
| Botón "Alto contraste" | Lo saqué de toda la app porque distraía. Los colores normales cumplen el contraste exigido |

La persona mayor la aprobaría con los cambios que sugirió, que ya están hechos.

Además, **dos personas menores de 40 años** probaron versiones anteriores, con el caso del cambio de hora, y respondieron un formulario breve. Las dos encontraron la nueva hora de llegada, compartieron el plan, dijeron que no les costó usarla y la aprobarían como está. Una creyó al principio que la app servía para reagendar y escribió: "El principal problema fueron las instrucciones entregadas".

Son solo tres personas, y la persona mayor no alcanzó a probar el cambio de hora. El siguiente paso es probar eso con más personas mayores, y la vista de enfermería con otra enfermera.

## 7. Alternativas que descarté y cosas que cambié

| Alternativa o primera versión | Por qué no |
|---|---|
| Mostrar la lista completa al inicio | Obliga a buscar cuál paso toca |
| Tres apps separadas | Más trabajo y datos que se pueden desordenar |
| Chat con enfermería | Un adulto mayor que no se maneja con el celular prefiere que lo llamen |
| Notificaciones reales | Están fuera del alcance. Los avisos se ven dentro de la app |
| Sacar a PAC-067 de "Necesita ayuda" | La pantalla no calzaba con el resultado oficial de CA7. Quedó en gris |
| Una alerta del medicamento que solo avisaba | No saco nada con una alerta si no puedo hacer algo con ella |
| Decir "Su cirugía se puede suspender" | Sonaba a amenaza |
| Copiar un resumen a la ficha | Era un paso más para la enfermera. Ahora el registro se llena solo |

El detalle de cada decisión está en [`registro-decisiones.md`](registro-decisiones.md). La versión larga de este documento está en [`README-completo.md`](README-completo.md).

## 8. Pruebas y casos límite

- **Reglas:** `node pruebas.test.js` compara la app con los resultados oficiales del desafío. Pasan 14 de 14.
- **Pantallas:** la IA recorrió la app con un navegador automático (Playwright) y axe-core, en celular, con letra al doble y en computador.
- **Mi revisión:** la recorrí como paciente y como enfermera, en celular y computador, y probé en mi teléfono el envío por WhatsApp.

| Caso límite | Qué pasa |
|---|---|
| Ayuno que empieza de madrugada (12:30 AM) | Conserva su hora y dice "Puede marcarlo antes, al acostarse" |
| Faltan 25 horas (PAC-066) | No entra en "Necesita ayuda", pero sí en la alerta del medicamento |
| Cambia la fecha con pasos ya marcados | Se desmarcan y la app lo explica |
| Medicamento suspendido tarde | Calcula la primera fecha posible y propone un cupo libre |
| Marca un paso muy importante más de 1 hora tarde | Pregunta desde cuándo. Si hay duda, enfermería sigue viendo la alerta |
| Se corta internet | Lo marcado queda en el aparato |

## 9. Uso de IA

Usé **Claude (Anthropic)** durante todo el desafío. La IA escribió el código y el borrador de este README siguiendo mis indicaciones. No sé programar propiamente tal, y es algo que sé que tengo que aprender. Lo que incluí, lo que saqué y lo que prioricé lo decidí yo.

**No corregí código a mano: probé la app, encontré fallas y pedí los cambios.** Por ejemplo:

- El pedido de ayuda del paciente no llegaba a enfermería.
- El ingreso no reconocía minúsculas.
- El botón del paso no se veía en el celular sin bajar.
- El aviso de los pasos críticos sonaba alarmante.

**Lo que propuso la IA y acepté:** separar las reglas de las pantallas, copiar los datos para abrir con doble clic, la lectura en voz alta y revisar la accesibilidad con axe-core. También le pedí revisar la app como un jurado estricto. Así apareció que el ayuno seguía "Hecho" después de cambiar la fecha.

## 10. Supuestos y límites

- **Paso marcado no es paso comprobado.** Por eso la enfermera confirma por teléfono lo que está en duda.
- **Es simulado:** el ingreso con clave, los cupos para reprogramar, la llegada a admisión y los avisos. No está conectada a ningún sistema del hospital.
- **Texto del medicamento:** es más corto que el oficial y no dice "anticoagulante". Lo decidí para hacerlo más simple; tendría que validarlo el equipo clínico.
- **No he medido si reduce suspensiones.** Es lo primero que habría que evaluar.
- **Para usarla con pacientes reales** harían falta un servidor, un usuario personal para cada enfermera y protección de los datos. El detalle está en [`revision-seguridad-y-escala.md`](revision-seguridad-y-escala.md).
- **Mejora que sugiero para enfermería:** ver las alergias a medicamentos, los antecedentes mórbidos y los medicamentos que toma cada paciente, leídos desde la ficha clínica para no escribirlos de nuevo. Los datos del desafío no los incluyen.

## 11. Cómo abrirla en su computador

Descargue el repositorio y haga doble clic en `demo.html`. No hay nada que instalar. Para correr las pruebas se necesita [Node.js](https://nodejs.org/): `node pruebas.test.js`.

*Las instrucciones son ejemplos del desafío y no son indicaciones médicas reales.*
