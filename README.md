# Mi Guía de Preparación

**Qué resuelve y para quién:** una guía en el celular que le dice al paciente, y a su acompañante, qué tiene que hacer ahora para prepararse para su cirugía o examen, con el día y la hora ya calculados. Además, avisa a enfermería a tiempo cuando un paso importante no se cumplió, para que no se suspenda el procedimiento. Tiene tres vistas: paciente, acompañante y enfermería.

Desafío UC CHRISTUS Talento, Problema 4: "Prepara tu procedimiento: la guía del paciente y su familia". Todos los datos son ficticios y las instrucciones son ejemplos, no indicaciones médicas reales.

- **[Demostración completa](https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/demo.html).** Paciente: **061**. Enfermería: usuario **katherine.azocar**, clave **demo2026**. Use solo datos y teléfonos inventados: lo que se escribe aquí queda en una base compartida.
- **[Solo la vista del paciente](https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html).** Escriba **061** y cree una clave. Lo que escriba aquí se borra al cerrar la pestaña.
- **[Paciente al que le cambiaron la hora](https://katherineazocarg.github.io/desafio-talento-uc-prepara-tu-procedimiento/paciente.html?caso=cambio).** Escriba **062**.

**Le pido llenar los datos que aparecen al comienzo,** los del paciente y los del acompañante. Así puede comprobar que toda la preparación se envía por WhatsApp al acompañante. Para hacerlo, use el enlace "Solo la vista del paciente", con nombres inventados y el celular de alguien que sepa de la prueba. Después de "Guardar datos", toque "Enviar mi plan a… por WhatsApp": el mensaje sale escrito, avisa que es una prueba y solo se envía si usted toca Enviar.

**Lo extra** es lo que agregué yo y el desafío no pide. En las secciones del paciente, del acompañante y de enfermería va aparte de lo obligatorio; en la 8 dice **(extra)**. Donde dice *Antes*, es lo que había y cambié.

## 1. El problema y cómo lo pensé

### Lo que he vivido como enfermera

Desde mi experiencia previa ejerciendo por 14 años la enfermería, he visto a muchos pacientes que han tenido que suspender procedimientos por no entender bien los pasos de su preparación. Muchas veces no entienden las instrucciones o les cuesta calcular las horas, entonces se equivocan. O no suspenden el medicamento a tiempo.

Por eso la aplicación está enfocada en que el paciente entienda lo que debe hacer en el momento en que debe hacerlo, y que pueda contactar a enfermería para pedir ayuda. Y, al mismo tiempo, que enfermería reciba a tiempo la alerta de que un paciente necesita ayuda.

### Para quién la pensé

El desafío nombra tres usuarios: el paciente adulto mayor, el acompañante y la persona con baja visión. Pensé primero en **un adulto mayor que no se maneja con el celular y ve poco**. La hoja impresa de tres páginas le exige leer todo y calcular horas ("8 horas antes de las 08:30"). Ahí se puede equivocar y aumentar la posibilidad de suspender el procedimiento.

El acompañante tiene su propia vista (sección 6). Quien tiene baja visión puede usar la app con zoom, con lector de pantalla o con el botón "Escuchar" (sección 5).

### Por qué fui más allá de lo que se pedía, y dónde puse el límite

El desafío pide algo acotado: una guía para que el paciente se prepare. Yo busqué ver el problema de forma integral, porque lo que de verdad importa es que la intervención no se suspenda. No me quedé solo en que el paciente ve poco o le cuesta usar el celular: también integré a la enfermera en todo el proceso, para que verifique la preparación y pueda registrar cosas por el paciente.

Pero me di cuenta de que algunas funciones no las pedía el desafío. Las dejé como extras declarados y decidí no agregar más, salvo excepciones pensadas: el aviso de pasos vencidos, "Escuchar", buscar por código, la llegada con atrasos y el ingreso con clave. Al final me enfoqué solo en corregir errores.

## 2. Cómo prioricé

### Para el paciente: qué tiene que hacer ahora

De las historias de usuario del desafío, puse al centro esta: *"Como paciente, quiero ver ahora mismo qué es lo siguiente que debo hacer."* La primera vez, el paciente se registra: crea su clave y completa sus datos y los de su acompañante. Desde ahí, Inicio muestra siempre, en este orden:

1. **Su siguiente paso,** el primero sin marcar, con fecha, hora, "Muy importante" si es crítico y un botón grande "Ya lo hice". *Por qué:* una persona mayor necesita ver primero lo que tiene que hacer. *Antes* el botón no se veía sin bajar: achiqué el encabezado, ordené la tarjeta y quité lo repetido.
2. **La ayuda:** "Tengo una duda o necesito ayuda".
3. **El avance** y el resto de la información.

Si faltan menos de 24 horas y hay un paso crítico sin marcar, el paciente ve un aviso con el botón para pedir ayuda, y la enfermera lo ve **al mismo tiempo**, para que pueda intervenir de forma oportuna.

### Para enfermería: lo que puede suspender la intervención

Estas prioridades las definí con mi experiencia. Son cuatro ideas.

**1. La alerta tiene que llegar a tiempo, cuando todavía se puede hacer algo.** El desafío pide avisar a la enfermera cuando faltan menos de 24 horas y hay un paso crítico sin marcar. Lo cumplo, pero no saco nada con avisarle un día antes si el paciente tenía que suspender el medicamento 5 días antes. Con los datos oficiales, donde cada paciente ficticio tiene un código PAC, el 11 de enero a las 09:00 pasa esto:

| Paciente | Intervención | Debía dejar el medicamento | Con la regla de 24 horas | En mi guía |
|---|---|---|---|---|
| PAC-066 | En 25 horas | 7 de enero | No aparece | Prioridad alta desde el 7 |
| PAC-068 | En 47 horas | 6 de enero | No aparece | Prioridad alta desde el 6 |
| PAC-071 | En 4 días | 8 de enero | No aparece | Prioridad alta desde el 8 |

**2. Primero va lo que suspende el procedimiento.** Este es el orden de las alertas:

1. **Prioridad alta:**
    - **El medicamento** sin suspender y **el ayuno** sin confirmar, apenas vence su hora. *Por qué:* son los que suspenden sí o sí el procedimiento. En la colonoscopía se suma la preparación intestinal (el líquido que se toma).
    - **El atraso** de 30 minutos o más. Hay que llamar para confirmar si viene o no viene. *Por qué:* atrasa el pabellón y al médico, y toda la distribución se vuelve más caótica. *Antes* separaba a los de más de 1 hora; ahora van todos juntos.
2. Atraso leve, de 10 a 29 minutos, pacientes que llegaron y falta confirmar su ingreso, y pacientes que avisaron que vienen tarde. Menos de 10 minutos no es alerta, y si el paciente avisó, ese tiempo se descuenta.
3. Pacientes que pidieron ayuda.
4. La lista "Necesita ayuda" que pide el desafío (regla R7): menos de 24 horas y un paso crítico sin marcar.
5. Otros pasos muy importantes vencidos sin marcar.

**La ducha con jabón es importante, pero no es prioridad alta.** Se marca igual y se ve si falta. *Por qué:* no tiene el efecto de suspender el procedimiento. En último caso, el paciente podría ducharse en el centro, aunque no debería. Eso lo tendría que evaluar el equipo clínico.

**3. La alerta tiene que permitir hacer algo.** No saco nada con tener una alerta de que no se cumplió si no puedo hacer algo con ella. Por eso, desde la alerta del medicamento o del ayuno:

- **La llamada se registra completa:** quién respondió, si cumplió y desde qué día y hora, o "No se pudo contactar al paciente ni al acompañante". *Por qué:* tengo que saber cuándo lo suspendió y quién me contestó, para corroborar la información. Y muchas veces los pacientes no contestan: si no logré verificar, debe quedar registrado por qué. *Antes* la alerta solo avisaba.
- **Qué pasa después.** Si cumple, la intervención sigue, aunque el paciente no lo haya marcado en la app. Si no cumple el ayuno, se abre la consulta al médico. Si no cumple el tiempo de suspensión del medicamento, el procedimiento debe reprogramarse. En una aplicación real, esto se tendría que definir con el equipo clínico.
- **Un ejemplo, con PAC-066.** Su cirugía de hernia es el 12 de enero a las 10:00. Si suspendió el medicamento recién el 9 a las 10:00, la app calcula que la primera fecha posible es el 14 de enero a las 10:00.

**4. Lo que llega antes de tiempo es ruido.** Los resultados oficiales del criterio CA7 piden que PAC-067 aparezca en "Necesita ayuda", pero solo le falta "Llegar al centro", que se cumple el mismo día. Que todavía no llegue, horas antes de su hora, no es una alerta real: es ruido para la enfermera. *Antes* lo saqué de la lista, pero la pantalla mostraba dos pacientes en vez de tres. Lo dejé con una etiqueta gris que lo explica: así se cumple CA7 y se respeta mi criterio.

## 3. Cómo cumple lo que pide el desafío

Primero me aseguré de cumplir lo obligatorio. Ningún extra lo tapa.

### Historias de usuario

| Historia del desafío | Dónde se ve |
|---|---|
| "Como paciente, quiero ingresar el código de mi cirugía y ver mi plan con fechas y horas concretas" | Al entrar y en "Mi plan" |
| "Como paciente, quiero ver ahora mismo qué es lo siguiente que debo hacer" | Inicio, "Su siguiente paso" |
| "Como paciente, quiero marcar lo que ya hice" | Inicio, con el botón "Ya lo hice", y "Mi plan", con una casilla en cada paso |
| "Como acompañante, quiero compartir el plan o verlo en una vista simple" | Acompañante, con el envío por WhatsApp o su propia vista |
| "Como paciente, si la fecha de mi cirugía cambia, quiero ver exactamente qué instrucciones cambiaron" | Inicio, "Mi plan" y Acompañante, con la hora nueva y la anterior |
| "Como enfermera, quiero ver quién tiene pasos críticos sin marcar a menos de 24 horas del procedimiento, para llamarle y ayudarle" | Enfermería, "Alertas", lista "Necesita ayuda", con los teléfonos |

### Reglas de negocio

| Regla | Cómo se cumple | Cómo se comprobó |
|---|---|---|
| **R1** Horas calculadas | Toma la hora de la cirugía y le aplica el `desfase_horas` de cada paso. Muestra fecha y hora exactas | Pruebas automáticas CA1 y CA2 |
| **R2** Siguiente paso y avance | Una vez registrado, la pantalla principal (Inicio) muestra primero el siguiente paso sin marcar, con fecha y hora, y el avance "X de Y pasos listos" | Prueba automática y pantalla |
| **R3** Cambio de fecha | Recalcula todos los pasos y muestra la hora de antes y la de ahora | Prueba automática CA3 y pantalla |
| **R4** Español claro | Frases cortas, trato de "usted", sin palabras técnicas | Revisión de textos y prueba con personas |
| **R5** 360 px y texto al 200 % | Las medidas crecen con la letra y no hay anchos fijos | CA4. Sin desplazamiento horizontal en el paciente ni en las 6 pestañas de enfermería |
| **R6** Teclado, contraste y estados | Todo es botón, enlace o casilla real. El foco siempre se ve. Cada estado tiene texto, no solo color | CA5 y CA6 |
| **R7** "Necesita ayuda" | Entra quien tiene su intervención en menos de 24 horas y algún paso crítico sin marcar | Prueba automática CA7 y pantalla |
| **R8** Sin servidor | Lee los JSON locales. Todas las pantallas avisan que son datos e instrucciones de ejemplo | Abierta con doble clic |
| **Norma Técnica N°231** (suma) | La dirección del centro y la especialidad se arman con los códigos y las listas oficiales | Pantalla |

### Criterios de aceptación

| Criterio | Qué se espera | Resultado |
|---|---|---|
| **CA1** | PAC-061, cirugía el 12-01-2027 a las 08:30: última comida a las 00:30 | Pasa. En pantalla: "Desde las 12:30 AM del 12 de enero de 2027" |
| **CA2** | PAC-061: llegar al centro a las 06:30 | Pasa. En pantalla: "A las 6:30 AM del 12 de enero de 2027" |
| **CA3** | PAC-061 cambia al 13-01-2027 a las 10:00 | Pasa. Cada paso muestra el antes y el después. Se prueba en Inicio, con "Modo demostración" y "Simular cambio de fecha de la cirugía" |
| **CA4** | 360 px con texto al 200 % | Pasa. La app parte con letra más grande que la normal, así que lo medí al 225 %, el doble de verdad |
| **CA5** | Marcar un paso solo con teclado | Pasa. Se escribe el código, se crea la clave, se llenan los datos y se marca "Ya lo hice", y siempre se ve el foco |
| **CA6** | Accesibilidad | Pasa. axe-core (WCAG 2.1 AA) da 0 errores en celular, celular con letra grande y computador |
| **CA7** | El 11-01-2027 a las 09:00 necesitan ayuda PAC-063, PAC-067 y PAC-070, y PAC-066 no | Pasa. En "Alertas" aparecen los tres (PAC-067 con etiqueta gris, explicada en la sección 2) |

**Una diferencia consciente:** el texto del medicamento es más corto que el oficial (sección 5). El archivo oficial no se cambia y las pruebas de CA1, que comparan horas, pasan igual.

## 4. Tecnologías usadas y arquitectura

Es una aplicación web hecha con HTML, CSS y JavaScript, sin librerías ni servidor propio.

| Archivo o carpeta | Qué hace |
|---|---|
| datos/ | Los JSON oficiales, sin modificar, más dos archivos míos: los textos en "usted" y las frases de "¿Por qué es importante?". `respaldo.js` es una copia para abrir la app con doble clic |
| logica.js | Las reglas, sin pantalla: horas (R1), siguiente paso (R2), cambio de fecha (R3), "Necesita ayuda" (R7) y dirección N°231 |
| app.js | Las pantallas de paciente, acompañante y enfermería, y lo que se guarda |
| index.html y estilos.css | La estructura y el diseño, pensados primero para el celular |
| demo.html, paciente.html y enfermeria.html | Las entradas: portada de la demostración, solo paciente y solo enfermería |
| sw.js y manifest.json | Para que funcione sin conexión y se pueda instalar |
| extra-supabase/ | Extra opcional: datos compartidos entre aparatos, solo ficticios |

**Por qué así.** El desafío pide trabajar con datos locales y sin servidor (R8), por eso la app es estática. Además, dejé las reglas y las pantallas en archivos separados, para cambiar y revisar cada una sin tocar la otra. Por ejemplo, "Necesita ayuda" es una sola función, y se prueba sin abrir la app.

**Una sola app con tres vistas.** En una sola aplicación puedo manejar todos los datos, pero con distintas versiones. La app arma el plan con los JSON y guarda en el navegador lo que marca cada persona, y las tres vistas leen ese mismo lugar. El paciente la usa en el celular y enfermería en el computador, adaptable a celular.

**Funciona sin conexión** después de la primera carga, porque en la sala de espera o en el traslado puede no haber señal. *Antes,* en mi celular, el navegador juntó la página nueva con una copia vieja del código. Ahora cada página pide siempre la versión vigente.

## 5. La vista del paciente

### Lo obligatorio y cómo lo resolví

El siguiente paso y el avance (R2) están explicados en la sección 2.

#### Las horas y los cambios de fecha

- **La app calcula las horas, no la persona.** Nunca dice "8 horas antes" y, si cambia la fecha, recalcula todo. *Por qué:* si la cirugía se atrasa un día, el ayuno debe empezar al día siguiente y a otra hora, y a muchos adultos mayores les cuesta ese cálculo.
- **Día de la semana, año, y AM o PM.** Las 12:00 dicen "del mediodía" o "de la medianoche". *Por qué:* las dos personas mayores no entendían si las 7 eran de la mañana o de la tarde. *Antes* probé "07:00 horas (7:00 a. m.)".
- **El cambio se avisa arriba, en un solo renglón.** En cada paso, la hora nueva va primero y la antigua, más chica, dice "Esa hora ya no vale". *Por qué:* si las dos se ven iguales, la antigua se puede leer como vigente.
- **Los pasos ya marcados se desmarcan,** con una explicación y un botón "Deshacer". *Por qué:* un ayuno que ya hizo no sirve para la fecha nueva. *Antes* seguía diciendo "Hecho".

#### Las palabras y el tono

- **Pasos críticos explicados en positivo:** "Este paso es clave para que su cirugía se pueda hacer el día indicado". *Por qué:* el paciente entiende por qué importa sin asustarse. *Antes* decía "su cirugía se puede suspender", que sonaba a amenaza.
- **"Cirugía" o "examen", según el caso.** *Por qué:* en la prueba con una persona mayor no se entendió bien "procedimiento", y una colonoscopía es un examen, no una operación. *Antes* usé "intervención", que es más genérica. En enfermería sigue así.
- **Trato de "usted" en toda la app.** *Por qué:* mantiene el respeto. A muchos adultos mayores no les gusta que los tuteen.
- **Palabras más simples.** El medicamento dice "Deje de tomar el medicamento que le indicó su médico. Si tiene dudas, pida ayuda", en vez de "anticoagulante", que usa el texto oficial. También dice "carnet de identidad" y no "cédula". Saqué las etiquetas "Hacer / No hacer / Llevar", porque parecían un botón.

#### Entrar y encontrar su plan

- **La pantalla pide solo el número de Historia Clínica, con "PAC-" ya escrito.** El paciente escribe 061. *Por qué:* es más fácil, porque el código de cirugía es más complejo. La app también acepta ese código, como pide la primera historia de usuario, en mayúsculas o minúsculas, con o sin guion.
- **Qué le harán, cuándo y dónde.** Va arriba, y el botón "¿Dónde me van a operar?" muestra la dirección, el piso y el mesón. *Antes* decía "¿Dónde es mi intervención?".
- **Menú con cuatro botones:** Inicio, Mi plan, Acompañante y Pedir ayuda, más un botón "Volver a mi plan" en las otras pantallas. *Por qué:* a una persona mayor le costó volver a encontrar los pasos después de compartir el plan. *Antes* el menú decía "Pasos".

#### Letra y accesibilidad

- **Pensada para quien ve poco.** Letra grande, zoom hasta 200 % sin perder nada y botones de unos 45 px, más fáciles de tocar con poca precisión. *Antes* algunas palabras largas se partían en cualquier letra.
- **Para quien usa teclado o lector de pantalla:** foco amarillo y negro muy visible, y el lector anuncia cuando se marca un paso. Cada estado dice su nombre ("Hecho", "Muy importante", "Antes", "Ahora"), porque el significado no puede depender solo del color.
- **Sin botón "Alto contraste".** Lo saqué de toda la app, porque a las dos personas mayores les generaba ruido. Los colores normales cumplen el contraste exigido.

### Lo extra que agregué

#### Acompañarlo en cada paso

- **Ícono, "¿Por qué es importante?" y "¿Cómo lo hago?".** Incluye los documentos que debe llevar y un espacio para anotar el medicamento. *Por qué:* para que el paciente y el acompañante entiendan la relevancia de cada paso.
- **Si se le pasó la hora.** El paso dice "Atrasado", en rojo, si pasó más de una hora, o desde los 10 minutos en la llegada al centro. Si después marca un paso muy importante, la app pregunta "¿Desde cuándo lo hizo?". Si fue tarde, no recuerda o no responde, enfermería sigue viendo la alerta. *Por qué:* antes, marcar "Ya lo hice" días después apagaba la alerta, aunque el medicamento no se hubiera suspendido a tiempo. Lo propuso la IA.
- **"Puede marcarlo antes, al acostarse",** solo en el ayuno que empieza de madrugada. *Por qué:* si el paciente se durmió a las 12 y tenía que estar en ayunas desde las 3, no tiene que despertarse para confirmarlo en la aplicación. *Antes* salía también en la llegada al centro, donde no tiene sentido.
- **Botón "Escuchar".** Lee el paso en voz alta. *Por qué:* le facilita la instrucción a un paciente con una dificultad visual muy severa. Lo propuso la IA y yo lo elegí.
- **Aplauso y mensaje de ánimo al marcar.** *Por qué:* es un refuerzo positivo de que está haciendo bien las cosas. Se apaga si el teléfono pide reducir el movimiento.
- **"En este proceso, usted cuenta con nuestro apoyo".** *Por qué:* el paciente se siente acompañado, pese a que es una aplicación: detrás hay alguien verificando si necesita ayuda. *Antes* decía "no está solo ni sola"; la cambié por una frase neutra.

#### Pedir ayuda y responder

- **Botón "Tengo una duda o necesito ayuda".** El paciente escribe su duda y elige si lo llaman a él o a su acompañante. A enfermería le aparece una campana. *Por qué:* un adulto mayor con dudas no debe quedarse solo, y puede sentir miedo o vergüenza de preguntar. La enfermera ya sabe a quién llamar y qué preguntar.
- **Confirmar o rechazar una fecha nueva.** "Sí, confirmo la nueva fecha" o "No puedo ese día". La respuesta le llega a enfermería.

#### La pantalla de inicio

- **Bienvenida y "Cómo se usa esta guía".** *Por qué:* para que sepa de inmediato qué va a ver, qué tiene que hacer y dónde pedir ayuda. *Antes* no decía para qué servía ese botón.
- **Botón "Más" cuando queda contenido abajo.** *Por qué:* muchas veces los adultos mayores ven la pantalla, dicen "ah, esto es todo" y no bajan. Lo vi con una persona mayor. Con el botón, entendió de inmediato que tenía que deslizarse. *Antes* decía "Hay más abajo ↓" y tapaba más texto.
- **Fecha y hora de hoy bajo el saludo.** *Por qué:* muchas veces los pacientes creen que hoy es 5 de enero, cuando en realidad es 4, y quizás tienen que suspender su medicamento mañana y no hoy. *Antes* decía solo la fecha.
- **Morado y azul del logo de UC CHRISTUS.** No encontré un manual de marca oficial. El morado (contraste 10,4:1) va en botones y títulos; el azul (3,99:1), solo en la barra de avance, que no es texto.

#### Sus datos

- **Clave de 4 números, simulada.** La crea la primera vez y la puede cambiar. *Por qué:* para asegurar el ingreso. *Antes* sugería los primeros números del RUT, para que fuera fácil de recordar, pero así es más fácil de adivinar.
- **Primero sus datos, después los pasos.** La primera vez completa su nombre, su teléfono y los datos de su acompañante. Al guardarlos, aparece su siguiente paso. *Por qué:* primero tiene que registrarse; es ilógico mostrarle los pasos antes. Además, sin esos datos enfermería no puede llamar ni se puede enviar el plan. *Antes,* en una versión, los pasos salían primero y los datos debajo. También saqué un botón "Lo completo después", que generaba ruido.
- **Un solo campo de teléfono, con "+56" ya escrito.** Acepta solo números, avisa si falta uno y reconoce si es celular o fijo. *Por qué:* es más fácil escribir solo los números. *Antes* había que elegir entre "Celular" y "Teléfono fijo", y en la prueba eso sobraba.
- **Nombres con mayúscula automática y solo letras.** *Por qué:* lo sugirió una de las personas mayores. Así no tiene que preocuparse de un detalle que parece mínimo, pero que a un adulto mayor le puede complicar.

#### El día de la intervención y el cierre

- **"¿Llegará más tarde de la hora?" y "Ya llegué al centro".** *Por qué:* enfermería sabe si el paciente viene en camino o ya llegó.
- **"¡Listo! Ya terminó su preparación".** Dice cuándo y dónde lo esperamos o, si es el mismo día, "Espere en la sala: enfermería le va a llamar". *Por qué:* faltaba una conclusión que le dijera al paciente que ya terminó y qué viene ahora.

## 6. El acompañante

### Lo obligatorio y cómo lo resolví

El desafío pide compartir el plan o verlo en una vista simple. Hice las dos cosas.

- **Su propia vista, "Compartir con mi acompañante".** Entra con el mismo número de Historia Clínica y ve cada paso. *Por qué:* si al adulto mayor se le complica, el acompañante puede seguir el plan. Descarté un perfil aparte, porque agregaba un paso extra.
- **Sin botón Imprimir.** Lo saqué porque la idea es no depender del papel.

### Lo extra que agregué

- **Enviar el plan por WhatsApp.** Se abre el chat del acompañante con toda la preparación escrita; si cambió la hora, eso va al comienzo. El paciente solo toca Enviar. *Por qué:* no hay que copiar nada, y el acompañante tiene que ver toda la preparación para poder ayudar. Que la mayoría use WhatsApp es una **hipótesis mía**: no tengo un dato oficial sobre adultos mayores en Chile. *Antes* había también un mensaje de texto y "Compartir de otra forma"; dejé un solo camino.
- **Sus datos desde el primer ingreso:** nombre, parentesco y teléfono. *Por qué:* puede ser que el paciente no conteste. Entonces llamo al familiar, él le pregunta y me confirma desde qué día y hora suspendió el medicamento.

## 7. La vista de enfermería

### Lo obligatorio y cómo lo resolví

- **La lista "Necesita ayuda" (R7).** Está en la pestaña "Alertas", con los teléfonos para llamar. Muestra a quien tiene su intervención en menos de 24 horas y un paso crítico sin marcar.

### Lo extra que agregué

#### Alertas de lo que puede suspender la intervención

- **Medicamento, ayuno y atraso,** con el registro de la llamada y lo que pasa después. Su orden y su porqué están en la sección 2.
- **Una tarjeta por paciente en "Alertas",** con todo lo que le falta. *Por qué:* así se hace una sola llamada. *Antes* el mismo paciente aparecía repetido en medicamento, ayuno y atraso. Lo propuso la IA en una revisión.

#### Cómo está organizada

- **Seis pestañas, una cosa en cada una.** *Por qué:* la enfermera organiza su jornada por día y hora, no paciente por paciente. *Antes* probé una pestaña "Hoy" con todo junto, pero quedaba demasiado larga.

| Pestaña | Qué muestra |
|---|---|
| **Hoy** | Los pacientes del día y lo que falta para cerrar cada uno |
| **Alertas** | Todos los avisos, primero la prioridad alta, y la lista "Necesita ayuda" |
| **Confirmar mañana** | La llamada del día antes |
| **Próximas intervenciones** | Un calendario semanal |
| **Por reagendar** | Lo que no se realizó y las fechas nuevas sin confirmar |
| **Ayuda y dudas** | Lo que pidieron los pacientes y las consultas al médico pendientes |

- **Fácil de leer.** Un aviso corto arriba, letra al 100 % y cada teléfono en su línea. *Por qué:* la información se veía amontonada, y hay enfermeras que ven poco.
- **Entrada separada, con usuario personal, clave y "Finalizar sesión" (simulado).** *Por qué:* evita que el paciente ingrese por error a otra sección. *Antes* el usuario era "enfermera", y no se sabía quién registraba.

#### Confirmar mañana: la llamada del día antes

- **Una sola llamada a cada paciente de mañana:** lo marcado se confirma y lo pendiente se recuerda. Elijo a quién llamé, paciente o acompañante, y queda anotado, porque eso es importante en el registro de enfermería. *Antes* se confirmaba sin decir con quién hablé. *Por qué:* una persona mayor puede marcar por error u olvidar un paso. Además, resuelvo dudas de última hora.

#### Reprogramar y "Por reagendar"

- **La app propone el primer cupo libre que cumple el tiempo de suspensión del medicamento.** Si la enfermera propone otro día y hora, la app revisa que cumpla. Los cupos son simulados.
- **Pestaña "Por reagendar".** Reúne las que no se realizaron, las de días anteriores sin registro de ingreso y las fechas que el paciente no ha confirmado. *Por qué:* quien no llegó debe quedar pendiente, no desaparecer, hasta que tenga otra fecha o se cierre con un motivo. Si se enfermó o el médico la suspendió, primero espera la autorización médica. Si no quiere operarse, no se le ofrece otro cupo.
- **"No se realizó", con el motivo.** Si se marca antes del día, el cupo queda libre para otro paciente. *Por qué:* muchas veces los pacientes no llegan por problemas de traslado, porque se enfermaron o porque decidieron a última hora no hacerse el procedimiento. Con el motivo puedo estar atenta a que no se repita. *Antes* decía "No se presentó", pero también la puede suspender el médico o el centro.
- **Al postergar, la guía no da indicaciones sobre el medicamento.** La IA propuso una frase sobre qué hacer y la rechacé: era un extra que el desafío no pide.

#### Dudas y consultas al médico

- **Una duda queda anotada hasta que se responde.** La enfermera escribe una observación o marca "Consultar con el médico", y después anota qué indicó y a quién se le avisó. *Por qué:* muchas veces los médicos no indican, o se les olvida indicar de forma clara, qué medicamento se debe suspender, y el paciente duda: "¿era este o este otro?". El detalle se abre en esa misma pantalla, a todo el ancho, y al terminar queda como "Duda resuelta"; *antes* llevaba a otra pestaña, y no es bueno que la pantalla vaya cambiando. *Antes* "Ayuda" y "Dudas pendientes" estaban separadas inútilmente.

#### La llegada al centro

- **Conexión con admisión (simulada).** Cuando el paciente toca "Ya llegué al centro", aparece una alerta verde con la hora y el botón "Ingresó". Si no lo marcó, la enfermera puede anotar "Viene en camino" o "Ya llegó" por él. *Por qué:* veo quiénes llegaron, quiénes no y a quién tengo que llamar, sin estar revisando papeles. Al marcar "Ingresó", o si el paciente avisó que llegó, "Llegar al centro" deja de aparecer como pendiente en "Alertas". *Antes* seguía ahí aunque ya hubiera llegado; lo noté usando la app.

#### Llamar sin buscar

- **Teléfonos del paciente y del acompañante junto a cada aviso.** *Por qué:* no hay que buscar la ficha en otro programa. Si el número está malo o cambió, lo corrijo ahí mismo.
- **Los avisos bajan a medida que llamo.** Quien ya fue llamado pasa a "Ya llamados" y, si pide ayuda otra vez, vuelve a contar. *Por qué:* veo de un vistazo cuántos me quedan.
- **Buscar a un paciente por su código.** *Por qué:* si alguien llama a recepción preguntando "¿y cuándo es mi cirugía?", le pido su código, lo busco y le doy la explicación. Lo propuso la IA y yo lo elegí.

#### Ver la semana y dejar registro

- **Calendario de lunes a domingo, como una agenda por día.** Al elegir un día, abajo aparece el detalle de sus pacientes. *Antes* se listaban los de toda la semana. Lo reprogramado va en otro color, con la palabra "Reprogramada" y la fecha de antes. *Por qué:* quería ver la semana completa.
- **Registro de acciones de enfermería, que se llena solo.** Cada acción dice la fecha con el año, la hora en formato de 24 horas y quién la registró, por ejemplo "Registró: Katherine Azócar G.". Cada llamada queda en una sola anotación: a quién se llamó, qué confirmó y si se resolvió la duda. *Antes* la misma llamada se repetía en varias líneas. *Por qué:* que al menos quede lo que enfermería ha hecho, y lo más completo posible: "9 de enero", sin año, no dice de cuál. *Antes* había un "Resumen para la ficha", para copiar, que era un paso extra. No es el registro clínico.

## 8. Lo que une las vistas y la demostración

- **Las dos vistas se conectan (extra).** Si el paciente no marcó algo, pero la enfermera lo confirmó, le aparece marcado, con "Lo marcó enfermería". Si se reprograma, ve la nueva fecha. *Por qué:* la idea es separar lo del paciente de lo de la enfermera, pero que ambos muestren los mismos datos.
- **Base de datos compartida, con Supabase (extra).** *Por qué:* quería que la enfermera viera, por ejemplo, que el paciente pidió ayuda desde su propio celular. Trae cambios cada 15 segundos y, si se corta internet, los guarda y los envía después. Es aparte: sin ella la app funciona igual, y las vistas se conectan solo en el mismo navegador.
- **Enlace de prueba que no guarda datos, `paciente.html` (extra).** *Por qué:* quiero que las personas la prueben sin miedo a dejar sus datos. *Antes* también guardaba en la base compartida; lo detectó una prueba automática.
- **Portada de la demostración (extra).** *Por qué:* para probar las dos vistas desde un mismo enlace. *Antes* había más simulaciones de enfermería; dejé una sola, porque ya muestra lo que pide el desafío y los extras.
- **Sin el logo de UC CHRISTUS.** Dice "Prototipo con datos ficticios". *Por qué:* lo que piden es un prototipo, así que el logo no corresponde.

**Para configurar la base compartida:** en Supabase se corren `tabla.sql` y `datos-ejemplo.sql`, y en `config.js` van la dirección del proyecto y la clave pública. La clave secreta nunca se usa ni se publica. Si `config.js` queda vacío, la base se apaga. Todo está en la carpeta [extra-supabase](extra-supabase).

## 9. Alternativas que descarté

- **Mostrar la lista completa al inicio.** Obligaba al adulto mayor a buscar cuál paso le toca.
- **Tres apps separadas.** Habría que mantener tres sistemas y los datos se pueden desordenar.
- **Chat con enfermería.** Un adulto mayor que no se maneja con el celular prefiere llamar o que lo llamen.
- **Notificaciones reales.** Están fuera del alcance del desafío. Los avisos se ven dentro de la app.
- **Un solo archivo,** como mis apps anteriores. Separado se puede explicar mejor y revisar por partes.
- **Puntos y premios,** como en mi app anterior, Primer Paso. Aquí dejé solo un mensaje de ánimo.

## 10. Cómo la probé

### Con personas

La probaron cuatro personas: dos personas mayores, de 67 años cada una, y dos menores de 40 años.

**Las dos personas mayores.** Usaron la vista del paciente, y después les pregunté:

- A las dos les quedaron claros los pasos y la letra, no les costó usarla y no les quedaron dudas.
- A las dos les pareció una excelente idea enviar el plan por WhatsApp: el mensaje ya sale escrito y es apretar dos botones.
- Cuando les pregunté qué pasaría si les cambiaban la hora, ambas entendieron que la app sola cambia el horario en que deben empezar cada paso.
- Una entendió de inmediato que tenía que deslizarse por la pantalla para ver más.
- Las dos la aprobarían para usarla con pacientes.

También me hicieron acotaciones, y cada una terminó en un cambio:

| Qué me dijeron | Quién | Qué cambié |
|---|---|---|
| No sabían si las 7 eran de la mañana o de la tarde | Las dos | Horas con AM y PM |
| "Alto contraste" les generaba ruido | Las dos | Saqué el botón |
| "Procedimiento" no se entendía bien | Una | "Cirugía" o "examen" |
| Le costó volver a los pasos después de compartir el plan | Una | Botón "Volver a mi plan" |
| El teléfono debía ser un solo dato, sin opciones | Una | Un solo campo |
| Mejor "carnet de identidad" que "cédula" | Una | Cambié la palabra |
| Que los nombres se pongan solos con mayúscula | Una | Mayúscula automática |

**Las dos personas menores de 40 años.** Probaron versiones anteriores, con el cambio de hora, y respondieron un formulario:

- Las dos encontraron la nueva hora de llegada, las 8:00 de la mañana, y compartieron el plan.
- Dijeron que no les costó usarla y la aprobarían como está.
- Una creyó al principio que servía para reagendar, y escribió: "El principal problema fueron las instrucciones entregadas". Lo entendí como un problema del mensaje con que les pedí probarla, no de la app.

**Lo que falta.** Son solo cuatro personas: no demuestra que a todas las personas mayores les resulte fácil. Falta probarla con más gente, incluida otra enfermera, para tener más opiniones.

### Mi revisión y las pruebas automáticas

- **Mi propia revisión:** recorrí la app completa como paciente y como enfermera, en el celular y en el computador, y ahí encontré la mayoría de los cambios. En mi teléfono, con versiones anteriores a la final, envié el plan por WhatsApp y comprobé el zoom al 200 %: el texto se reacomoda sin cortarse.
- **Seguridad y uso intensivo:** pedí revisar la app "como si fuera un atacante" y pensando en un hospital con más de 1000 pacientes al año. El detalle está en [revision-seguridad-y-escala.md](revision-seguridad-y-escala.md).

Las pruebas automáticas las preparó y las corrió la IA. La regla fue repetirlas después de cada mejora, antes de seguir. La versión que entrego es la 70. La última corrida completa de los recorridos fue en la 69; después corregí la llegada al centro, y en la 70 se repitió lo que ese cambio tocaba:

| Prueba | Qué revisa | Resultado |
|---|---|---|
| Reglas (`node pruebas.test.js`) | Compara la app con los resultados oficiales de CA1, CA2, CA3 y CA7 | 14 de 14, en la versión 70 |
| Criterios en pantalla | CA1 a CA7, uno por uno, como los vería una persona | Pasan los 7, en la versión 70 |
| Recorridos con un navegador automático (Playwright) | Ingreso, cambio de fecha, atrasos, pedido de ayuda, llamadas, calendario, registro, uso sin conexión y enlace de prueba | Versión 69: 58 recorridos. 55 pasaron a la primera, 2 al repetirlos (en uno se corrigió la prueba) y 1 falló porque revisaba el orden antiguo de la pantalla de datos, que ya cambié. Versión 70: se repitieron los que tocan el último cambio y se agregó uno nuevo; todos pasaron |
| Accesibilidad (axe-core, WCAG 2.1 AA) | 51 vistas: celular, celular con la letra al doble y computador | 0 errores, sin desplazamiento horizontal, en la versión 70 |
| Revisión final aparte, hecha por la IA como paciente, enfermera y jurado | Las 42 horas de los planes contra otro cálculo, los límites de "Necesita ayuda", el uso sin conexión, abrir con doble clic, claves correctas e incorrectas y datos guardados por la versión anterior | Aprobada en la versión 67. En la 70 se repitieron las 42 horas y los límites de "Necesita ayuda": coinciden |

Solo la primera está en el repositorio. Se puede repetir con ese comando, que al final muestra el total, cuántas pasaron y cuántas fallaron.

**Cuántas veces se probó.** Estos son los recorridos automáticos de la última etapa, hasta la versión 67; los de la 69 y la 70 no están sumados. Los de antes no quedaron guardados, y las veces que la probé yo a mano no las conté.

| Veces que se corrieron | Pruebas en total | Pasaron | Fallaron |
|---|---|---|---|
| 35 | 1.218 | 1.132 | 86 |

Algunas corridas se cortaron a la mitad. Después de cada una con fallas se cambió la app o la prueba, y se volvió a correr.

**Lo que no se probó:** la base compartida entre dos teléfonos reales a la vez. Las pruebas automáticas corren sin ella.

### Casos límite

Varios ya están en su tema: el caso a 25 horas de la intervención y el medicamento suspendido tarde (sección 2), el ayuno de madrugada y el teléfono mal escrito (sección 5), el corte de internet (sección 8) y la clave equivocada varias veces (sección 12). Los demás son estos:

| Caso límite | Resultado |
|---|---|
| El mismo número en dos códigos ("4821") | Abre al paciente correcto. Antes se veía el plan de otra persona |
| Dato dañado o falso en la base compartida | Se ignora. La pantalla no queda en blanco y ningún código se ejecuta |
| 1000 pacientes ficticios | Enfermería abre en 0,2 segundos. Antes tardaba 15 |
| Pantalla abierta mucho rato | Los avisos se recalculan solos, sin borrar lo que se está escribiendo |
| Cambio de hora de abril y septiembre | Algunos pasos quedan corridos una hora. No lo cambié: hay que decidirlo con criterio clínico |

*Los errores corregidos están en la sección 11. Las capturas y los videos se entregan en la plataforma del desafío.*

## 11. Uso de IA

**Yo no escribí el código. Lo escribió la inteligencia artificial, Claude (Anthropic), siguiendo las instrucciones que le fui dando.** Qué incluir, qué sacar y qué priorizar lo decidí yo. También la usé para las pruebas y este README. No sé programar propiamente tal, y es algo que sé que tengo que aprender.

**Cómo la guié y la supervisé.** Le pasé las reglas, los criterios y los datos oficiales, y le recalqué que debía cumplirlos. En todo momento supervisé: en cada iteración probé la app, la comparé con los criterios, tomé mis propias capturas y pedí mejoras.

**La usé como creadora y también como evaluadora.** Le pedí que evaluara la app como enfermera, como jurado y como paciente. Esas evaluaciones las hizo la IA y no reemplazan la prueba con personas.

### Mis decisiones en números

Llamo decisión a cada cosa que se definió sobre la app: qué poner, qué sacar o cómo mostrarlo. En total registré 268. Esta tabla muestra de quién partió cada una:

| De quién partió | Decisiones |
|---|---|
| De mí: lo pedí, lo elegí o nació de algo que observé | 215 |
| De la IA: me lo propuso, y lo acepté o lo ajusté | 28 |
| De la IA: me lo propuso, y lo rechacé, como el "Resumen para la ficha" | 4 |
| De la IA: arreglos que hizo sin pedirme confirmación | 21 |
| **Total** | **268** |

Estas son las mismas 268 decisiones, separadas por tema. Se lee así: en enfermería se tomaron 59 decisiones en total; de esas, 47 partieron de mí y 12 de la IA.

| Tema | Decisiones en total | Partieron de mí | Partieron de la IA | Un ejemplo |
|---|---|---|---|---|
| Organización de enfermería | 59 | 47 | 12 | Un usuario personal, para saber quién registra |
| Alcance, pruebas, documentos y entrega | 54 | 43 | 11 | Marcar los extras como extras |
| Diseño y lectura fácil | 46 | 37 | 9 | El siguiente paso, siempre primero |
| Criterio clínico y alertas | 28 | 27 | 1 | Confirmar desde cuándo está en ayuno |
| Datos, seguridad y técnica | 28 | 23 | 5 | No sugerir el RUT como clave |
| Palabras y tono | 24 | 19 | 5 | Explicar los pasos críticos sin asustar |
| Acompañante y comunicación | 18 | 14 | 4 | Enviar el plan por WhatsApp |
| Accesibilidad | 11 | 5 | 6 | Zoom hasta 200 % sin perder nada |
| **Total** | **268** | **215** | **53** | |

Donde más decidí yo fue en el criterio clínico: 27 de 28 partieron de mí. Donde más me apoyé en la IA fue en la accesibilidad: 6 de 11 partieron de ella.

### Cómo fui mejorando la app cuando ya estaba armada

La primera versión cumplía las reglas y los criterios con los datos oficiales. Desde ahí, cada vuelta fue igual: la miraba en pantalla, pedía un cambio, lo probaba, y decidía si se quedaba, se ajustaba o se sacaba. Después se repetían las pruebas de los criterios, para no romper lo que ya funcionaba. Voy en la versión número 70, que es la que entrego.

| Cómo la revisé | Qué encontré | Qué cambió |
|---|---|---|
| Como enfermera | El aviso a 24 horas llegaba tarde para el medicamento | Alerta apenas vence la hora del paso |
| Como paciente | El siguiente paso quedaba abajo y había información repetida | El paso arriba, y sin lo repetido |
| Con revisiones de seguridad y accesibilidad | Al escribir solo el número, se podía abrir el plan de otra persona | Se corrigió la búsqueda del código |
| Como jurado | Al cambiar la fecha, el ayuno seguía marcado como hecho | Los pasos se desmarcan y se explica por qué |
| Con personas mayores | No se sabía si las 7 eran de la mañana o de la tarde, y "procedimiento" no se entendía bien | AM y PM, y palabras más simples |
| De nuevo como enfermera, al final | El registro no decía a quién se llamó ni quién lo anotó | Registro completo, con nombre, año y hora |

### Qué corregí y qué acepté

**Qué corregí.** Revisé el resultado en pantalla y pedí cambiar lo que fallaba o no servía. Además de los cambios de diseño, que están en cada tema, estos fueron errores, que encontré yo o que aparecieron en las pruebas:

- **De conexión entre las vistas:** el pedido de ayuda y la respuesta "No puedo ese día" no le llegaban a enfermería.
- **Al usar la app:** el ingreso no reconocía minúsculas, el botón del lugar no hacía nada la primera vez, "Deshacer" no volvía al cambio anterior y el foco del teclado se perdía después de marcar "Ingresó".
- **De datos:** la fecha de suspensión del medicamento venía escrita de antemano, y ahora la anota la enfermera. Además, la IA reprogramó a PAC-061 como ejemplo, y lo cambié a PAC-064 para que se siguieran viendo los criterios obligatorios.

**Lo que propuso y acepté,** además de lo señalado en cada tema: separar los cálculos para probarlos solos, revisar con axe-core y dejar de agregar funciones (sección 1). Esto último salió de un "comité" de puntos de vista, una instrucción que yo había creado antes para las decisiones importantes.

**Este README.** El borrador lo redactó la IA con la información que yo le entregué. Yo lo revisé y di la justificación de cada decisión.

**Tiempo.** Unas 8 horas en las dos primeras sesiones, y después seguí iterando hasta la entrega. No incluye el tiempo fuera del chat.

## 12. Supuestos, límites y seguridad

### Supuestos

- Lo que los datos no traen no se inventa: teléfonos, nombres, médicos, qué medicamento es, pabellón ni RUT.
- Las fechas no traen zona horaria; la app las lee como hora de Chile, la del aparato.
- Si la hora de la intervención ya pasó, el paciente no entra en "Necesita ayuda".
- **Paso marcado no es paso comprobado.** Por eso enfermería llama para confirmar.

### Límites

- **Es simulado:** el ingreso con clave (la demostración acepta cualquiera, incluso 1234), los cupos y la llegada a admisión. No está conectada a ningún sistema del hospital.
- **Lo que debe validar el equipo clínico:** las prioridades de las alertas, el texto del medicamento y las frases de "¿Por qué es importante?", que son de ejemplo. También falta el detalle de cómo hacer la ducha.
- **Quien no usa WhatsApp** no puede enviar el plan desde la app.
- **No he medido si reduce suspensiones.** Es lo primero que habría que evaluar.

### Seguridad

- **No es seguridad real.** Sin servidor, alguien con conocimientos podría leer los datos sin pasar por la clave.
- **Lo que sí apliqué:** la clave no se guarda como texto; después de 5 errores hay que esperar cada vez más, y al décimo se bloquea. Me basé en las guías de [NIST](https://pages.nist.gov/800-63-4/sp800-63b.html) y [OWASP](https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html).
- **Mantuve 4 números y no 6,** para que el adulto mayor pueda recordarla.
- **La base compartida es abierta:** quien abra la demostración puede leerla y cambiarla, pero no borrarla. Por eso solo lleva datos ficticios.

### Para usarla con pacientes reales

Harían falta un servidor con ingreso verdadero, un usuario propio para cada enfermera (la demostración trae uno solo, de ejemplo), un registro de quién entró a cada ficha, y respaldo y protección de los datos, porque la información clínica es reservada.

**Mejoras que haría después:** que enfermería vea desde la ficha clínica las alergias a medicamentos, los antecedentes mórbidos y los medicamentos que toma cada paciente; que el registro de acciones de enfermería pase a esa ficha; un perfil propio para el acompañante; y recibir el ingreso desde admisión.
