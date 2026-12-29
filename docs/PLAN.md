# Plan de implementación — app-rutinas

Reglas: una fase a la vez, **no avanzar sin aprobación**. Al cerrar cada fase: qué hice, cómo probarlo, qué quedó pendiente. Ver `docs/DECISIONES.md` y `Memory.md`.

## Fase 1 — Base
- [ ] Crear proyecto Expo SDK 58 con plantilla blank TypeScript y `tsconfig.json` estricto.
- [ ] Instalar dependencias fijadas a SDK 58 (Router, SQLite, Audio, ScreenOrientation, Notifications, KeepAwake, Haptics, Image, DocumentPicker, Speech, FileSystem, Font, Reanimated, GestureHandler, SVG, Zustand, Zod); verificar con `npx expo-doctor`.
- [ ] Configurar `app.json`: `ios.bundleIdentifier` único, `ios.requireFullScreen: true`, plugins `expo-font`, `expo-audio` (`enableBackgroundPlayback: true`), `expo-notifications` (`enableRemoteNotifications: false`).
- [ ] Añadir fuente variable `Archivo.ttf` (ejes `wght` y `wdth`) y `ThemeProvider` + `useReducedMotion`.
- [ ] Crear `src/theme/tokens.ts` con los 24 hex, mapa de fases, escala tipográfica con `fontVariationSettings`, espaciado, radios, geometría, duraciones y tema oscuro derivado.
- [ ] Definir `src/domain/types.ts` y `defaults.ts` (perfil, ejercicio, rutina, ítem, sesión, checkpoint, borrador, máquina e importación).
- [ ] Crear `src/data/db/migrations/001_initial.sql` y `client.ts` con `SQLiteProvider`, WAL y `PRAGMA user_version`.
- [ ] Escribir seed idempotente: ~40 ejercicios en español, ilustraciones SVG nativas, rutinas de ejemplo y perfil (`weightKg: null`, `weeklyGoal: 4`).
- [ ] Implementar repositorios: `profile`, `exercises`, `routines`, `sessions`, `checkpoints`, `drafts`.
- [ ] Navegación base: `_layout.tsx`, `index.tsx` (gate onboarding), `(tabs)/_layout.tsx` con TabBar SVG de 4 pestañas y placeholders con tokens.
- [ ] Crear `docs/DECISIONES.md` y `CREDITOS.md` con la licencia verificada de `free-exercise-db`.
- [ ] Verificar `npx tsc --noEmit`, `npx expo start` + Expo Go en iPhone, inspector `Shift+M` y modo avión.
- [ ] Entregar resumen y pedir visto bueno para Fase 2.

## Fase 2 — Rutinas
- [ ] Onboarding breve y omitible: peso, unidad kg/lb, objetivo semanal, explicación de calorías.
- [ ] Inicio: tarjeta destacada, lista de rutinas, resumen semanal (sesiones vs objetivo, minutos, racha, barras L–D) y botón de crear.
- [ ] Inicio: búsqueda, orden por recientes/favoritas/duración y banner "Continuar rutina" si hay checkpoint.
- [ ] Acciones de tarjeta: editar, duplicar, favorita, exportar, eliminar con deshacer.
- [ ] Estado vacío útil que ofrece las rutinas de ejemplo.
- [ ] Biblioteca: grid de 2 columnas, búsqueda sin tildes y filtros por grupo muscular, equipamiento y dificultad.
- [ ] Biblioteca: alta de ejercicio propio con foto de cámara o galería e ilustración neutra de respaldo.
- [ ] Editor: nombre, color/imagen, categoría opcional y 4 steppers (trabajo, descanso, vueltas, descanso entre vueltas a 60 s).
- [ ] Editor: selección múltiple desde Biblioteca, repetir un mismo ejercicio, reordenar arrastrando, duplicar y eliminar con deslizamiento.
- [ ] Editor: sobrescritura de trabajo/descanso por ejercicio, duración total en vivo, validaciones y borrador automático.
- [ ] Preparación: nota de la última sesión, lista de ejercicios, selector de música y botón "Iniciar rutina".
- [ ] Verificar criterio "crear rutina de 5 ejercicios en <1 min" y pedir visto bueno para Fase 3.

## Fase 3 — Reproductor
- [ ] `timeline.ts`: generar segmentos desde la rutina (cuenta, trabajo, descansos, descanso entre vueltas).
- [ ] `machine.ts`: máquina pura (`ready → countdown → work → rest → finished`, `paused` ortogonal) y eventos.
- [ ] `timer.ts`: cálculo por marcas de tiempo, pausa/reanudación y recuperación tras segundo plano.
- [ ] `alerts.ts`: aviso a los 10 s (o 3 s si trabajo ≤15 s), mitad de tiempo en unilateral, descanso 0, 3-2-1 al final del descanso.
- [ ] Pruebas unitarias de la máquina de estados y la generación de timeline.
- [ ] Rotación a horizontal, ocultar barra de estado y liberar orientación en `finally` incluso ante errores.
- [ ] UI horizontal: título y progreso, ilustración a la izquierda, anillo circular con `fontVariationSettings`/tabular a la derecha, zonas seguras.
- [ ] Controles (pausar, anterior, siguiente, sumar 10 s al descanso, salir con confirmación) que se atenúan y reaparecen al tocar; minicontrol de música.
- [ ] Overlays: cuenta 3-2-1 con "Comenzar" si se pausó y pantalla "Rutina terminada".
- [ ] Sonidos diferenciados por evento con `expo-audio` (`duckOthers`), vibración diferenciada, voz opcional en español e interruptores por tipo.
- [ ] `expo-keep-awake`, precarga de la imagen siguiente y guardado de checkpoint en cada cambio de fase.
- [ ] Notificaciones locales para cambios de fase en segundo plano, cancelación al volver o pausar y pausa automática ante llamada entrante.
- [ ] Verificar rutina de 30 min con <1 s de desfase y bloqueo de 2 min con fase correcta al volver; pedir visto bueno para Fase 4.

## Fase 4 — Cierre de sesión
- [ ] `calories.ts`: `kcal = MET × peso kg × horas` con MET 1.5 en descanso, sin contar pausas; pruebas unitarias.
- [ ] Resumen final: tiempo total, activo y de descanso, ejercicios completados y omitidos.
- [ ] Calorías redondeadas como "aprox." con nota de estimación; sin peso, invitar a ingresarlo.
- [ ] Calificación animada de 1 a 5 estrellas y campo de nota libre.
- [ ] Guardar sesión con copia inmutable de la rutina y sus ejercicios; sesiones cortadas se guardan como incompletas con datos reales.
- [ ] Mostrar la última nota en la Preparación de la misma rutina.
- [ ] Historial: lista, calendario, detalle de sesión, gráfico de minutos por semana y racha.
- [ ] Verificar y pedir visto bueno para Fase 5.

## Fase 5 — Importar y exportar
- [ ] Esquema Zod para JSON v1 (ejercicios y rutinas) y CSV (solo ejercicios), con valores por defecto cuando solo llegue `name`.
- [ ] Parseadores JSON/CSV con errores por fila y mensajes claros ("Fila 4: falta el nombre").
- [ ] Vista previa con conteo de válidos, con error y duplicados; estrategias omitir, reemplazar o conservar ambos; importar solo los válidos.
- [ ] Descarga y guardado local de imágenes remotas para funcionamiento sin conexión.
- [ ] Plantillas de ejemplo descargables en JSON y CSV.
- [ ] Exportación de rutinas en JSON v1 y exportación de respaldo completo.
- [ ] Pruebas unitarias del importador con archivos malformados y parcialmente inválidos.
- [ ] Verificar que un archivo inválido nunca cierra la app ni guarda datos corruptos; pedir visto bueno para Fase 6.

## Fase 6 — Pulido
- [ ] Transición de elemento compartido desde la tarjeta de rutina hacia Preparación.
- [ ] Cambio de imagen y título entre ejercicios con desplazamiento y fundido; transición gradual de fondo trabajo → descanso.
- [ ] Respuesta táctil en botones, tarjetas y arrastre; duraciones 200–400 ms a 60 fps; respetar `reduce motion`.
- [ ] Accesibilidad: contraste WCAG AA, áreas ≥44 pt, etiquetas para lector de pantalla y soporte de texto ampliado.
- [ ] Estados vacíos, mensajes de error y recuperación ante fallos.
- [ ] Rendimiento del anillo y listas; verificación completa en modo avión y de los criterios de aceptación.
- [ ] Entregar resumen y pedir visto bueno para Fase 7.

## Fase 7 — Música
- [ ] Revisar documentación y términos vigentes y entregar resumen de requisitos, límites y pasos de registro de cada servicio antes de implementarlo.
- [ ] Definir interfaz común `MusicProvider` (conectar, desconectar, reproducir, pausar, siguiente, anterior, pista actual) con declaración de capacidades por adaptador.
- [ ] Adaptador Spotify (OAuth PKCE, Premium, modo de desarrollo limitado; associated domains requieren cuenta de pago).
- [ ] Adaptador Apple Music (MusicKit, suscripción del usuario y cuenta de desarrollador de Apple; priorizar iOS).
- [ ] Adaptador YouTube Music (solo apertura de app o playlist por enlace; sin librerías no oficiales ni extracción de audio).
- [ ] Asociar playlist a cada rutina y degradar sin interrumpir la sesión si la conexión falla.
- [ ] Minicontrol discreto en reproductor y selector en Preparación y Ajustes, mostrando solo capacidades soportadas.
- [ ] Verificar que no haya secretos en el código y pedir visto bueno de cierre.

## Criterios de aceptación
- [ ] Crear una rutina de 5 ejercicios en menos de 1 minuto.
- [ ] Rutina de 30 minutos con menos de 1 segundo de desfase.
- [ ] Bloquear el teléfono 2 minutos y volver muestra la fase correcta.
- [ ] Avisos audibles sobre música de otra app sin detenerla.
- [ ] Cerrar la app a mitad de una rutina permite continuarla.
- [ ] Archivo con filas inválidas nunca cierra la app ni guarda datos corruptos.
- [ ] Todo funciona en modo avión, salvo música y descarga de imágenes remotas.
- [ ] Pruebas unitarias para máquina de estados, cálculo de calorías e importador.

## Fuera de alcance
Cuentas y sincronización en la nube, funciones sociales, pagos, relojes inteligentes, Apple Health y Health Connect. No implementar ni añadir código anticipado para ellos.
