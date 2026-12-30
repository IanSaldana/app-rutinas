# Decisiones tomadas y su motivo

Regla general aplicada: **en lo visual manda la maqueta; en lo funcional manda el prompt**. La paleta y la tipografía de la maqueta están aprobadas, por lo que se omitió el paso de proponer 2 paletas (`PROMPT-app-rutinas.md` §10).

## Contradicciones prompt ↔ maqueta

| # | Decisión | Motivo |
|---|---|---|
| 1 | "Iniciar" en las tarjetas abre **Preparación**, y no existe pantalla de detalle separada | El prompt §3 prohíbe pasar por "el detalle", pero §8 y §10 mencionan la preparación y la maqueta enlaza a `Preparacion.dc.html`; "detalle" se interpreta como el editor |
| 2 | Ilustraciones SVG de la maqueta como imagen por defecto de los ~40 ejercicios; `imageUri` admite foto propia o importada | Manda lo visual. `free-exercise-db` publica los metadatos bajo Unlicense, pero el maintainer desconoce la procedencia de los JPG y el proyecto original desaconseja su uso comercial (issues #2 y #21); no se empaquetan sus fotos |
| 3 | Añadir un 4º stepper "Descanso entre vueltas" con valor por defecto 60 s | Prompt §4 y §6 lo exigen; 60 s coincide con el cálculo fijo `(vueltas-1)*60` de `Editor.dc.html` |
| 4 | Cuenta regresiva 3-2-1 automática; el botón "Comenzar" aparece solo si se pausó durante la cuenta | Prompt §7.1–7.2 describe inicio automático al pulsar "Iniciar"; la maqueta muestra "Comenzar" únicamente en estado de espera |
| 5 | Fondo ámbar en toda la pantalla durante los últimos 10 s, celeste reservado al descanso | Manda lo visual (`FaseAviso.dc.html`); se conserva la distinción trabajo/aviso vs descanso del prompt §10 |
| 6 | Overlay breve "Rutina terminada" antes del Resumen | Manda lo visual (`Reproductor.dc.html:83-88`), como transición previa a volver a vertical |
| 7 | Un interruptor por tipo de aviso (cuenta, inicio, 10 s, descanso, fin, cambio de lado, sonidos, vibración, voz) | Prompt §7 exige desactivación individual; se amplía la pantalla de Ajustes manteniendo el estilo de la maqueta |
| 8 | Tema oscuro derivado de `#1B2A41` / `#2C3E5B` y superficies claras; sin propuesta de 2 paletas | Prompt §2 y §10 exigen claro/oscuro; la maqueta solo define el claro más el reproductor oscuro; el usuario aprobó la paleta existente |
| 9 | Importar gestiona JSON v1 (ejercicios **y rutinas**) y CSV (solo ejercicios), con título y CTA dinámicos | Prompt §6; la maqueta solo mostraba el caso de ejercicios CSV |
| 10 | `weightKg: null` hasta confirmación del usuario; `70` únicamente como placeholder visual | Prompt §8 prohíbe inventar peso para calorías; la maqueta muestra 70 kg precargado |
| 11 | Sembrar rutinas de ejemplo en el primer arranque y reofrecerlas cuando la lista quede vacía | Manda lo visual (`Main.dc.html` las muestra) y se conserva el estado vacío útil del prompt §3 |
| 12 | Racha = semanas consecutivas con ≥1 sesión, mostrada en Inicio e Historial | `Historial.dc.html:23` define "Racha: 5 semanas"; el prompt §3 la pide también en Inicio |

## Stack, entorno e implementación

| Decisión | Motivo |
|---|---|
| Expo **SDK 58** (RN 0.88, React 19.3, Node ≥22.13) | Última estable verificada en `expo.dev/sdk` (dic 2026); SDK 59 estaba en beta hasta ene 2027 y el prompt pide la última estable |
| Archivo **variable TTF** (`Archivo[wdth,wght].ttf`, OFL) cargado con `useFonts` + `fontVariationSettings` (`'wght'`, `'wdth'`) | RN 0.88 / SDK 58 soporta ejes variables en iOS y Android; `@expo-google-fonts/archivo` solo trae pesos y no reproduce el `font-stretch: 112%/116%/120%` de la maqueta. Se usa `useFonts` (con `expo-splash-screen`) en lugar del config plugin de `expo-font` porque el plugin **no funciona en Expo Go** y requiere development build |
| **Expo Go SDK 58** en Fases 1–6 desde Windows + iPhone; development build local gratis (`npx expo run:ios --device`, Personal Team) diferido a Fase 7 | No hay Mac ni cuenta de Apple de pago; todos los módulos de las Fases 1–6 están incluidos en Expo Go. El dev build con módulos nativos exige macOS + Xcode (o EAS con cuenta de pago) |
| `expo-notifications` con `enableRemoteNotifications: false` y solo notificaciones locales | No se necesita APNs ni push remoto; evita requisitos de cuenta de pago en Personal Team |
| `expo-audio` con `interruptionMode: 'duckOthers'` y `enableBackgroundPlayback: true` | API oficial verificada en SDK 58: baja el volumen de otras apps sin detenerlas, cumple el requisito de avisos sobre música y añade `UIBackgroundModes: audio` (permitido sin cuenta de pago) |
| `expo-screen-orientation`: `Stack.Screen options={{ orientation: 'landscape' }}` + `lockAsync` (sin `unlockAsync`, ver Fase 3B) + `ios.requireFullScreen: true`, con layout adaptable | Recomendación oficial por pantalla; en iOS 27 el sistema puede rechazar el lock en apps redimensionables, por lo que el reproductor debe adaptarse al espacio disponible |
| `expo-sqlite` sin ORM, con WAL, `PRAGMA user_version`, migraciones y repositorios propios | Persistencia local simple, sin dependencias extra; inspector integrado (`Shift+M`) para verificar el seed |
| Sesión del historial con `routineSnapshot` inmutable + `session_checkpoints` separado | Editar o borrar una rutina no debe alterar el historial (prompt §9); el checkpoint permite "Continuar rutina" y recuperar tras cierre (prompt §7 y §3) |
| Temporizador con marcas de tiempo, timeline generado de forma pura y máquina de estados separada de la UI | Evita desfase en 30 min, hace testeable la lógica y permite recuperar fase exacta tras segundo plano (prompt §7 y §13) |
| Componentes nativos RN + `react-native-svg`, sin WebView ni HTML copiado; valores únicamente desde `src/theme/tokens.ts` | Instrucción explícita del usuario y prompt §10 |
| Sin commit automático y sin comentarios en el código | Reglas de operación del proyecto |
| Música diferida a Fase 7 con `MusicProvider` común y capacidades por adaptador; YouTube Music solo por enlace | Prompt §11: la app funciona completa sin música; se revisarán docs y términos vigentes y se entregará un resumen antes de implementar cada servicio. Sin cuenta de pago, associated domains (Spotify OAuth) y MusicKit no se pueden probar en dispositivo |

## Fase 2 (Rutinas)

| Decisión | Motivo |
|---|---|
| Inicio: búsqueda y orden discretos sobre la lista; tocar una fila o la tarjeta destacada abre el editor y un botón ⋯ abre las acciones | Elegido por el usuario; la maqueta no muestra estos controles y el prompt §3 los exige |
| Biblioteca: chips de grupo muscular como la maqueta y botón "Filtros" con panel para equipo y dificultad | Elegido por el usuario; mantiene la maqueta limpia sin perder filtros del prompt §5 |
| Editor: color, ilustración y categoría en una fila plegable "Apariencia"; sin foto propia por rutina | La maqueta no los muestra; el prompt §4 pide "color o imagen" y categoría opcional |
| Exportar solo desde las acciones de la tarjeta, no desde el editor; un único botón "Guardar" arriba | Manda lo visual (`Editor.dc.html`) y se evita duplicar acciones |
| Los colores de rutina se limitan a fondos claros; un color oscuro guardado se muestra como ámbar en la miniatura | La ilustración oscura sería invisible sobre fondo oscuro |
| El peso en lb se convierte y guarda en kg | `weightKg` es la base del cálculo de calorías |
| El borrador de una rutina nueva usa una clave fija y solo se guarda si hay cambios | Permite recuperarlo al volver a pulsar "+" sin preguntar por borradores vacíos |
| `PRAGMA foreign_keys = ON` en cada arranque | SQLite lo aplica por conexión; antes solo se activaba al migrar |
| Fase 2 aprobada tras la prueba en iPhone, con las diferencias anteriores respecto a la maqueta | Visto bueno del usuario; el menú de acciones en Android (Alert limitado a 3 botones) queda como deuda porque la prueba fue en iOS |

## Fase 3A (motor del temporizador)

| Decisión | Motivo |
|---|---|
| "Siguiente" en trabajo pasa a su descanso y el ejercicio cuenta como omitido | Elegido por el usuario; coincide con `Reproductor.dc.html` |
| "Anterior" en trabajo va al ejercicio previo (en el primero lo reinicia); en descanso repite el recién hecho | Elegido por el usuario; coincide con `Reproductor.dc.html` |
| Tras cerrar la app la sesión vuelve en pausa, en la fase y el tiempo guardados | Elegido por el usuario. El checkpoint debe guardarse al cambiar de fase, pausar o ir a segundo plano |
| Durante la cuenta inicial se ignoran "Siguiente" y "Anterior" | El overlay de cuenta tapa los controles |
| Los avisos con más de 1 s de retraso se descartan | Evita una ráfaga de sonidos al volver del segundo plano |
| Un ejercicio completado sigue completado aunque se repita y se salte; el tiempo repetido sí se suma | El resumen cuenta ejercicios una vez y el tiempo real completo |
| `timeline_json` guarda un objeto versionado con segmentos, registro, duración actual e inicio | Permite recuperar la sesión sin migrar `session_checkpoints` |

## Fase 3B (Preparación y Reproductor)

| Decisión | Motivo |
|---|---|
| Con una sesión pendiente, Preparación ofrece "Continuar rutina" y "Empezar de nuevo" | Elegido por el usuario |
| "Ver resumen" abre una pantalla provisional con los totales; la sesión **no se guarda en el historial** hasta la Fase 4 | Elegido por el usuario |
| Salir pide confirmación, pausa el tiempo mientras el diálogo está abierto y descarta el checkpoint | Evita perder segundos mientras se decide; salir es una acción deliberada |
| La app queda en vertical (`Stack` `portrait_up`, `app.json` `default`) y solo el reproductor en horizontal | `app.json` en `portrait` impediría rotar el reproductor |
| Al salir del reproductor se bloquea en `PORTRAIT_UP` y no se llama a `unlockAsync` (reemplaza `lockAsync`/`unlockAsync` en `finally`) | `unlockAsync` antes de que iOS termine de girar fuerza de nuevo la orientación horizontal y la app quedaba atascada |
| Con `reduce motion` el anillo avanza segundo a segundo y no hay transición de color | Respeta la preferencia del sistema sin perder información |
| Con más de 24 ejercicios totales la barra de progreso es continua | Los segmentos serían demasiado estrechos |
| Los controles no se atenúan en pausa ni con lector de pantalla activo | Accesibilidad |
| Reproductor silencioso y sin minicontrol de música | Sonidos, vibración, voz y notificaciones son la siguiente subfase; música es Fase 7 |

## Fase 3C (avisos y segundo plano)

| Decisión | Motivo |
|---|---|
| Con el teléfono bloqueado avisan las notificaciones locales, no audio continuo | Elegido por el usuario; es lo que pide el prompt §7 |
| La pausa ante llamadas se difiere a la compilación propia | Elegido por el usuario; desde JavaScript no se distingue una llamada del centro de control |
| Siete tonos propios generados con `scripts/generate-sounds.mjs` | Sin problemas de licencia y reproducibles |
| `shouldPlayInBackground: false`; el plugin de `expo-audio` mantiene `enableBackgroundPlayback: true` | Evita sonidos duplicados con las notificaciones |
| La voz usa su propia sesión de audio (`useApplicationAudioSession: false`) | iOS baja la música solo mientras habla y la restaura |
| Si coinciden varios avisos suena uno: fin, cambio, inicio, descanso, cambio de lado, 10 s, cuenta | Evita sonidos superpuestos |
| Los interruptores por evento afectan a sonido, vibración y notificaciones de ese evento; el cambio sin descanso usa el de "Inicio" | Un interruptor por tipo de aviso |
| Las notificaciones usan el sonido de iOS y solo anuncian cambios de fase, hasta 64 | Los sonidos propios requieren compilar; 64 es el límite de pendientes de iOS |
| El permiso de notificaciones se pide al iniciar la rutina | Evita que el diálogo tape la cuenta regresiva |
| Fase 3 aprobada tras la prueba en iPhone; desfase a 30 min y bloqueo de 2 min quedan sin medición registrada | Visto bueno del usuario; son criterios de aceptación aún por confirmar |

## Fase 4 (cierre de sesión)

| Decisión | Motivo |
|---|---|
| Historial abre en Lista; Calendario es una vista alterna mensual con puntos en días con sesiones y filtro por día | Mantiene la composición de `Historial.dc.html` como referencia inicial e incorpora el calendario exigido por el prompt sin quitar el gráfico semanal |
| Cada sesión conserva el peso del perfil al iniciarla y calcula calorías al cerrarla; si no había peso, calorías y peso quedan `null` | Una edición posterior del perfil no debe reescribir las estimaciones históricas; no se inventa el valor ausente |
| El checkpoint versionado conserva el peso y la copia de rutina/ejercicios capturados al comenzar; al reanudar se reutilizan | Un cambio posterior del perfil o de la rutina no debe alterar los datos ni el MET de una sesión que sigue en curso |
| Salir antes de terminar guarda la sesión como incompleta con duraciones realmente registradas; el checkpoint se limpia al cerrar | Cumple el prompt §8 sin ofrecer reanudar una sesión que la persona decidió abandonar |
| Las sesiones conservan una copia versionada de la rutina y los ejercicios incluidos | Editar o borrar la rutina o el ejercicio no altera el detalle histórico |
| Las estrellas y la nota se guardan desde el CTA del Resumen; las sesiones incompletas abandonadas antes del Resumen quedan sin calificación ni nota | La referencia solicita guardar al terminar el Resumen y no obliga a interrumpir una salida anticipada para pedir comentarios |
| El objetivo semanal en Ajustes conserva el rango de 1–7 sesiones del onboarding; el peso puede quedar vacío y kg/lb se convierte a la unidad de almacenamiento kg | Reutiliza el perfil y las reglas ya implementadas en Fase 2 |
| Fase 4 aprobada tras la prueba del usuario en iPhone | Confirmación explícita de la prueba de resumen, calorías, calificación, nota, historial y ajustes |

## Fase 6 (pulido)

| Decisión | Motivo |
|---|---|
| Fases 5 y 7 quedan aplazadas; la Fase 6 se hace antes | Pedido del usuario |
| El selector de tema ofrece solo Claro y Oscuro | La base guarda únicamente esos dos valores; se eligió no añadir la opción de sistema |
| Los colores de marca (`brand`, `onBrand`, `onAccent`) no se invierten en modo oscuro | Garantiza contraste AA sobre fondos ámbar, celeste y azul marino |
| La transición tarjeta → Preparación usa el zoom nativo de Expo Router (`Link.AppleZoom`, iOS 18+) | Corre en el sistema; en versiones anteriores se ve la transición normal |
| Salir sin haber completado tiempo de trabajo no guarda sesión y limpia el checkpoint | Evita entradas vacías en el historial; precisa la regla de sesiones incompletas de la Fase 4 |
| Solo los ejercicios propios se editan o eliminan; no se elimina uno usado en rutinas o borradores | Conserva la integridad de las rutinas; el historial ya tiene su copia |
| Los ejercicios sin foto ni ilustración usan una figura neutra | Evita mostrar un movimiento que no corresponde |
| La intensidad (MET) de un ejercicio propio se limita a 1–20, con 4 por defecto | Evita estimaciones de calorías absurdas |
| "N de M ejercicios" cuenta ejercicios distintos, sin multiplicar por vueltas | Es la misma unidad que usan completados y omitidos |
| Los cambios de valor en steppers, el cambio de lado y la cuenta 3-2-1 se anuncian al lector de pantalla | No dependen de ver la pantalla |
| En Historial, deslizar a la derecha muestra Editar y Eliminar (con confirmación) | Pedido del usuario; también disponibles como acciones de accesibilidad |
| Editar una sesión corrige completados, incompleta, calificación y nota; no cambia tiempos, calorías ni la copia de la rutina | La sesión guarda cantidades, no qué ejercicios se omitieron, y los tiempos son los medidos |
| Fase 6 aprobada tras la prueba del usuario en iPhone | Confirmación explícita; las mediciones y criterios pendientes permanecen abiertos en el plan |
