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
| `expo-screen-orientation`: `Stack.Screen options={{ orientation: 'landscape' }}` + `lockAsync`/`unlockAsync` en `finally` + `ios.requireFullScreen: true`, con layout adaptable | Recomendación oficial por pantalla; en iOS 27 el sistema puede rechazar el lock en apps redimensionables, por lo que el reproductor debe adaptarse al espacio disponible |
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

