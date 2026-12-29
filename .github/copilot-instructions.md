# Copilot instructions — app-rutinas

## Rol y fuentes de verdad
Actúa como desarrollador senior de React Native, producto y UI/UX. Antes de tocar código lee:
- `docs/PROMPT-app-rutinas.md` → fuente de verdad **funcional**.
- `docs/maqueta/` → fuente de verdad **visual y de comportamiento de referencia** (artboards `.dc.html` y `canvas.json`).
- `docs/PLAN.md`, `docs/DECISIONES.md`, `Memory.md` → estado, tareas y decisiones ya cerradas.

En lo visual manda la maqueta; en lo funcional manda el prompt. La paleta y la tipografía están aprobadas: **no propongas paletas alternativas**.

## Reglas de implementación
- Componentes **nativos de React Native** únicamente: prohibido WebView, HTML copiado o CSS de la maqueta.
- TypeScript estricto; Expo Router; **todos** los tokens (color, espaciado, radios, tipografía, duraciones) en `src/theme/tokens.ts`. Ningún valor suelto en componentes.
- Lógica del temporizador, calorías e importación en módulos puros de `src/domain/` con pruebas unitarias; la UI no contiene reglas de negocio.
- Tiempo restante calculado con marcas de tiempo, nunca restando segundos en `setInterval`. Anillo en el hilo de UI (Reanimated).
- Accesibilidad: contraste WCAG AA, áreas táctiles ≥44 pt, etiquetas para lector de pantalla, texto ampliado, `reduce motion`. Animaciones de 200–400 ms a 60 fps sin bloquear toques ni el temporizador.
- Sin comentarios en el código salvo petición explícita. Sin secretos ni claves en el repositorio.
- No instales ni asumas APIs de memoria: verifica versiones y APIs en la documentación oficial antes de añadir dependencias.
- Persistencia local con `expo-sqlite` (WAL, `user_version`, migraciones, seed idempotente). Sin backend, cuentas ni sincronización. Snapshot inmutable de la rutina en cada sesión del historial.

## Stack y entorno
Expo SDK 58 (RN 0.88, React 19.3, Node ≥22.13), Expo Router, Zustand, Zod, Reanimated, Gesture Handler, `react-native-svg`, `expo-sqlite`, `expo-audio`, `expo-screen-orientation`, `expo-notifications`, `expo-keep-awake`, `expo-haptics`, `expo-image`, `expo-document-picker`, `expo-speech`, `expo-file-system` (API `File`/`Directory`/`Paths`).
- Desarrollo en Windows + iPhone con **Expo Go** en Fases 1–6; development build local (`npx expo run:ios --device`, Personal Team) requiere Mac + Xcode y se reserva para Fase 7.
- APIs clave: `interruptionMode: 'duckOthers'` en `expo-audio` (avisos sobre música de otras apps sin detenerla), `enableBackgroundPlayback: true`, `enableRemoteNotifications: false`, `Stack.Screen options={{ orientation: 'landscape' }}` + `unlockAsync` en `finally`, `ios.requireFullScreen: true`, Archivo variable TTF + `fontVariationSettings` para el eje `wdth`.

## Flujo de trabajo
- Trabaja por fases según `docs/PLAN.md`. **No avances a la siguiente fase sin aprobación explícita.**
- Al cerrar una fase informa: qué hiciste, cómo probarlo y qué quedó pendiente.
- Verifica siempre con `npx tsc --noEmit` y las pruebas unitarias antes de declarar una fase terminada.
- Anota cualquier decisión nueva con su motivo en `docs/DECISIONES.md` y actualiza `Memory.md` (≤60 líneas).
- No hagas commit salvo petición explícita; si la hay, nunca incluyas secretos.

## Decisiones que no se deben revertir
- Ilustraciones SVG de la maqueta como imagen por defecto; no empaquetar JPG de `free-exercise-db` (proveniencia desconocida); `imageUri` admite foto propia o remota descargada a local.
- `weightKg: null` hasta que el usuario lo ingrese (70 solo placeholder).
- "Iniciar" abre Preparación (no hay pantalla de detalle); cuenta 3-2-1 automática; fondo ámbar en los últimos 10 s; overlay "Rutina terminada"; descanso entre vueltas configurable a 60 s por defecto.
- Importar acepta JSON v1 (ejercicios + rutinas) y CSV (solo ejercicios) con errores por fila y estrategias de duplicados.
- Música (Fase 7): interfaz común `MusicProvider` con capacidades por adaptador, degradación sin interrupción, sin secretos; revisar docs y términos vigentes y entregar resumen antes de implementar cada servicio.
