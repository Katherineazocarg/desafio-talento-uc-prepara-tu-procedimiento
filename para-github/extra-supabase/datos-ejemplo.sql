-- Mi Guía de Preparación: DATOS DE EJEMPLO para la tabla demo_estado (EXTRA, solo para la demostración).
-- TODO ES FICTICIO: los teléfonos tienen el formato +56 9 0000 0NNN y dicen "(ficticio)"; los nombres dicen "(acompañante ficticio/a)".
-- Incluye: teléfono de cada paciente, nombre, parentesco y teléfono de su acompañante, 3 pedidos de ayuda,
-- 2 pacientes que avisaron que llegarán atrasados el 11-01-2027 (PAC-067 unos 15 minutos y PAC-069 unos 30 minutos)
-- y la intervención de PAC-064 reprogramada del 13-01-2027 09:30 al viernes 15-01-2027 09:30 (ejemplo ficticio).
-- Se eligió PAC-064 porque no aparece en los criterios CA1, CA2, CA3 ni CA7: esos se siguen viendo igual en pantalla.
-- Los datos están dentro de la función reiniciar_demo() de tabla.sql (versión 2), para que el botón
-- "Volver a los datos de ejemplo" de la portada deje la demo siempre igual.
-- Primero correr tabla.sql. Después pegar esto en Supabase: SQL Editor → New query → Run.
-- Se puede correr de nuevo para volver a los datos de ejemplo (borra lo que se haya marcado en la demo).

select public.reiniciar_demo();
