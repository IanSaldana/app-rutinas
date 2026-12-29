# App de rutinas de ejercicio: prompt inicial

## Tu rol

Actúa como desarrollador senior de React Native con buen criterio de producto y de UI/UX. Vas a construir una app móvil para crear rutinas de ejercicio por tiempo, ejecutarlas con un reproductor guiado en horizontal y guardar un historial.

Trabaja por fases (sección 12). Antes de escribir código, responde con:

1. La estructura de carpetas propuesta.
2. El modelo de datos final.
3. Las dudas que realmente bloqueen el avance. Para lo demás, toma una decisión razonable y anótala en `DECISIONES.md`.

Luego espera mi visto bueno y comienza con la Fase 1.

## 1. Stack

- Expo (última versión estable) con React Native y TypeScript estricto.
- Expo Router para la navegación.
- Reanimated y Gesture Handler para animaciones y gestos; `react-native-svg` o Skia para el anillo del temporizador.
- `expo-sqlite` para la persistencia. Los datos viven en el teléfono: sin backend ni cuentas de usuario en esta versión.
- Zustand para el estado de UI y de la sesión en curso.
- `expo-screen-orientation`, `expo-keep-awake`, `expo-audio`, `expo-haptics`, `expo-image`, `expo-notifications`, `expo-document-picker`.
- Development build desde el inicio, no Expo Go: la integración de música usa módulos nativos.

Verifica en la documentación oficial las versiones y APIs vigentes antes de instalar. No asumas APIs de memoria.

## 2. Pantallas

1. **Onboarding** (breve y omitible): peso, unidad (kg/lb) y objetivo semanal de sesiones. Explica que el peso se usa para estimar calorías.
2. **Inicio**: dashboard de rutinas, botón destacado para crear una y resumen semanal.
3. **Editor de rutina**: crear y editar.
4. **Biblioteca de ejercicios**: predefinidos, importados y propios.
5. **Importar**: selección de archivo, vista previa y confirmación.
6. **Reproductor**: ejecución en horizontal.
7. **Resumen final**: tiempo, calorías, estrellas y comentario.
8. **Historial**: sesiones anteriores y su detalle.
9. **Ajustes**: peso, sonidos, voz, vibración, tema, música y respaldo.

## 3. Inicio

- Tarjetas de rutina con nombre, imagen o color, duración total, cantidad de ejercicios, última vez realizada y calificación promedio.
- Botón de iniciar directo en cada tarjeta, sin pasar por el detalle.
- Acciones: editar, duplicar, marcar favorita, exportar, eliminar (con opción de deshacer).
- Buscar, y ordenar por recientes, favoritas o duración.
- Resumen semanal: sesiones realizadas frente al objetivo, minutos y racha.
- Estado vacío útil: ofrece 3 rutinas de ejemplo listas para usar.
- Si quedó una sesión interrumpida, muestra "Continuar rutina" arriba.

## 4. Editor de rutina

- Datos generales: nombre, color o imagen, y categoría opcional.
- Valores por defecto: segundos de trabajo, segundos de descanso y cantidad de vueltas. Se aplican a cada ejercicio nuevo.
- Cada ejercicio puede sobrescribir su trabajo y su descanso.
- Descanso entre vueltas configurable aparte.
- Agregar ejercicios desde la biblioteca con selección múltiple; reordenar arrastrando; duplicar y eliminar con deslizamiento.
- La duración total se recalcula en vivo.
- Permite repetir un mismo ejercicio en la rutina.
- Validaciones: al menos 1 ejercicio, trabajo entre 5 y 3600 s, descanso entre 0 y 600 s.
- Guarda un borrador automático para no perder cambios al salir.

## 5. Biblioteca de ejercicios

- Incluye unos 40 ejercicios predefinidos, disponibles sin conexión y con textos en español. Cubre fuerza con peso corporal, cardio, core, movilidad y estiramiento.
- Campos: nombre, imagen, grupo muscular, equipamiento, dificultad, instrucciones breves, valor MET y si es unilateral.
- Filtros por grupo muscular, equipamiento y dificultad, más búsqueda que ignore tildes.
- El usuario puede crear ejercicios propios con foto de la cámara o galería.
- Imágenes: usa solo fuentes con licencia que permita su uso en una app. Evalúa `free-exercise-db`, confirma su licencia y documenta la fuente en `CREDITOS.md`. No uses imágenes tomadas de Google ni de otras apps.
- Si falta una imagen, muestra una ilustración neutra coherente con el diseño.

## 6. Importación y exportación

Formato estándar en JSON con campo de versión. Un archivo puede traer ejercicios, rutinas o ambos:

```json
{
  "version": 1,
  "exercises": [
    {
      "id": "sentadilla-salto",
      "name": "Sentadilla con salto",
      "muscleGroup": "piernas",
      "equipment": "ninguno",
      "difficulty": "intermedio",
      "met": 8.0,
      "unilateral": false,
      "image": "https://ejemplo.com/sentadilla.jpg",
      "instructions": "Baja hasta 90 grados y salta de forma explosiva."
    }
  ],
  "routines": [
    {
      "name": "Piernas rápido",
      "rounds": 3,
      "restBetweenRoundsSec": 60,
      "items": [
        { "exerciseId": "sentadilla-salto", "workSec": 60, "restSec": 20 }
      ]
    }
  ]
}
```

También acepta CSV, solo para ejercicios:

```csv
name,muscleGroup,equipment,difficulty,met,unilateral,image,instructions
Sentadilla con salto,piernas,ninguno,intermedio,8.0,false,,Baja hasta 90 grados y salta
```

Reglas:

- El único campo obligatorio de un ejercicio es `name`. Al resto se le asignan valores por defecto.
- Valida con un esquema (Zod). Muestra los errores por fila y en lenguaje claro: "Fila 4: falta el nombre".
- Vista previa antes de guardar, con conteo de válidos, con error y duplicados.
- Ante un duplicado, el usuario elige omitir, reemplazar o conservar ambos.
- Si hay errores parciales, permite importar solo los válidos.
- Descarga y guarda en local las imágenes remotas para que funcionen sin conexión.
- Ofrece descargar una plantilla de ejemplo en ambos formatos.
- La exportación de rutinas usa este mismo formato JSON, para poder compartirlas y reimportarlas.

## 7. Reproductor (la pantalla más importante)

### Flujo

Modela la sesión como una máquina de estados explícita, separada de la UI:

`preparación → cuenta 3-2-1 → trabajo → descanso → trabajo → … → finalizada`

La pausa está disponible en cualquier estado.

1. Al presionar "Iniciar", la app rota a horizontal con una transición fluida y oculta la barra de estado.
2. **Cuenta regresiva**: 3, 2, 1 a pantalla completa, con sonido y animación por número.
3. **Trabajo**: comienza el temporizador en cuenta regresiva y el anillo circular se vacía de forma continua.
4. **Al quedar 10 segundos**: suena un aviso, y el anillo y el número cambian visualmente. El ejercicio sigue hasta 0.
5. **Al llegar a 0**: suena un tono distinto y comienza el descanso.
6. **Descanso**: muestra "Siguiente: [ejercicio]", cambia a la imagen del próximo ejercicio y corre el tiempo de descanso. Los últimos 3 segundos hacen de cuenta 3-2-1 para el ejercicio que viene.
7. Se repite hasta terminar. Después del último ejercicio no hay descanso: pasa directo al resumen y vuelve a vertical.

Casos especiales:

- Trabajo de 15 s o menos: omite el aviso de 10 segundos y avisa a los 3.
- Descanso 0: pasa directo al siguiente ejercicio con un tono de cambio.
- Ejercicio unilateral: avisa a la mitad del tiempo para cambiar de lado.

### Diseño en horizontal

- Arriba: título del ejercicio, y progreso ("Ejercicio 3 de 8 · Vuelta 1 de 3").
- Mitad izquierda: foto de referencia.
- Mitad derecha: anillo circular con el tiempo al centro, en números grandes legibles a 2 metros.
- Controles: pausar, anterior, siguiente, sumar 10 s al descanso y salir (con confirmación). Se atenúan tras unos segundos y reaparecen al tocar.
- Minicontrol de música discreto, si hay un servicio conectado.
- Respeta las zonas seguras (notch e isla dinámica) en ambos sentidos del modo horizontal.

### Requisitos técnicos

- Calcula el tiempo restante con marcas de tiempo, no restando segundos en un `setInterval`. No debe haber desfase en una rutina de 30 minutos.
- La animación del anillo corre en el hilo de UI.
- Mantén la pantalla encendida durante la sesión.
- Si la app pasa a segundo plano, al volver debe mostrar la fase y el tiempo correctos. Programa notificaciones locales para los cambios de fase mientras esté fuera, y cancélalas al volver o pausar.
- Pausa automáticamente ante una llamada entrante, si la plataforma lo permite.
- Los avisos deben sonar **sobre** la música de otras apps, bajándole el volumen un instante, sin detenerla.
- Guarda el progreso en cada cambio de fase para recuperar la sesión si la app se cierra.
- Precarga la imagen siguiente para que no parpadee.
- Libera la orientación al salir, incluso si hay un error.

### Avisos

- Sonidos distintos para cuenta regresiva, inicio, 10 segundos, descanso y fin.
- Vibración diferenciada por evento.
- Voz opcional en español (`expo-speech`) que anuncia el próximo ejercicio.
- Cada tipo de aviso se puede desactivar por separado.

## 8. Resumen final

- Celebración breve y sobria.
- Tiempo total, tiempo activo, tiempo de descanso y ejercicios completados y omitidos.
- Calorías estimadas, sumando cada fase según el tiempo real: `kcal = MET × peso en kg × horas`. Usa MET 1.5 para el descanso. No cuentes las pausas.
- Muéstralas redondeadas y como "aprox.", con una nota que explique que es una estimación. Sin peso registrado, invita a ingresarlo en vez de inventar un valor.
- Calificación de 1 a 5 estrellas, animada.
- Comentario libre como recordatorio, por ejemplo "bajar el descanso a 15 s".
- Ese último comentario se muestra la próxima vez, en la pantalla de preparación de la misma rutina.
- Si la sesión se terminó antes, guárdala como incompleta con sus datos reales.

## 9. Historial

- Lista y calendario de sesiones, con detalle de cada una.
- Gráfico simple de minutos por semana.
- Cada sesión guarda una copia de la rutina tal como estaba, para que editarla o borrarla no altere el historial.

## 10. Diseño visual

- Minimalista: base neutra, mucho espacio y un solo color de acento. El trabajo usa el acento y el descanso un segundo tono más calmado, para reconocer la fase de un vistazo.
- No dependas solo del color: acompaña cada fase con texto.
- Tema claro y oscuro. El reproductor usa fondo oscuro por defecto.
- Tipografía con números tabulares en el temporizador, para que los dígitos no salten.
- Define tokens de color, espaciado, radios, tipografía y duración de animaciones en un solo archivo. No uses valores sueltos en los componentes.
- Propón 2 paletas con sus valores hexadecimales antes de implementar la UI y espera mi elección.

### Animaciones

- Transición de elemento compartido desde la tarjeta de la rutina hacia su preparación.
- Entre ejercicios, la imagen y el título cambian con desplazamiento y fundido.
- El fondo pasa gradualmente del color de trabajo al de descanso.
- Respuesta táctil en botones, tarjetas y arrastre.
- Transiciones de 200 a 400 ms, a 60 fps, y nunca deben retrasar el temporizador ni bloquear un toque.
- Respeta la preferencia del sistema de reducir movimiento.

### Accesibilidad

- Contraste mínimo WCAG AA, áreas táctiles de 44 pt o más, etiquetas para lector de pantalla y soporte de texto ampliado.

## 11. Música

Esta es una funcionalidad adicional: la app debe funcionar completa sin ella. Crea una interfaz común `MusicProvider` (conectar, desconectar, reproducir, pausar, siguiente, anterior, pista actual) con un adaptador por servicio. Cada adaptador declara qué capacidades soporta y la UI muestra solo esas.

- **Spotify**: control de reproducción con su SDK o Web API oficial, con OAuth PKCE. Considera que el control requiere cuenta Premium y que el modo de desarrollo limita la cantidad de usuarios.
- **Apple Music**: MusicKit. Requiere suscripción del usuario y cuenta de desarrollador de Apple. Prioriza iOS.
- **YouTube Music**: no tiene API oficial de reproducción. Limítate a abrir la app o una playlist mediante enlace. No uses librerías no oficiales ni extraigas audio.

Permite asociar una playlist a cada rutina, para abrirla o reproducirla al iniciar. Si falla la conexión con el servicio, la rutina continúa sin interrupción.

Antes de implementar cada servicio, revisa su documentación y términos vigentes y entrégame un resumen de requisitos, límites y pasos de registro. No incluyas secretos en el código de la app.

## 12. Fases

No avances a la siguiente fase sin mi aprobación. Al cerrar cada una, dime qué hiciste, cómo probarlo y qué quedó pendiente.

1. **Base**: proyecto, navegación, tokens de diseño, base de datos y ejercicios predefinidos.
2. **Rutinas**: inicio, biblioteca y editor.
3. **Reproductor**: motor del temporizador con pruebas, pantalla horizontal, sonidos y segundo plano.
4. **Cierre de sesión**: resumen, calificación, comentario e historial.
5. **Importar y exportar**.
6. **Pulido**: animaciones, accesibilidad, estados vacíos y rendimiento.
7. **Música**: Spotify, luego Apple Music, luego el enlace a YouTube Music.

## 13. Criterios de aceptación

- Creo una rutina de 5 ejercicios en menos de 1 minuto.
- Una rutina de 30 minutos termina con menos de 1 segundo de desfase.
- Bloquear el teléfono 2 minutos y volver muestra la fase correcta.
- Los avisos se escuchan con música de otra app sonando, sin detenerla.
- Cerrar la app a mitad de una rutina permite continuarla.
- Un archivo con filas inválidas nunca cierra la app ni guarda datos corruptos.
- Todo funciona en modo avión, salvo la música y la descarga de imágenes remotas.
- Hay pruebas unitarias para la máquina de estados, el cálculo de calorías y el importador.

## 14. Fuera de alcance por ahora

Cuentas y sincronización en la nube, funciones sociales, pagos, relojes inteligentes, Apple Health y Health Connect. Deja el código ordenado para sumarlos después, pero no los implementes ni agregues código anticipado para ellos.
