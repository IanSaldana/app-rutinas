# Plan de implementación — app-rutinas

Reglas: una fase a la vez, **no avanzar sin aprobación**. Al cerrar cada fase: qué hice, cómo probarlo, qué quedó pendiente. Ver `docs/DECISIONES.md` y `Memory.md`.

## Fase 1 — Base
- [x] Crear proyecto Expo SDK 58 con TypeScript estricto, Expo Router y `tsconfig.json` estricto en la raíz sin tocar `docs/`.
- [x] Inicializar Git y verificar con `npx expo-doctor` (20/20). Los módulos nativos de fases posteriores se instalarán en su fase.
- [x] Configurar `app.json`: `ios.bundleIdentifier` único, `ios.requireFullScreen: true`, plugins `expo-router`, `expo-splash-screen` y `expo-sqlite`.
- [x] Añadir fuente variable `Archivo-Variable.ttf` (ejes `wght` y `wdth`) cargada con `useFonts`, `ThemeProvider` y `useReducedMotion`.
- [x] Crear `src/theme/tokens.ts` con los 24 hex, mapa de fases, escala tipográfica con `fontVariationSettings`, espaciado, radios, geometría, duraciones y tema oscuro derivado.
- [x] Definir `src/domain/types.ts` y `defaults.ts` (perfil, ejercicio, rutina, ítem, sesión, checkpoint, borrador y avisos).
- [x] Crear `src/data/db/migrations/001_initial.ts` y `client.ts` con `SQLiteProvider`, WAL y `PRAGMA user_version`.
- [x] Escribir seed idempotente: 40 ejercicios en español, 7 ilustraciones SVG nativas de la maqueta, 4 rutinas de ejemplo y perfil (`weightKg: null`, `weeklyGoal: 4`).
- [x] Implementar repositorios: `profile`, `exercises`, `routines`, `sessions`, `checkpoints`, `drafts`.
- [x] Navegación base: `_layout.tsx`, `(tabs)/_layout.tsx` con TabBar SVG de 4 pestañas y pantallas con tokens que muestran el seed.
- [x] Crear `docs/DECISIONES.md`, `docs/PLAN.md` y `CREDITOS.md` con la licencia verificada de `free-exercise-db`.
- [x] Verificar `npx tsc --noEmit`, `npx expo-doctor` y bundle iOS; arranque en Expo Go confirmado por el usuario.
- [x] Entregar resumen y cómo probar el seed antes de Fase 2.

## Fase 2 — Rutinas
**Completada y aprobada** por el usuario en iPhone. Verificada con `tsc`, pruebas, `expo-doctor` y bundle iOS.

- [x] Onboarding breve y omitible: peso, unidad kg/lb, objetivo semanal, explicación de calorías.
- [x] Inicio: tarjeta destacada, lista de rutinas, resumen semanal (sesiones vs objetivo, minutos, racha, barras L–D) y botón de crear.
- [x] Inicio: búsqueda, orden por recientes/favoritas/duración y banner "Continuar rutina" si hay checkpoint.
- [x] Acciones de tarjeta: editar, duplicar, favorita, exportar, eliminar con deshacer (en Android el menú nativo solo muestra 3 opciones: pendiente).
- [x] Estado vacío útil que ofrece las rutinas de ejemplo.
- [x] Biblioteca: grid de 2 columnas, búsqueda sin tildes y filtros por grupo muscular, equipamiento y dificultad.
- [x] Biblioteca: alta de ejercicio propio con foto de cámara o galería e ilustración neutra de respaldo.
- [x] Editor: nombre, color/imagen, categoría opcional y 4 steppers (trabajo, descanso, vueltas, descanso entre vueltas a 60 s).
- [x] Editor: selección múltiple desde Biblioteca, repetir un mismo ejercicio, reordenar arrastrando, duplicar y eliminar con deslizamiento.
- [x] Editor: sobrescritura de trabajo/descanso por ejercicio, duración total en vivo, validaciones y borrador automático.
- [x] Preparación: nota de la última sesión, lista de ejercicios, selector de música (deshabilitado hasta Fase 7) y botón "Iniciar rutina" (sin reproductor hasta Fase 3).
- [x] Prueba en iPhone: comparación visual con la maqueta, arrastre, deslizamiento, cámara/galería, borrador y compartir.
- [x] Verificar criterio "crear rutina de 5 ejercicios en <1 min" y pedir visto bueno para Fase 3.

## Fase 3 — Reproductor
**Completada y aprobada** por el usuario en iPhone (3A motor, 3B Preparación y Reproductor sin música, 3C avisos, segundo plano y notificaciones). Verificada con `tsc`, pruebas, `expo-doctor` y bundle iOS.
La pausa ante llamadas queda para la compilación propia; las mediciones de desfase y bloqueo siguen sin registrar.

- [x] `timeline.ts`: generar segmentos desde la rutina (cuenta, trabajo, descansos, descanso entre vueltas).
- [x] `machine.ts`: máquina pura (`ready → countdown → work → rest → finished`, `paused` ortogonal) y eventos.
- [x] `timer.ts`: cálculo por marcas de tiempo, pausa/reanudación y recuperación tras segundo plano.
- [x] `alerts.ts`: aviso a los 10 s (o 3 s si trabajo ≤15 s), mitad de tiempo en unilateral, descanso 0, 3-2-1 al final del descanso.
- [x] `checkpoint.ts`: serializar y restaurar la sesión (sin conectar aún a SQLite).
- [x] Pruebas unitarias de la máquina de estados y la generación de timeline.
- [x] Rotación a horizontal, ocultar barra de estado y volver a vertical al salir, incluso si falla el bloqueo horizontal.
- [x] UI horizontal: título y progreso, ilustración a la izquierda, anillo circular con `fontVariationSettings`/tabular a la derecha, zonas seguras.
- [x] Controles (pausar, anterior, siguiente, sumar 10 s al descanso, salir con confirmación) que se atenúan y reaparecen al tocar. El minicontrol de música pasa a Fase 7.
- [x] Overlays: cuenta 3-2-1 con "Comenzar" si se pausó y pantalla "Rutina terminada".
- [x] "Ver resumen" abre un resumen provisional con los totales (el definitivo es de Fase 4).
- [x] Sonidos diferenciados por evento con `expo-audio` (`duckOthers`), vibración diferenciada, voz opcional en español e interruptores por tipo (sección de avisos en Ajustes).
- [x] `expo-keep-awake`, precarga de la imagen siguiente y guardado de checkpoint en cada cambio de fase.
- [x] Notificaciones locales para cambios de fase en segundo plano, cancelación al volver o pausar.
- [ ] Pausa automática ante llamada entrante (diferida a la compilación propia).
- [x] Visto bueno del usuario a la Fase 3.
- [ ] Verificar rutina de 30 min con <1 s de desfase y bloqueo de 2 min con fase correcta al volver.

## Fase 4 — Cierre de sesión
- [x] `calories.ts`: `kcal = MET × peso kg × horas` con MET 1.5 en descanso, sin contar pausas; pruebas unitarias.
- [x] Resumen final: tiempo total, activo y de descanso, ejercicios completados y omitidos.
- [x] Calorías redondeadas como "aprox." con nota de estimación; sin peso, invitar a ingresarlo.
- [x] Calificación animada de 1 a 5 estrellas y campo de nota libre.
- [x] Guardar sesión con copia inmutable de la rutina y sus ejercicios; sesiones cortadas se guardan como incompletas con datos reales.
- [x] Mostrar la última nota en la Preparación de la misma rutina.
- [x] Historial: lista, calendario, detalle de sesión, gráfico de minutos por semana y racha.
- [x] Ajustes: editar peso, unidad y objetivo semanal.
- [x] TypeScript, pruebas unitarias y exportación iOS verificadas.
- [x] Prueba en iPhone completada y Fase 4 aprobada por el usuario.
- [x] Fase 4 verificada y aprobada.

## Fase 5 — Importar y exportar
**Pendiente (aplazada por el usuario):** se hará después de la Fase 6.

- [ ] Esquema Zod para JSON v1 (ejercicios y rutinas) y CSV (solo ejercicios), con valores por defecto cuando solo llegue `name`.
- [ ] Parseadores JSON/CSV con errores por fila y mensajes claros ("Fila 4: falta el nombre").
- [ ] Vista previa con conteo de válidos, con error y duplicados; estrategias omitir, reemplazar o conservar ambos; importar solo los válidos.
- [ ] Descarga y guardado local de imágenes remotas para funcionamiento sin conexión.
- [ ] Plantillas de ejemplo descargables en JSON y CSV.
- [ ] Exportación de rutinas en JSON v1 y exportación de respaldo completo.
- [ ] Pruebas unitarias del importador con archivos malformados y parcialmente inválidos.
- [ ] Verificar que un archivo inválido nunca cierra la app ni guarda datos corruptos; pedir visto bueno de la fase.

## Fase 6 — Pulido
**Completada y aprobada por el usuario** tras la prueba en iPhone. Las mediciones y criterios pendientes siguen indicados abajo.

- [x] Transición de elemento compartido desde la tarjeta de rutina hacia Preparación (zoom nativo, iOS 18+).
- [x] Cambio de imagen y título entre ejercicios con desplazamiento y fundido; transición gradual de fondo trabajo → descanso.
- [x] Respuesta táctil en botones, tarjetas y arrastre; duraciones 200–400 ms; respetar `reduce motion`.
- [x] Accesibilidad: contraste WCAG AA, áreas ≥44 pt, etiquetas para lector de pantalla y soporte de texto ampliado (falta confirmar con VoiceOver en iPhone).
- [x] Tema claro y oscuro en todas las pantallas.
- [x] Estados vacíos, mensajes de error y recuperación ante fallos.
- [x] Historial: deslizar para editar o eliminar una sesión.
- [ ] Medir 60 fps del anillo y listas en iPhone; verificación completa en modo avión y de los criterios de aceptación.
- [x] Entregar resumen y obtener visto bueno.

## Fase 7 — Música
**Pendiente (aplazada por el usuario).**

- [ ] Revisar documentación y términos vigentes y entregar resumen de requisitos, límites y pasos de registro de cada servicio antes de implementarlo.
- [ ] Definir interfaz común `MusicProvider` (conectar, desconectar, reproducir, pausar, siguiente, anterior, pista actual) con declaración de capacidades por adaptador.
- [ ] Adaptador Spotify (OAuth PKCE, Premium, modo de desarrollo limitado; associated domains requieren cuenta de pago).
- [ ] Adaptador Apple Music (MusicKit, suscripción del usuario y cuenta de desarrollador de Apple; priorizar iOS).
- [ ] Adaptador YouTube Music (solo apertura de app o playlist por enlace; sin librerías no oficiales ni extracción de audio).
- [ ] Asociar playlist a cada rutina y degradar sin interrumpir la sesión si la conexión falla.
- [ ] Minicontrol discreto en reproductor y selector en Preparación y Ajustes, mostrando solo capacidades soportadas.
- [ ] Verificar que no haya secretos en el código y pedir visto bueno de cierre.

## Criterios de aceptación
- [x] Crear una rutina de 5 ejercicios en menos de 1 minuto.
- [ ] Rutina de 30 minutos con menos de 1 segundo de desfase.
- [ ] Bloquear el teléfono 2 minutos y volver muestra la fase correcta.
- [ ] Avisos audibles sobre música de otra app sin detenerla.
- [ ] Cerrar la app a mitad de una rutina permite continuarla.
- [ ] Archivo con filas inválidas nunca cierra la app ni guarda datos corruptos.
- [ ] Todo funciona en modo avión, salvo música y descarga de imágenes remotas.
- [ ] Pruebas unitarias para máquina de estados, cálculo de calorías e importador.

## Fuera de alcance
Cuentas y sincronización en la nube, funciones sociales, pagos, relojes inteligentes, Apple Health y Health Connect. No implementar ni añadir código anticipado para ellos.
