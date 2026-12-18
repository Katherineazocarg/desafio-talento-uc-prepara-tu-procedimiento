# Mi Guía de Preparación

> **BORRADOR.** Lo armó la IA a partir de mis decisiones. Lo reviso y lo reescribo con mis palabras antes de entregar. Lo que dice *[pendiente]* todavía no está hecho.

Problema 4 de UC CHRISTUS Talento: "Prepara tu procedimiento: la guía del paciente y su familia".

## 1. El problema que prioricé

Pensé primero en **un adulto mayor que no se maneja con el celular y ve poco**. La hoja impresa de tres páginas le exige leer todo y calcular horas ("8 horas antes de las 08:30"). Ahí se equivoca, y la cirugía se suspende.

Por eso la historia que puse al centro es: *"Como paciente, quiero ver ahora mismo qué es lo siguiente que debo hacer."* Todo lo demás (plan completo, acompañante, enfermera) se arma alrededor de esa pantalla.

## 2. Cómo pensé la solución

1. **Una sola app con tres vistas** (paciente, acompañante y enfermera), porque las tres personas miran los mismos datos. Así no hay que mantener tres sistemas.
2. **Primero el celular** (360 px). Después reviso que en escritorio también se vea bien.
3. **Una sola cosa importante por pantalla**: la hora de la cirugía y el siguiente paso, con un botón grande "Ya lo hice".
4. **La app calcula las horas**, no la persona. Muestra "Desde las 00:30 del 12 de enero", nunca "8 horas antes".
5. **Zoom hasta 200 % sin perder nada**, pensando en personas con muy poca visión.
6. **Avisos dentro de la app.** El enunciado deja fuera el envío real de notificaciones, así que el recordatorio al paciente y la alerta a la enfermera se ven al abrir la app.
7. **El paciente puede pedir ayuda**: toca "Pedir que me llamen", elige si llaman a él o a su acompañante y escribe su duda. Aparece en la lista de la enfermera.
8. **El acompañante desde el primer momento**: al entrar se explica que debe venir con un adulto y se piden nombre, parentesco y teléfono.
9. **Sin conexión** después de la primera carga, porque en la sala de espera o en el traslado puede no haber señal.

## 3. Qué quité para que encuentre su siguiente paso más rápido

*(Pregunta de defensa del Build Day)*

Más que sacar cosas, escogí que cada paso esté en una pantalla, dándole la información relevante que necesita el usuario, con una letra que pueda leer sin problemas. Pensé en que a una persona mayor le puede costar seguir varias cosas a la vez en una pantalla chica de celular; si ve solo lo que tiene que hacer ahora, con su día y su hora, sabe qué hacer sin perderse. *[Revisar: agregar algo que yo haya visto en personas mayores, si corresponde.]*

Partí de una app mía, **Primer Paso**, un gestor de tareas con subtareas, fechas, barra de avance, pomodoro, mascota y puntos. Reutilicé la idea de "pasos que se marcan" y el avance. Quité:

- El tema oscuro con colores neón: no cumple el contraste que necesita una persona con baja visión.
- La mascota, los puntos y el pomodoro: distraen y no ayudan a llegar a la cirugía.
- La lista larga como pantalla de inicio: el inicio muestra **solo el siguiente paso**. La lista completa queda en "Todo mi plan".
- El orden de la pantalla: el siguiente paso y el avance quedaron arriba de todo (R2); los avisos y los datos de la cirugía van después.
- Los botones de demostración, que juntos ocupaban espacio: quedaron en un solo panel cerrado "Modo demostración".

## 4. Decisiones de diseño

| Decisión | Por qué |
|---|---|
| Texto base de 18 px y medidas en `rem` | Si la persona agranda la letra, todo crece junto y nada se corta (R5). |
| Fondo blanco, texto casi negro, azul oscuro | Contraste muy por sobre el mínimo 4.5:1 de WCAG 2.1 AA (R6). |
| Cada estado dice su nombre: "Hecho", "Muy importante", "Antes / Ahora" | El significado no depende solo del color (R6). |
| Botones y casillas grandes (mínimo 48 px) | Más fáciles de tocar con poca precisión. |
| Foco amarillo y negro muy visible | Quien usa teclado siempre ve dónde está (CA5). |
| Al marcar un paso, un lector de pantalla lo anuncia | Para personas que usan lector de pantalla. |
| Frases cortas, trato de "usted", sin palabras técnicas | Español claro (R4). |
| Cambio de fecha: aviso arriba y cada paso con "Antes" tachado y "Ahora" | Se ve exactamente qué cambió (R3). |
| Enfermería: ve a quién llamar (paciente o acompañante, con su teléfono), la duda y qué pasos faltan; registra "Ya llamé" | El objetivo es llamar y ayudar (R7). Los datos oficiales no traen teléfonos, por eso los deja el paciente. |
| Arriba: "Su intervención es: …" con día y hora, y botón "¿Dónde es mi intervención?" | El paciente sabe de inmediato qué le harán, cuándo y dónde. |
| Enfermería: observaciones por paciente (botones rápidos "Consultar con el médico", "Volver a llamar…" y texto libre) | La enfermera deja registro de lo que falta hacer. |
| Enfermería en seis pestañas: "Agenda de hoy" (reloj con la hora actual; la enfermera marca "Ingresó" o "No se presentó" (con el motivo), y recibe un aviso 🔔 cuando el paciente avisa que llegó; **esto es un extra, el desafío no lo pide**), "Alertas" (lo clínico: medicamento sin suspender, la lista "Necesita ayuda" de R7 y pasos vencidos, con ⚠️ y número de pacientes), "Próximas intervenciones" (por día y por hora), "Verificación de preparación" (llamada a los pacientes de mañana, con contador; **también es un extra: el desafío solo pide la lista "necesita ayuda" de R7**) "Reprogramadas" (intervenciones con fecha cambiada: antes, ahora, motivo y quién la cambió) y "Ayuda" (solo los pacientes o acompañantes que pidieron que les llamen, con 🔔 y número). Separé "Alertas" de "Ayuda" para que lo que el paciente pide no se mezcle con lo que detecta la app. Si el paciente no llega, la alerta sube según los minutos de atraso (ver sección 11.2). En computador las tarjetas van en dos columnas; en celular, en una | La enfermera organiza su jornada por día y hora, no paciente por paciente, y no se le pasa un pedido de ayuda. El ingreso es simulado (no hay sistema real de admisión). Después de este extra decidí no agregar más funciones y enfocarme en lo obligatorio. Los datos no traen pabellón, así que no se muestra. |
| Enfermería (extra, idea mía): llamada del día antes a **todos** los pacientes que se intervienen mañana, en la pestaña "Verificación de preparación", con la lista de pasos (marcado: confirmar; sin marcar: recordar) y el botón "Llamada hecha y pasos verificados" (una sola llamada) | Una persona mayor puede marcar por error o olvidar un paso. No cambia el resumen "Necesita ayuda" (CA7). |
| Entrada de enfermería separada (`enfermeria.html`) | El paciente no ve la pantalla de enfermería. |
| Cada paso crítico explica, en tono amable: "Este paso es clave para que su cirugía se pueda hacer el día indicado." | El paciente entiende por qué importa sin asustarse. Primero escribí "su cirugía se puede suspender", pero sonaba a amenaza y lo cambié. |
| Fechas con día de la semana y año: "El martes 12 de enero de 2027, a las 08:30 horas" | Evita confusiones de fecha en una persona mayor. |
| Al ingresar el código se muestran "Sus datos" (N° de historia clínica, código, intervención, día y hora, lugar, acompañante) para que el paciente confirme que es su plan; después quedan en "Ver mis datos" | Solo se muestran los datos que traen los archivos; no se inventa RUT, nombre ni fecha de nacimiento. Una versión real necesitaría inicio de sesión para proteger estos datos (fuera de alcance). |
| Pasos críticos marcados "Muy importante"; si a menos de 24 h siguen sin marcar, **al mismo tiempo** el paciente ve un aviso con botón "Pedir ayuda" y la enfermera recibe un aviso 🔔 arriba de su pantalla, un contador en su entrada y el detalle de qué paso falta y cuántas horas quedan | Lo más grave (ayuno, medicamento) no puede pasar desapercibido para ninguno de los dos (R7). |
| Frase "En este proceso, usted cuenta con nuestro apoyo" junto al botón de ayuda | Un adulto mayor puede sentir miedo o vergüenza de preguntar; la app le recuerda que tiene apoyo. Primero usé "no está solo ni sola"; después la cambié por una frase neutra, sin doble género. |
| Al marcar un paso: 👏 "¡Bien hecho! Está más cerca de su cirugía. Su equipo le espera." con una animación suave | Idea mía para dar ánimo. Es un mensaje de apoyo, no puntos ni premios como en Primer Paso. No parpadea, no bloquea la pantalla, se apaga si el teléfono pide "reducir movimiento" y el lector de pantalla lo lee. |
| Cada paso tiene un ícono (💊 medicamento, 📄 documentos, 🧼 ducha, 🍽️ comida…) y una frase corta "¿Por qué es importante?" | Se reconoce el paso de un vistazo y se entiende para qué sirve. Los íconos son decorativos: el lector de pantalla los salta. Las frases son de **ejemplo** (archivo `detalles_pasos.json`, creado por mí) y las debe validar el equipo clínico. |
| "¿Cómo lo hago?" desplegable: lista de documentos y un campo para anotar el nombre del medicamento que le indicó su médico | Los datos oficiales no dicen qué medicamento ni qué jabón; no los inventé. El paciente anota el suyo. |
| Al pedir ayuda elige "a mí" o "a mi acompañante" y puede escribir su duda | La enfermera llama a la persona correcta y ya sabe qué preguntar. |
| El paciente puede dejar nombre, parentesco y teléfono de su acompañante | Enfermería sabe a quién llamar. |
| Botón rojo "Tengo una duda o necesito ayuda" en el inicio | Un adulto mayor con dudas no debe quedarse solo; la enfermera ve "Pidió que le llamen". |

## 5. Alternativas que descarté

- **Hacer tres apps separadas** (paciente, acompañante, enfermera): más trabajo y datos que se pueden desordenar.
- **Notificaciones reales** (push o SMS): están fuera del alcance del desafío.
- **Mostrar el plan como lista desde el inicio**: obliga al adulto mayor a buscar cuál le toca.
- **Mostrar los pasos como "X horas antes"**: obliga a calcular.
- **Chat con enfermería dentro de la app**: un adulto mayor que no se maneja con el celular prefiere llamar o que lo llamen.
- **Solo un archivo HTML**, como mis apps anteriores: lo separé en `index.html`, `estilos.css`, `logica.js` y `app.js` para poder probar los cálculos por separado y explicarlo mejor.

## 6. Lo que decidí con mi propio criterio

*[Revisar y reescribir con mis palabras: por qué tomé cada decisión.]*

**Extras que el desafío no pide** (los agregué pensando en el paciente mayor, su familia y la enfermera):
- Botón "Pedir ayuda": el paciente elige si llaman a él o a su acompañante y escribe su duda; enfermería lo ve con una campana 🔔. También sirve para lo mismo que las observaciones: resolver dudas, como cuál medicamento suspender.
- Frase "En este proceso, usted cuenta con nuestro apoyo" (antes "Usted no está solo ni sola en este proceso") en la bienvenida, el inicio y Pedir ayuda. De esta forma el paciente se siente acompañado en el proceso, pese a que es una aplicación. Tiene la certeza de que puede pedir ayuda en cualquier momento y de que detrás de esta tecnología hay alguien que está verificando si realmente necesita ayuda.
- Aplauso con mensaje de ánimo al marcar un paso. El aplauso y marcar lo que ya está hecho le dan una especie de recompensa, un refuerzo positivo de que está haciendo bien las cosas.
- En cada paso: ícono, "¿Por qué es importante?" y "¿Cómo lo hago?" (lista de documentos y un espacio para anotar el medicamento). Lo agregué para que el paciente y el acompañante entiendan la relevancia de cada paso.
- Datos del acompañante desde el primer ingreso (nombre, parentesco y teléfono). Es relevante porque a veces los adultos mayores se pueden confundir o no entender las instrucciones; así, en caso de cualquier cosa, se tienen los datos del acompañante. Y si al adulto mayor le resulta incómodo que la enfermera lo llame, puede escoger que llamen a su acompañante. El acompañante puede ingresar con el mismo número de Historia Clínica del paciente si al adulto mayor se le complica. [Revisar] Al principio la bienvenida lo decía ("¿Es acompañante?…"), pero lo saqué para que esa pantalla quedara más simple. Pensé en un perfil aparte para el acompañante (con número de paciente y código de cirugía), pero lo dejé como mejora futura: agregaba un paso extra y un ingreso real con clave está fuera del alcance. **Por qué pido también el teléfono del acompañante:** puede ser que el paciente no conteste. Si es necesario marcar o confirmar algo (por ejemplo, al paciente se le olvidó anotar que suspendió el medicamento), lo llamo y, si no me contesta, llamo al familiar. Él le pregunta y me confirma que lo suspendió desde el día y la hora que le dijeron. Así la enfermera lo puede marcar y queda comprobado.
- "Sus datos" al entrar, y el nombre del paciente si lo escribe (los archivos no lo traen, no se inventa). Lo decidí por la misma razón que los datos del acompañante.
- Enfermería: observaciones por paciente, llamada del día antes para verificar cada paso, agenda por día y hora en pestañas, ingreso a admisión ("Ingresó" / "No se presentó", con el motivo) con reloj, y la pantalla de enfermería separada de la del paciente.
  - **Verificación del día antes:** la dejé de forma adicional porque es importante chequear la preparación previa. Además sirve para recordar la cirugía el día previo, recordar la hora de llegada y verificar si el paciente efectivamente comprendió todo o si tiene alguna duda, al igual que el familiar. También es para evitar la suspensión: volver a corroborar los pasos asegura que el paciente llegue bien preparado el día de su intervención.
  - **Observaciones:** las añadí porque algunos pacientes pueden tener dudas. Muchas veces los médicos no indican, o se les olvida indicar de forma clara, qué medicamento se debe suspender. Así queda una nota para que la enfermera corrobore, por ejemplo, qué medicamento debe suspender el paciente. Muchas veces los pacientes dudan ("¿era este o este otro?"), y cuando uno llama o pregunta, puede corroborarlo.
  - **Entrada diferenciada de enfermería:** evita que el paciente se confunda e ingrese por error a otra sección. La idea es separar lo del paciente de lo de la enfermera, pero que ambos muestren los mismos datos. Además, las dos vistas se van retroalimentando: si el paciente no marcó algo, pero la enfermera lo marcó, al paciente también le indica que ya está marcado. Y si enfermería decide reprogramar la intervención porque el paciente no cumplió con la preparación, al paciente le avisa la nueva fecha de intervención y los nuevos pasos a seguir. *[En esta demostración las dos vistas comparten los datos del mismo navegador; entre el celular del paciente y el computador de la enfermera se necesitaría un servidor, que está fuera del alcance (ver sección 12).]*

**Cómo decidí hacer lo que sí pide el desafío:**
- Una sola app con tres vistas (paciente, acompañante y enfermera). En una sola aplicación puedo manejar todos los datos, pero con distintas versiones: los datos que ingresa el paciente los ve enfermería y también el acompañante.
- Paciente en celular; enfermería en computador, adaptable a celular.
- Zoom al 200 % pensando en personas con muy poca visión.
- Trato de "usted" en toda la app, también en los textos oficiales. Igual que la frase "usted cuenta con nuestro apoyo", busca que el paciente se sienta acompañado aunque sea una aplicación.
- Pasos muy importantes explicados en positivo ("clave para que su intervención se pueda hacer el día indicado") en vez de asustar. También es para que el paciente se sienta acompañado y no solo, y reciba un refuerzo positivo.
- Aviso a la enfermera **al mismo tiempo** que el paciente ve que le falta un paso importante. Es para evitar retrasos. No tiene sentido que a la enfermera le llegue, el mismo día de la cirugía, el aviso de que el paciente no suspendió el medicamento hace 4 días. Tiene que ser una notificación real y a tiempo, para que ella pueda intervenir, evitar la suspensión de la cirugía y brindar la ayuda de forma oportuna, asegurando el acceso, la oportunidad y la atención del paciente en su procedimiento. La idea es que el paciente no llegue mal preparado y que por eso no se suspendan las cirugías. Por eso agregué, como extra, la lista "Pasos muy importantes vencidos sin marcar": enfermería ve el aviso apenas pasa la hora del paso (por ejemplo, suspender el medicamento 7 días antes), y no recién a menos de 24 horas. La lista "Necesita ayuda" que pide R7 no cambia.
- La palabra "intervención", el día de la semana y el año en las fechas, y "08:30 horas".
- Recálculo automático cuando cambia la fecha (R3), mostrando la hora anterior y la nueva. Lo prioricé porque a muchos adultos mayores les cuesta recalcular tiempos o se pueden confundir. Por ejemplo, si la cirugía se atrasa un día, el ayuno debe empezar al día siguiente y a otra hora, y la ducha con jabón también cambia de hora. Así el paciente identifica qué debe hacer realmente pese a los cambios, y la enfermera puede verificarlo.
- El código se acepta con mayúsculas o minúsculas, con o sin guion. Lo decidí porque al momento de escribir, a un adulto mayor se le puede complicar poner el texto en mayúscula o minúscula; así la app identifica ambos usos.

**Dónde puse el límite:** después del ingreso a admisión decidí no agregar más funciones y enfocarme en lo obligatorio. Después hice excepciones pensadas: el aviso de pasos muy importantes vencidos, las mejoras de la revisión de toda la app (D "Escuchar" y E "Buscar" como extras) y la llegada al centro con atrasos y teléfonos. Están explicadas en la sección 11 y marcadas como extras. *[Revisar: esta última frase la redactó la IA]*

## 7. Cómo abrirla

**Para la demostración:** abrir `demo.html`, que tiene dos botones: "Soy paciente" y "Soy profesional de la salud".

**Opción simple:** doble clic en `index.html`. Funciona sin servidor, porque los datos también están copiados en `datos/respaldo.js` (R8).

**Opción completa (para que funcione sin conexión):** en VS Code, clic derecho en `index.html` → **Open with Live Server**. El modo sin conexión solo se activa abriéndola así, porque el navegador no lo permite con doble clic. Con internet, la app siempre carga la última versión; sin internet, usa la copia que guardó.

Después:
1. Escribir el número de Historia Clínica: "PAC-" ya está escrito, así que basta con **061** (también 062 o 064). Si se pega el número completo (PAC-061) o el código de cirugía (CIR-4821, CIR-5530, CIR-6107), también funciona.
2. La enfermera entra por su propia dirección, `enfermeria.html`. El paciente no ve ese enlace. En la demostración también se llega desde "Modo demostración" → "Ver la pantalla de enfermería".
3. En "Modo demostración" se puede simular el cambio de fecha y fijar la hora (por ejemplo 11-01-2027 09:00 para probar CA7).

Si cambian los JSON de `datos/`, correr `node generar-respaldo.js` para actualizar la copia.

## 8. Cómo cumple las reglas de negocio

| Regla | Cómo se cumple | Evidencia |
|---|---|---|
| R1 | Cada paso tiene `desfase_horas`; `logica.js` resta esas horas a la hora de la cirugía y muestra fecha y hora exactas | Pruebas CA1 y CA2 |
| R2 | El inicio muestra primero el siguiente paso sin marcar, con fecha y hora, y debajo el avance "X de Y pasos listos" | Captura `capturas/paciente/05-siguiente-paso.png` |
| R3 | "Simular cambio de fecha" recalcula todo; cada paso cambiado muestra "Antes" tachado y "Ahora" | Prueba CA3, captura `capturas/paciente/10-plan-antes-y-ahora.png` |
| R4 | Frases cortas, trato de "usted", sin palabras técnicas; los pasos críticos explican por qué importan | Revisión de textos |
| R5 | Medidas en `rem`, sin anchos fijos | 360 px con texto al 200 %: sin desplazamiento horizontal en ninguna pantalla del paciente ni en las 6 pestañas de enfermería |
| R6 | Todo es botón, enlace o casilla real; foco visible de 4 px; cada estado tiene texto ("✔ Hecho", "Muy importante", "Antes / Ahora") | axe-core WCAG 2.1 AA: 0 errores; recorrido con teclado |
| R7 | `critico: true` en los datos; a menos de 24 h con un crítico sin marcar, la persona aparece en "Necesita ayuda". La regla está tal cual en `logica.js` (`necesitaAyuda`). En pantalla, quien solo no ha marcado "Llegar al centro" aparece con etiqueta gris, no urgente (ver sección 11.2) | Prueba CA7, captura `capturas/enfermeria/escritorio-enfermera-ca7-necesita-ayuda.png` |
| Extra N°231 | La dirección del centro se arma con los códigos de `establecimiento.json` traducidos con las listas oficiales de `codigos_n231/`: "Avenida Ficticia 1234, Providencia, Región Metropolitana de Santiago". La especialidad del procedimiento también sale de la lista N°231 | Captura `capturas/paciente/03b-donde-es-mi-intervencion.png` |
| R8 | Lee JSON locales (o su copia `respaldo.js`); sin servidor propio. Aviso visible en todas las pantallas: "Datos e instrucciones de ejemplo. No son indicaciones médicas reales." | Abierta con doble clic: funciona |

## 9. Pruebas

**Pruebas automáticas con los archivos oficiales** (`node pruebas.test.js`): 14 de 14 pasan. El resultado esperado se lee directamente de `datos/ejemplos_aceptacion.json`.

| Criterio | Qué se prueba | Resultado |
|---|---|---|
| CA1 | PAC-061, cirugía 12-01-2027 08:30, S4 última comida → 2027-01-12T00:30 ("Desde las 00:30 del 12 de enero de 2027") | Pasa |
| CA2 | S5 llegar al centro → 2027-01-12T06:30 | Pasa |
| CA3 | Cambio de PAC-061 a 13-01-2027 10:00 → S4 y S5 muestran antes y después esperados | Pasa |
| CA7 | 11-01-2027 09:00, lista de la enfermera → PAC-063, PAC-067 y PAC-070; PAC-066 no aparece | La regla (`logica.necesitaAyuda`) da exactamente esos tres: la prueba pasa. En pantalla también aparecen los tres. PAC-067 entra solo por "Llegar al centro", así que lleva una etiqueta gris "Solo falta llegar al centro (se marca el mismo día, a las 12:30 horas)", sin alerta roja (ver sección 11.2) |

**Revisión de interfaz** con navegador automático (Playwright) y axe-core (reglas WCAG 2.1 A y AA), en todas las pantallas del paciente y las 6 pestañas de enfermería:

| Criterio | Prueba | Resultado |
|---|---|---|
| CA4 | 360 px con texto al 200 %: ¿hay desplazamiento horizontal? | No hay |
| CA6 | axe-core en todas las pantallas, en celular, celular con texto al 200 % y escritorio | 0 errores |
| Sin conexión | Cargar una vez, cortar internet y recargar | Funciona |
| CA5 | Solo teclado: escribir el código, llegar a "Ya lo hice" y marcarlo | Funciona; el foco se ve (borde de 4 px). *[pendiente: probarlo yo a mano y grabarlo]* |

**Lo que corregí gracias a las pruebas:** con el texto al 200 % las palabras se cortaban por la mitad ("Enfermerí-a") y la lista del plan se salía de la pantalla. Ajusté los márgenes y el tamaño del título.

Con los archivos oficiales del desafío y `ejemplos_aceptacion.json`: 14 de 14 pruebas pasan.

**Revisión final (18-12-2026), después de todos los cambios:** axe-core sin errores en todas las pantallas del paciente (código, bienvenida, siguiente paso, plan, acompañante, ayuda, cambio de fecha, intervención reprogramada y día de la intervención) y en las 6 pestañas de enfermería, en celular de 360 px, celular con texto al 200 % y computador; sin desplazamiento horizontal. CA1, CA2 y CA3 se ven bien en pantalla, CA5 funciona solo con teclado, la app abre con doble clic y funciona sin conexión. CA7: la regla y la pantalla dan PAC-063, PAC-067 y PAC-070; PAC-067 con etiqueta gris porque solo le falta llegar al centro (ver sección 11).
*[pendiente: prueba con una persona mayor real y qué cambié después]*

**Capturas:** en `capturas/paciente/` está cada pantalla del paciente como se ve en un teléfono (360 × 740 px, una imagen por pantalla, del 01 al 16). En `capturas/enfermeria/` están las de enfermería, en computador y en celular. En `capturas/anteriores/` quedan las de versiones anteriores, como registro de cómo fue cambiando la app.

## 10. Uso de IA

Usé Claude (Anthropic) durante todo el desafío. Si bien no sé programar propiamente tal, la inteligencia artificial escribió todo el código basada en los prompts que le di. La decisión de incluir o excluir cosas, y qué priorizar, fue netamente mía. El código en sí no lo escribí yo: lo escribió la IA, y eso es algo que sé que tengo que aprender. Pero logré identificar la necesidad y resolver el problema: que los pacientes lleguen bien preparados y se evite la suspensión de las cirugías o procedimientos.

**Tiempo dedicado (aproximado):** unas 8 horas de trabajo e iteración con la IA, en dos sesiones (hora de Chile): el martes 16-12-2026, de 22:28 a 23:40 (cerca de 1 hora y 10 minutos, para elegir el problema y revisar mi app anterior), y desde el miércoles 17-12-2026 a las 17:29 hasta la madrugada del jueves 18-12-2026 (cerca de 7 horas, para construir y mejorar la app, con 89 decisiones anotadas en `registro-decisiones.md`). Lo calculé con la hora de los mensajes. No incluye el tiempo fuera del chat, como leer el enunciado o descargar los archivos, ni lo que aprendí antes con mi app anterior.

**Resumen de mis prompts (en orden):**
1. **Elegir y entender el problema:** confirmé el Problema 4 y le pasé el enunciado con las reglas R1 a R8 y los criterios CA1 a CA7, recalcando que debía cumplirlos.
2. **Definir la app:** una sola aplicación con vistas para paciente, acompañante y enfermera; formato de celular; zoom hasta 200 % sin perder lo esencial; lenguaje amigable para adultos mayores; que funcione sin conexión.
3. **Pantalla principal:** el siguiente paso con fecha, hora y avance total; identificar los pasos críticos y explicar por qué importan, en un tono amable y no alarmante.
4. **Acompañar al paciente:** "usted cuenta con nuestro apoyo", botón para pedir ayuda (elegir a quién llamar y escribir la duda), aplauso al marcar un paso, íconos y "¿Por qué es importante?".
5. **Datos:** subí los archivos oficiales y el logo; pedí la dirección según la Norma Técnica N°231, el nombre de la intervención, los datos del paciente y del acompañante (nombre, parentesco y teléfono), y trato de "usted" en toda la app.
6. **Enfermería:** aviso al mismo tiempo que el paciente, observaciones, llamada del día antes para verificar los pasos, entrada separada del paciente, agenda por día y hora en pestañas, pantalla para computador, ingreso a admisión y aviso de pasos vencidos.
7. **Revisar:** le pedí revisar si cumplía los criterios de aceptación, qué le faltaba y qué corregir, y ver la app en celular y en computador.

**Qué corregí o decidí distinto a lo que me propuso:**
- El aviso de pasos críticos sonaba alarmante: pedí un lenguaje más amigable.
- Al probar el ingreso, vi que no reconocía minúsculas: pedí que aceptara mayúsculas y minúsculas.
- Pedí "intervención" en vez de "cirugía", el año en las fechas y "08:30 horas".
- Pedí que el paciente no viera la entrada de enfermería.
- Reorganicé enfermería por día y hora en vez de por paciente, en pestañas, y achiqué la pantalla para computador.
- Me di cuenta de que algunas funciones (verificación del día antes, ingreso a admisión) no las pedía el desafío: las dejé como extras declarados y decidí no agregar más.

**Lo que propuso la IA y yo acepté:** separar los cálculos de horas para probarlos con pruebas automáticas, una copia de los datos para que la app abra con doble clic, separar la lista oficial de CA7 de los pacientes de la demostración, y revisar la accesibilidad con axe. También me recomendó, con un "comité" de puntos de vista, cerrar las funciones y enfocarme en lo obligatorio. Ese comité es una instrucción que yo había creado antes en mis preferencias de Claude: le pido que, ante decisiones importantes, opinen varios asesores con miradas distintas (ejecución, riesgo, oportunidad, impacto en el usuario y números) y que después entregue una recomendación en conjunto.

**Cómo comprobé que funciona:** con los criterios CA1 a CA7, las pruebas automáticas (14 de 14) y revisando yo misma las capturas y las versiones interactivas en celular y computador.

El detalle de cada decisión, con lo que propuso la IA y lo que decidí yo, está en `registro-decisiones.md`.

## 11. Proceso de iteración: mejoras y cambios

*Así fue cambiando la app después de la primera versión. Las letras A a G son mejoras que propuso la IA al revisar toda la app y que yo elegí; lo demás lo pedí yo al probarla como paciente y como enfermera. "Extra" significa que el desafío no lo pide. La diferencia consciente con los criterios del desafío está marcada: el texto del medicamento (CA1).*

### 11.1 Vista del paciente

**Mejoras de la revisión de toda la app (18-12-2026):**
- **A. Ver "Su siguiente paso" sin bajar (hecho).** Antes, en un celular de 740 px de alto, la tarjeta empezaba a los 818 px y el botón "Ya lo hice" quedaba a los 1.548 px. Achiqué el encabezado (de 285 a 225 px), los botones del menú quedaron en dos columnas con nombres más claros ("Siguiente paso", "Todo mi plan", "Acompañante", "Pedir ayuda"), el recordatorio pasó a una línea corta y "¿Dónde es mi intervención?" y "Ver mis datos" bajaron después del avance. Ahora el título del paso está a los 310 px y "Ya lo hice" termina a los 661 px: se ve sin bajar.
- **B. Casillas y opciones más grandes (hecho).** Casillas del plan de 45 px y opciones "A mí / A mi acompañante" con borde y círculo grande; etiquetas "Muy importante" en 16 px.
- **C. "Intervención" en toda la app (hecho).** Solo queda "cirugía" en "código de cirugía" (así viene en el papel y en los datos) y en el nombre oficial del procedimiento (por ejemplo, "Cirugía de vesícula ambulatoria").
- **D. Botón "Escuchar" (extra, hecho; antes decía "Escuchar este paso").** Lee en voz alta el siguiente paso con la voz del propio celular, un poco más lento. Si el celular no tiene voz, el botón no aparece. Al tocarlo de nuevo se detiene.

**Cambios que pedí para el día de la intervención (18-12-2026):**
- **"¿Llegará más tarde de la hora?" (extra)** (antes "¿Va atrasado o atrasada?") El día de la intervención, en el paso "Llegar al centro", el paciente toca cuánto se va a atrasar (unos 15 minutos, unos 30 minutos o 1 hora o más) y enfermería recibe el aviso.
- **Marcar "Llegar al centro" es avisar que llegó (extra).** Ese día el botón dice "Ya llegué al centro" y enfermería recibe el aviso de llegada.

**Cambios al recorrer la app como paciente (18-12-2026):**
- **El siguiente paso cabe en una pantalla de celular.** En "Siguiente paso" el orden es: cuándo, título, qué hacer, "Ya lo hice" y después "Escuchar", "¿Por qué es importante?" (plegado, junto con el aviso de paso muy importante) y "¿Cómo lo hago?". Con letra y márgenes un poco más chicos solo en esa tarjeta, en un celular de 360 × 740 px el botón "Ya lo hice" queda a 714 px, sin bajar (antes a 818 px).
- **Texto del medicamento más corto (diferencia consciente con el texto oficial de CA1).** Dice "Deje de tomar el medicamento que le indicó su médico. Si tiene dudas, pida ayuda." Es una diferencia consciente con el texto oficial del paso ("Deja de tomar el medicamento anticoagulante de ejemplo que te indicó tu médico. Si tienes dudas, llama al centro."): lo acorté para que un adulto mayor lo lea fácil. El archivo oficial `procedimientos.json` no se cambia; el texto está en `datos/textos_usted.json`. Las pruebas de CA1 comparan horas, no este texto, y siguen pasando.
- **Palabras neutras.** "Le damos la bienvenida" (antes "Bienvenido o bienvenida"), sin "Estimado paciente", "En este proceso, usted cuenta con nuestro apoyo" (antes "no está solo ni sola"), "no podrá volver sin compañía" y "¿Llegará más tarde de la hora?". En enfermería: "avisó que llegará más tarde".
- **Bienvenida más simple.** Saqué la línea "¿Es acompañante? Escriba el mismo código de cirugía del paciente". El acompañante igual puede entrar con el número del paciente.
- **Se entra con el número del paciente.** La primera pantalla pide el "Número de Historia Clínica" (por ejemplo PAC-061), que es el mismo número que el paciente ve después en "Sus datos". Por si acaso, la app sigue aceptando el código de cirugía (CIR-4821), que es el que traen los datos del desafío. Después pedí que "PAC-" quedara ya escrito delante del campo, igual que "+56 9" en el teléfono: el paciente escribe solo los números (061) y el celular le muestra el teclado numérico, que es más fácil para un adulto mayor. Si escribe o pega el número completo, también funciona.
- **Menú más compacto.** El encabezado bajó de 225 a 166 px en un celular de 360 px: menos espacio entre botones, letra del menú un poco más chica y la nota del logo más corta ("Prototipo con datos ficticios"). Los botones del menú siguen midiendo 44 px de alto, que es el tamaño recomendado para tocar en WCAG 2.1, criterio 2.5.5 (nivel AAA). El desafío pide nivel AA; aquí vamos más allá a propósito, porque botones más chicos serían difíciles para un adulto mayor. Ahora "Ya lo hice" queda a 654 px.
- **Pasos de madrugada.** Si la hora de un paso cae entre las 00:00 y las 05:59 (por ejemplo, la última comida de PAC-064 a las 03:30), la tarjeta y el plan dicen "🌙 Esta hora es de madrugada. Puede marcarlo antes, al acostarse." El paciente puede marcarlo antes de la hora. No cambié la hora del paso a las 00:00: la hora sale de la regla R1 (inicio + horas del paso), y CA1 revisa justamente esa hora (00:30 para PAC-061).
- **Teléfono con "+56 9" ya escrito.** En los teléfonos del paciente y del acompañante (también en el formulario de enfermería) "+56 9" aparece fijo delante del campo y la persona solo escribe los 8 números que siguen. Si escribe menos o más, la app le avisa y no guarda. Se guarda completo: "+56 9 1234 5678". Después pedí que también se pudiera anotar un **teléfono fijo**: sobre cada teléfono hay dos opciones, "Celular" o "Teléfono fijo". Si elige fijo, delante queda "+56" y se escriben los 9 números con el código de área (por ejemplo, en Santiago: 2 2345 6789). Si faltan o sobran números, o el número parece de celular, la app avisa y no guarda. La regla de 9 números viene de la Subsecretaría de Telecomunicaciones: desde el 6 de febrero de 2016, en Chile siempre se marcan 9 dígitos, también a teléfonos fijos.
- **"¿Dónde es mi intervención?" funciona en todas las pantallas.** Antes era un botón que bajaba a otra tarjeta y, la primera vez que el paciente entraba, no hacía nada. Ahora se abre ahí mismo (▼/▲) y muestra el centro, la dirección, la región y dónde presentarse (Piso 1, mesón de admisión). Tiene más espacio arriba y abajo. Funciona con el dedo, el mouse y el teclado (Enter). No agregué un enlace a mapas porque la dirección es ficticia.
- **"Antes de empezar: sus datos de contacto".** La primera tarjeta ya no habla primero del acompañante: pide (1) el nombre completo y el teléfono del paciente y (2) quién le acompañará el día de la intervención: nombre completo, parentesco y teléfono. El nombre y el parentesco del acompañante vienen escritos desde los datos del desafío para que el paciente los confirme o corrija; los teléfonos van en blanco porque los datos no los traen. Si falta algo, la app dice qué falta y no guarda. Se puede saltar con "Lo completo después". Ningún criterio CA depende de estos datos.
- **Versión celular para probar.** La vista de celular siempre parte en la pantalla del código, como un paciente nuevo, y tiene el botón "Empezar de nuevo como otro paciente". La app real sí recuerda el código, para que el paciente no lo escriba cada vez.
- **Las fechas de los pasos muestran el año y la tarjeta del siguiente paso es más compacta.** Pedí que se viera el año: ahora dice, por ejemplo, "Desde las 08:30 del 5 de enero de 2027" en todas las pantallas (la prueba de CA1 se ajustó a ese texto y sigue pasando). Para compactar la tarjeta, "Muy importante" va justo bajo el título "Su siguiente paso" y "Ya lo hice" y "🔊 Escuchar" quedan en la misma fila (con el texto al 200 % se ponen uno bajo el otro). En un celular de 360 px la tarjeta bajó de 571 a 486 px de alto, aunque ahora tiene el año.
- **La ayuda, justo después del paso.** "En este proceso, usted cuenta con nuestro apoyo" y el botón rojo "Tengo una duda o necesito ayuda" ahora van inmediatamente después de la tarjeta del siguiente paso, y no al final de la pantalla. Así, si el paciente tiene una duda sobre lo que tiene que hacer, la ayuda está ahí mismo.
- **Sin la etiqueta "Hacer / No hacer / Llevar" en el plan.** Cada paso mostraba su tipo (viene en los datos oficiales) en una etiqueta con borde que parecía un botón, pero no hacía nada al tocarla y repetía lo que ya dice la hora ("Desde las…" para lo que hay que dejar de hacer, "A las…" para lo demás). La saqué para que un adulto mayor no intente tocarla. El tipo se sigue usando para escribir la hora. Queda solo la etiqueta "Muy importante".

### 11.2 Vista de enfermería

**Mejoras de la revisión de toda la app (18-12-2026):**
- **E. Buscar un paciente por su código (extra, hecho).** Sirve con el código del paciente (PAC-063) o el de la cirugía (CIR-4821), con o sin mayúsculas; lleva a su tarjeta.
- **F. Tarjetas más cortas (hecho).** En "Verificación de preparación" la lista de pasos está plegada ("Ver los 6 pasos (2 sin marcar)") hasta que la enfermera la abre.
- **G. Un solo aviso arriba (hecho).** "🔔 Avisos" junta los pacientes que no han llegado, las llegadas a admisión, los atrasos, los pedidos de ayuda y los pasos pendientes y vencidos.

**Cambios que pedí después de la revisión (18-12-2026):**
- **"Llegar al centro" en "Necesita ayuda", con etiqueta gris (cumple CA7).** El criterio CA7 pide que el 11-01-2027 a las 09:00 la lista "Necesita ayuda" muestre a PAC-063, PAC-067 y PAC-070. PAC-067 entra a esa lista por un solo motivo: todavía no marca el paso "Llegar al centro". Ese paso se cumple el mismo día, al llegar, y antes de esa hora no hay nada en que ayudarlo; para la enfermera es ruido si se ve igual que un paso urgente. Primero decidí no mostrarlo, pero eso dejaba la pantalla con 2 pacientes en vez de los 3 que pide CA7. Al final elegí mostrarlo con una etiqueta gris, "Solo falta llegar al centro (se marca el mismo día, a las 12:30 horas)", sin rojo y sin aviso, y una nota que dice que no es urgente. Así la pantalla cumple CA7 y se respeta mi criterio. Si el paciente no llega a su hora, mandan las alertas de atraso (ver "Alertas de llegada según el atraso").
- **Prioridad alta: medicamento sin suspender (extra).** Si el paciente debe suspender el medicamento el 7 de enero y no lo marca, no sirve que enfermería se entere el 10 (cuando faltan menos de 24 horas), porque ya no se cumple y la intervención podría no hacerse. Por eso, desde que pasa la hora de suspenderlo, aparece primero en el aviso 🔔 y arriba de la pestaña Alertas, con cuántos días lleva vencido y los teléfonos. La lista "Necesita ayuda" (CA7) no cambia.
- **Pestañas de enfermería reordenadas (extra).** Ahora son seis: Agenda de hoy, Alertas ⚠️ (lo clínico: medicamento sin suspender, "Necesita ayuda" de R7 y pasos vencidos), Próximas intervenciones, Verificación de preparación (antes "Verificar pasos"), Reprogramadas y Ayuda 🔔 (solo los pacientes que pidieron que les llamen). Separé Alertas de Ayuda para que lo que el paciente pide no se mezcle con lo que detecta la app.
- **Aviso corto (extra).** El aviso 🔔 de arriba era demasiado largo. Ahora tiene una línea por tipo (por ejemplo, "8 pacientes no han suspendido el medicamento (PAC-070, …)") con un botón que lleva a la pestaña donde están el detalle y los teléfonos.
- **"Ya llegó (lo confirmé por teléfono)" (extra).** Si el paciente lleva 30 minutos o más de atraso, sale la alerta para llamar. La enfermera llama, y si el paciente le dice que ya está en el centro, ella misma marca el paso como realizado; la agenda dice "Enfermería confirmó por teléfono que llegó" y queda pendiente confirmar el ingreso.
- **Reprogramar la intervención por medicamento (solo enfermería) (extra).** Si el paciente no suspendió el medicamento a tiempo, en Alertas la enfermera primero marca desde qué día y hora lo suspende (o suspendió). La app reprograma automáticamente: suma las horas que indica el paso en los datos (por ejemplo, cataratas: 72 horas, 3 días; vesícula: 168 horas, 7 días) y busca el primer cupo libre desde ese momento. La enfermera ve el cupo propuesto y confirma con un botón. Se guarda como un cambio de fecha (R3), así que se recalculan todos los pasos, y el paciente ve arriba: "Su intervención se cambió. No se cumplió a tiempo la suspensión de su medicamento… Suspenda el medicamento desde… Su nueva intervención es…". Si ya lo había suspendido, ese paso queda marcado. Se puede deshacer. **Los cupos son simulados:** los datos del desafío no traen la agenda de pabellón, así que uso los horarios de inicio que aparecen en los datos (07:00 a 14:00), de lunes a viernes, sin topar con otro paciente. En un hospital real esto se conectaría con la agenda de pabellón y el médico. *Después lo uní con la confirmación por teléfono en un solo recorrido (ver "Un solo recorrido para el medicamento").*
- **Pestaña "Reprogramadas" (extra).** Lista las intervenciones con fecha cambiada: ahora, antes (tachado), motivo, desde cuándo suspende el medicamento, quién la cambió (enfermería o el centro), cuántos pasos cambiaron, los teléfonos y "Deshacer".
- **Verificación de preparación: qué revisar en la llamada (extra).** En vez de la etiqueta "Necesita ayuda" (que es la regla R7 y ya está en Alertas), cada paciente de mañana muestra los pasos clave que no ha marcado: suspender el medicamento, preparación de limpieza, última comida y ducha con jabón especial, con su hora. Si el acompañante no tiene teléfono registrado, dice "Acompañante sin confirmar" y la enfermera puede tomar sus datos (nombre, parentesco y teléfono) ahí mismo. Esto no cambia qué pasos son "muy importantes" en los datos: la ducha y el acompañante siguen sin ser críticos para R7 y CA7.
- **"Consultar con el médico" con detalle (extra).** En las observaciones ya no es un botón suelto: la enfermera escribe qué hay que consultar y con qué médico (nombre o cargo), y queda guardado así: "Consultar con [médico]: [pregunta]". Los datos no traen médicos, así que se escribe a mano; la app sugiere la especialidad de la intervención.
- **"No pude contactar" (extra).** Cada vez que la enfermera llama (medicamento, no ha llegado, necesita ayuda, llamada del día antes) puede registrar "Contestó" o "No pude contactar" al paciente ni al acompañante, con la hora. Si no contestó, sigue en el aviso y dice "Vuelva a intentar". *(Después lo saqué del medicamento y de la llegada; ver más abajo.)*
- **Teléfonos a mano en la Agenda de hoy (extra).** Si el paciente va atrasado, el aviso lo dice y en la Agenda de hoy, junto al paciente, están el teléfono del paciente y del acompañante, para llamar sin buscar en otra pestaña. Los datos oficiales no traen teléfonos: aparecen solo si el paciente o el acompañante los escribieron en la guía (agregué "Su teléfono", opcional); si no, dice "sin teléfono registrado". No se inventa ninguno.
- **Confirmar por teléfono que sí suspendió el medicamento (extra).** En Alertas, junto a la prioridad alta del medicamento, la enfermera puede abrir "Confirmó por teléfono que sí lo suspendió", marcar quién lo confirmó (el paciente o el acompañante) y desde qué día y hora. Si lo suspendió a tiempo, el paso queda marcado y la tarjeta dice "✔ Medicamento confirmado por teléfono (acompañante)". Si lo suspendió después de lo indicado, la app no lo marca como cumplido: dice cuántas horas tarde fue y deja esa fecha escrita en "Reprogramar" para que la enfermera decida (o lo consulte con el médico). *Después lo uní con la reprogramación en un solo recorrido (ver la viñeta siguiente).*
- **Un solo recorrido para el medicamento (extra).** Sentía que a esta parte le faltaba algo: primero hay que saber qué pasó y recién después reprogramar. Ahora, en la prioridad alta del medicamento, la enfermera abre "Registrar lo que respondió" y contesta en orden: 1) quién respondió (el paciente o el acompañante, con su nombre y parentesco); 2) si suspendió el medicamento ("Sí, ya lo suspendió" o "Todavía no lo suspende"); 3) desde qué día y hora. Si **cumple** el tiempo de suspensión, la app lo dice claro ("✔ Cumple el tiempo de suspensión… Se mantiene la fecha de la intervención"), marca el paso y la agenda muestra, por ejemplo, "✔ Medicamento confirmado por Rosa (hija), acompañante, a las 10:00". Si **no cumple** (lo suspendió tarde o todavía no), dice cuánto tarde fue y desde cuándo puede ser la intervención, y recién ahí aparece la nueva fecha: el cupo propuesto o "Proponer otro día y hora" (la app revisa que cumpla el tiempo de suspensión y que no tope con otro paciente). Al reprogramar, la nueva fecha queda **pendiente de confirmar**: el paciente la ve como "Nueva fecha propuesta" y puede tocar "Sí, confirmo la nueva fecha" o "No puedo ese día"; la enfermera también puede registrar "Confirmó la nueva fecha" o "No acepta la nueva fecha". Si no acepta, se abre "Consultar con el médico" para buscar otra solución.
- **"Consultar con el médico" se puede cerrar.** Antes el formulario quedaba siempre abierto; si lo tocaba por error, quedaba todo el rato a la vista. Ahora aparece cerrado y se abre o se cierra tocando el título.
- **Las dos vistas se retroalimentan (simulado).** Cuando enfermería marca un paso (medicamento confirmado por teléfono, llegada confirmada por teléfono o suspensión registrada al reprogramar), al paciente le aparece arriba "Enfermería actualizó su plan" con lo que se marcó y por qué, con un botón "Entendido". En "Todo mi plan" ese paso dice "✔ Lo marcó enfermería: …". Si enfermería reprograma, el paciente ve la nueva fecha y sus pasos recalculados. En esta demostración funciona porque ambas vistas usan los datos guardados en el mismo navegador; entre dispositivos distintos se necesitaría un servidor.
- **Alertas de llegada según el atraso (extra).** En vez de poner "No se presentó", la alerta sube según cuántos minutos lleva de atraso desde su hora de llegada: **menos de 10 minutos**, nada; **de 10 a 29 minutos**, "Atraso leve" en amarillo, sin llamar; **de 30 a 59 minutos**, "Llamar para confirmar" (prioridad alta); **1 hora o más**, "Prioridad alta: más de 1 hora de atraso". Desde los 30 minutos aparecen los teléfonos y los botones "Viene en camino" y "Ya llegó (lo confirmé por teléfono)". Si el paciente avisó desde la guía que llegaría más tarde (por ejemplo, unos 30 minutos), ese tiempo se descuenta antes de alertar. Cuando la enfermera marca "Viene en camino", ese paciente sale del aviso de arriba.
- **"No se presentó" con motivo (extra).** En la Agenda de hoy, el botón "No ingresó" ahora dice "No se presentó" y pide el motivo: no contestó o no se pudo contactar, se enfermó, no suspendió el medicamento, decidió no operarse, problema de traslado u otro motivo (que hay que escribir), más un detalle opcional. La columna se llama "No se presentaron" y muestra el motivo. Las alertas de atraso siguen igual: avisan antes, mientras todavía puede llegar.
- **Portada para la demostración.** Agregué `demo.html`, con dos botones grandes: "Soy paciente" y "Soy profesional de la salud" (abre enfermería con la hora simulada del 11-01-2027 a las 09:00, la de CA7). Es solo para que el jurado pruebe las dos vistas desde un mismo enlace: en la versión real el paciente y enfermería siguen entrando por direcciones separadas y el paciente no ve la entrada de enfermería. La primera vez que se abre la portada, la app parte desde el inicio, sin datos de pruebas anteriores; la versión interactiva de la app completa también abre siempre en esta portada. Al volver a la portada durante la misma prueba los datos se conservan: así, si el paciente pide ayuda y después se entra como profesional de la salud, el pedido aparece en la pestaña "Ayuda" de enfermería (antes se borraba al volver a la portada; lo corregí cuando lo noté al probar).
- **Los botones de la llamada van al final y sin "No pude contactar".** En la alerta de medicamento, "Contestó: lo hablamos" quedó al final de la tarjeta, después de "Registrar lo que respondió", que es el orden en que la enfermera trabaja: llama, registra y cierra. Después saqué el botón "No pude contactar" de esa alerta y de la llegada en Agenda de hoy: si nadie contesta, la alerta simplemente sigue a la vista hasta resolverla, y en la llegada el motivo "No contestó / no se pudo contactar" ya está en "No se presentó". En "Verificación de preparación" y en "Ayuda" sigue estando.
- **Títulos en orden.** El nombre de la app ("Mi Guía de Preparación · Enfermería") ahora es lo más grande de la pantalla; debajo van el título de la página, los títulos de cada sección y los de cada lista, cada uno un poco más chico. Antes los títulos de las secciones se veían más grandes que el nombre de la app.

## 12. Límites de esta versión

- La pantalla de enfermería muestra primero la lista oficial (`lista_enfermera`). La regla da PAC-063, PAC-067 y PAC-070 (CA7) y los tres se ven en "Necesita ayuda"; PAC-067 con etiqueta gris porque solo le falta llegar al centro (ver sección 11.2). Aparte, en otra sección, muestra a los pacientes de la demostración que usan la guía (por ejemplo PAC-061, que no marcó S1).
- La educación detallada de la ducha (zonas en que poner énfasis) queda pendiente: es contenido clínico y debe venir de una fuente validada. *[Completar en `detalles_pasos.json`, paso S3.]*
- Los datos no traen teléfonos ni nombres de pacientes, así que no inventé ninguno: el paciente pide "que me llamen" y la enfermera registra "Ya llamé" en la app.
- Los textos de los pasos vienen del archivo oficial y usan "tú". Decidí tratar al paciente de **usted** en toda la app: `datos/textos_usted.json` muestra cada texto oficial en usted, sin modificar el archivo original. También explica "anticoagulante" (R4).
- El logo de UC CHRISTUS va solo en la cabecera, con la nota "Prototipo con datos ficticios", para que no se confunda con indicaciones reales de la Red. En la versión publicada en GitHub Pages no va el logo (solo la nota), porque es una página pública y no tengo permiso para usar la marca ahí. Las capturas de pantalla se entregan en la plataforma del desafío.

- Lo que marca el paciente y los pedidos de ayuda se guardan en el mismo teléfono o computador (localStorage). En la demostración, la enfermera los ve si usa el mismo navegador, y lo mismo pasa al revés (lo que marca la enfermera lo ve el paciente). **Entre el celular del paciente y el computador de la enfermera esto no funciona sin un servidor.** Una versión real necesitaría un servidor, que está fuera del alcance.
- La pantalla de enfermería no tiene clave: el inicio de sesión real está fuera de alcance. Solo se separó la entrada para que el paciente no la vea.
- Los avisos se ven al abrir la app; no se envían notificaciones reales. El aviso 🔔 de la enfermera **simula** la notificación que en una versión real llegaría a su teléfono o sistema.

## 13. Fuentes

- Ministerio de Salud, DEIS, *Norma Técnica N°231, Estándares de Información en Salud* (listas v1.0.0, copiadas en `datos/codigos_n231/` por el desafío): https://deis.minsal.cl/norma-tecnica-n231-estandares-de-informacion-en-salud/

- W3C, *Web Content Accessibility Guidelines (WCAG) 2.1*: https://www.w3.org/TR/WCAG21/
- MDN, *Service Worker API* (funcionar sin conexión): https://developer.mozilla.org/es/docs/Web/API/Service_Worker_API
- Deque, *axe-core* (revisión automática): https://github.com/dequelabs/axe-core
- Subsecretaría de Telecomunicaciones (Subtel), *MTT informa la nueva forma de marcar desde teléfonos móviles y de voz sobre Internet* (7-01-2016; desde el 6-02-2016 siempre se marcan 9 dígitos, también a fijos): https://www.subtel.gob.cl/mtt-informa-la-nueva-forma-de-marcar-desde-telefonos-moviles-y-de-voz-sobre-internet/

*Todos los datos son ficticios. Las instrucciones son ejemplos y no son indicaciones médicas reales.*
