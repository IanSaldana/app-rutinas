# Memory — app-rutinas

## Estado
- **Fase 1 completa**: Expo SDK 58 + TS estricto, Git inicializado, navegación Expo Router (4 pestañas SVG), `src/theme/tokens.ts`, `ThemeProvider`, Archivo variable (`useFonts`), `expo-sqlite ~58.0.20` con `SQLiteProvider` + WAL + `user_version`, migración `001_initial.ts`, seed idempotente de 40 ejercicios + 7 SVG de la maqueta + 4 rutinas y repositorios.
- Fuentes: `docs/PROMPT-app-rutinas.md` (funcional) y `docs/maqueta/` (visual). Ver `docs/PLAN.md`, `docs/DECISIONES.md` y `CREDITOS.md`.
- Verificado: `npx tsc --noEmit`, `npx expo-doctor` (20/20) y `npx expo export --platform ios`.

## Reglas de oro
- En lo visual manda la maqueta; en lo funcional manda el prompt. Paleta y tipografía ya aprobadas: **no proponer 2 paletas**.
- Recrear todo con componentes nativos de React Native: **sin WebView ni HTML copiado**.
- Un solo archivo de tokens (`src/theme/tokens.ts`); **ningún valor suelto** en componentes. TypeScript estricto.
- No avanzar de fase sin visto bueno. Al cerrar cada fase: qué hice, cómo probarlo, qué queda pendiente.
- No commitear salvo petición explícita. No añadir comentarios al código salvo petición explícita.
- Accesibilidad: WCAG AA, áreas ≥44 pt, etiquetas, texto ampliado, `reduce motion`. Animaciones 200–400 ms a 60 fps sin retrasar el temporizador.

## Entorno
- Windows (win32), iPhone del usuario, sin cuenta de desarrollador de Apple.
- Fases 1–6: **Expo Go SDK 58** (`npx expo start`, QR). Development build local gratis (`npx expo run:ios --device`, Personal Team) requiere Mac + Xcode: se deja para Fase 7.
- Sin cuenta de pago: sin APNs, sin associated domains (Spotify OAuth) ni MusicKit. Notificaciones locales y `UIBackgroundModes: audio` sí funcionan.

## Stack verificado (docs oficiales, dic 2026)
- Expo SDK **58** (última estable; 59 en beta), RN 0.88, React 19.3, Node ≥22.13, Expo Router, Zustand, Zod.
- `expo-sqlite ~58.0.20`: `SQLiteProvider`/`useSQLiteContext`, `runAsync`/`getAllAsync`, `withExclusiveTransactionAsync`, WAL + `user_version`, inspector `Shift+M`.
- `expo-audio ~58.0.12`: `useAudioPlayer`/`createAudioPlayer`, `setAudioModeAsync({ interruptionMode: 'duckOthers', playsInSilentMode: true, shouldPlayInBackground: false })`, plugin `enableBackgroundPlayback: true`.
- `expo-screen-orientation ~58.0.4`: `Stack.Screen options={{ orientation: 'landscape' }}` + `lockAsync`; al salir del reproductor bloquear `PORTRAIT_UP` sin `unlockAsync` (atascaba la app en horizontal); `ios.requireFullScreen: true`; iOS 27 puede rechazar el lock → layout adaptable.
- `expo-notifications ~58.1.12`: locales con `scheduleNotificationAsync` + `TIME_INTERVAL`; plugin `enableRemoteNotifications: false`.
- Tipografía: **Archivo variable TTF** (`wght`/`wdth`) + `fontVariationSettings: "'wght' 700, 'wdth' 112"` (RN 0.88). `fontVariant: ['tabular-nums']`.
- `expo-file-system` API nueva (`File`/`Directory`/`Paths`); Reanimated, Gesture Handler, `react-native-svg`, `expo-keep-awake`, `expo-haptics`, `expo-image`, `expo-document-picker`, `expo-speech`.

## Decisiones críticas
- Imágenes: ilustraciones SVG de la maqueta por defecto. `free-exercise-db`: metadatos Unlicense, **JPG de procedencia desconocida → no empaquetar**; `imageUri` sigue activo para foto propia/importada.
- `weightKg: null` (70 solo placeholder), racha en semanas, ejemplos sembrados + reofrecidos en vacío.
- "Iniciar" → Preparación; cuenta 3-2-1 automática; fondo ámbar a los 10 s; overlay "Rutina terminada"; 4º stepper "Descanso entre vueltas" a 60 s.
- Reproductor: tiempo por timestamps, anillo en hilo de UI, checkpoints en cada cambio de fase, notificaciones al salir de la app.

## Próximo paso
- **Fase 2 (Rutinas) completa y aprobada en iPhone**.
- **Fase 3 (Reproductor) completa y aprobada en iPhone**: motor en `src/domain/player/`, UI en `src/screens/player/`, avisos en `src/services/`.
- **Fase 4 completa y aprobada en iPhone**: resumen con estimación MET, feedback, snapshot inmutable, sesiones incompletas, Historial lista/calendario/detalle y edición de peso/objetivo en Ajustes. `tsc`, suite unitaria y exportación iOS pasan.
- Diferido a compilación propia: pausa ante llamada. Sin medición registrada: 30 min sin desfase y bloqueo de 2 min.
- Fases 5 (Importar y exportar) y 7 (Música) aplazadas por el usuario.
- **Fase 6 (Pulido) probada y aprobada en iPhone**; pendientes las verificaciones y mediciones detalladas en `docs/PLAN.md`.
- Pendiente menor: menú de acciones en Android (Alert solo muestra 3 botones). Fase 5 conecta el botón "Importar".
- Migración SQL como string TS (`001_initial.ts`) para compatibilidad con Metro sin configuración de artefactos `.sql`.
