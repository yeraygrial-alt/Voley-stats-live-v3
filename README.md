# VOLEY STATS LIVE — Versión 3

Aplicación web progresiva (PWA) para registrar estadísticas de voleibol de sala desde móvil o tablet.

## Puesta en marcha

### Opción recomendada: servidor local
El Service Worker y la instalación PWA necesitan servir la aplicación por `http://localhost` o HTTPS; abrir `index.html` directamente como `file://` permite probar la interfaz, pero no activa la caché offline.

Con Python 3 instalado, abre una terminal dentro de la carpeta descomprimida y ejecuta:

```bash
python -m http.server 8000
```

En el mismo dispositivo abre `http://localhost:8000`. Para probar en un móvil conectado a la misma Wi-Fi, utiliza la IP local del ordenador, por ejemplo `http://192.168.1.20:8000`. Para instalar desde otro dispositivo mediante Internet se necesita alojarla en un servidor HTTPS (por ejemplo, GitHub Pages, Netlify o un hosting propio).

## Instalación

- **Android (Chrome):** abre la dirección HTTPS de la aplicación, pulsa el menú ⋮ y elige «Instalar aplicación» o «Añadir a pantalla de inicio». Confirma.
- **iPhone/iPad (Safari):** abre la dirección HTTPS, pulsa Compartir y elige «Añadir a pantalla de inicio».

Tras la primera carga completa, los archivos principales quedan cacheados por el Service Worker. Los datos se guardan en `localStorage` del navegador y se mantienen al cerrar y volver a abrir la aplicación en el mismo dispositivo/navegador.

## Funciones implementadas

- Creación y edición de equipos, hasta 14 jugadores, dorsal, posición de pista y hasta dos líberos.
- Creación de partidos con equipo, rival, fecha y competición.
- Registro en directo desde pista de seis posiciones. Se selecciona jugador, fundamento y valoración. Tras guardar, se conserva el jugador seleccionado y se vuelve al menú de fundamentos.
- Marcador independiente de las valoraciones técnicas, con controles +/−.
- Cierre de sets y partido; resúmenes por set e informe final.
- Estadísticas por jugador y fundamento, errores, acciones positivas y gráficos de barras.
- Biblioteca de partidos finalizados, exportación CSV con separador `;` (compatible con Excel en configuración regional española) y copia JSON.
- PWA con manifest, icono SVG y Service Worker.

## Alcance y limitaciones conocidas

- La posición 1–6 se asigna manualmente en la ficha de jugador. Si no se asigna, se muestra el orden de la plantilla. No hay rotación automática.
- No están implementados el control reglamentario de rotaciones, sustituciones, reemplazos de líbero, sanciones, validación de tanteo ni reglas automáticas de fin de set/partido.
- El entrenador actualiza el marcador manualmente. El marcador no se deduce de las valoraciones.
- «Acciones positivas» es un indicador inicial basado en una lista explícita de valoraciones; no es una métrica oficial FIVB y no implica punto ganado.
- Los datos son locales a un navegador y dispositivo. Borrar datos del navegador puede eliminarlos. Exporta periódicamente una copia CSV/JSON.
- No existe sincronización en la nube, cuentas de usuario ni colaboración multi-dispositivo.
- El proyecto toma el voleibol de sala FIVB como referencia conceptual, pero **no afirma cumplimiento íntegro del reglamento FIVB**.

## Estructura

- `index.html`: punto de entrada.
- `styles.css`: interfaz adaptable.
- `app.js`: equipos, partidos, registro, estadísticas y exportación.
- `manifest.webmanifest`: configuración PWA.
- `sw.js`: caché offline.
- `assets/icon.svg`: icono.

## Privacidad
No se transmiten datos a un servidor. La aplicación almacena los registros en el almacenamiento local del navegador.


## Mejoras de gestión de partido (V4 integrada sobre la estructura V3)

Esta edición conserva las secciones y herramientas de V3: Inicio, Equipos, Partidos, Directo y Biblioteca, además del registro por fundamentos, informes, estadísticas individuales, exportación CSV, copia JSON y funcionamiento PWA/offline.

Antes de crear un partido se puede:
- Elegir seis titulares distintos y asignarlos a las posiciones 1–6.
- Elegir rotación automática o manual.
- Indicar si el equipo comienza sacando o recibiendo.

Durante el partido se puede:
- Consultar la alineación actual en la pista.
- Rotar manualmente las posiciones.
- En modo automático, rotar al ganar un punto mientras el equipo estaba recibiendo.
- Sustituir jugadores de pista por jugadores de banquillo. La interfaz cuenta hasta seis cambios por set.

**Alcance de las sustituciones:** esta versión implementa un contador básico de seis cambios por set; no implementa el reglamento completo de reingresos FIVB ni cambios específicos de líbero. Los líberos siguen registrados en la plantilla, pero no se ofrecen como cambios ordinarios de pista.

**Datos:** la aplicación sigue guardando los datos en el almacenamiento local del navegador/dispositivo. No sincroniza plantillas ni partidos entre dispositivos. Los partidos V3 existentes se conservan; al abrirlos por primera vez, la alineación se inicializa a partir de las posiciones de plantilla disponibles.


## Campo y marcador automático

- El campo se muestra desde la perspectiva del equipo propio, con la red arriba.
- Distribución visual: fila delantera 4–3–2 y fila zaguera 5–6–1. Al tocar una zona se selecciona al jugador que ocupa esa posición.
- «Saque · Punto directo», «Ataque · Punto directo» y «Bloqueo · Punto directo» suman automáticamente un punto al equipo propio.
- Cualquier acción registrada como «Error» suma automáticamente un punto al rival.
- Las valoraciones positivas que no sean punto directo no modifican el marcador.
- Cuando el equipo propio gana un punto estando en recepción, la rotación automática se aplica si está seleccionada; en modo manual se puede rotar con el botón correspondiente.
