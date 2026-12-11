# CYLSTATS

Aplicación web progresiva para registrar estadísticas de voleibol, consultar el marcador y analizar el rendimiento durante el partido.

## Funciones
- Gestión de equipos y plantillas con hasta dos líberos.
- Configuración de seis titulares, rotación y colocador.
- Dos espacios opcionales para identificar los líberos de la plantilla en cada partido. Solo uno puede estar en pista simultáneamente según el reglamento.
- Registro de acciones y actualización automática del marcador en acciones que conceden punto.
- Nueva pestaña de Estadísticas para consultar en directo el marcador, acciones, positivos, errores, puntos derivados de acciones, rendimiento individual, fundamentos y últimas acciones.
- Informes, biblioteca y exportación CSV/JSON.
- Datos guardados localmente en el dispositivo y funcionamiento sin conexión tras la primera carga.

## Publicación
Sube el contenido de esta carpeta a la raíz del repositorio GitHub Pages, sustituyendo los archivos anteriores.

## Datos
Los datos permanecen en el almacenamiento local del navegador. La pestaña de estadísticas en directo muestra los datos del partido activo en ese dispositivo; no sincroniza estadísticas entre dispositivos.


Actualización V3: cada líbero asignado tiene un hueco independiente dentro de la pista y se puede tocar para registrar sus estadísticas. El fundamento Free (balón gratis) tiene estadísticas propias. Al cerrar cada set, la aplicación exige elegir de nuevo los seis jugadores y sus posiciones antes de continuar.


## Versión 4 · Modo horizontal para partido en directo

- Al girar el móvil a horizontal, la pantalla de Directo se reorganiza automáticamente.
- El marcador queda visible en la parte superior, con pista y panel de registro de acciones en paralelo.
- Los dos huecos de líbero siguen visibles dentro de la pista.
- Se añade el botón «Pantalla completa»; en dispositivos compatibles intenta bloquear la orientación horizontal.
- En este diseño compacto se ocultan la navegación y el historial de últimas acciones para aprovechar el espacio. La asignación de líberos sigue disponible en la vista vertical.
- Para volver al diseño habitual, gira el móvil a vertical o sal del modo de pantalla completa.

Para usarlo: abre un partido en Directo y gira el teléfono de lado. En Android, pulsa «Pantalla completa» si quieres aprovechar todo el alto de la pantalla.


## CYLSTATS V5
- Informes numéricos y gráficos al finalizar cada set y el partido.
- Análisis de las seis rotaciones del colocador (R1-R6), incluyendo acciones en saque y recepción.
- Cada acción guarda la rotación que ocupaba el colocador en el momento del registro.
- Mejorada la legibilidad de dorsales y nombres de jugadores en la pista en modo horizontal.
- Para obtener estadísticas R1-R6, marca primero al jugador que actúa como colocador en la pantalla Directo.


## CYLSTATS V7
- Biblioteca profesional de equipos y jugadores.
- Fichas compartidas de jugadores entre equipos.
- Fotografías de equipo y jugador con compresión local.
- Estadísticas individuales acumuladas y por temporada.
- Estadísticas colectivas e historial de partidos.
- Se conserva el registro en directo, rotaciones, informes y exportaciones de versiones anteriores.



## CYLSTATS V10 · Cronología y evolución del partido
- Gráfico de evolución del marcador por set, con líneas separadas para nuestro equipo y el rival.
- Gráfico del rendimiento técnico en tramos de cinco acciones, basado en las valoraciones registradas.
- Indicadores de tramos fuertes y flojos y listado cronológico de acciones del set.
- Los puntos manuales del marcador quedan guardados como eventos para que el gráfico pueda reconstruir las rachas en los partidos nuevos.
- En partidos antiguos, la evolución del marcador se reconstruye a partir de las acciones con punto registrado; los puntos manuales antiguos que no quedaron asociados a una acción no pueden recuperarse.
- El índice técnico es orientativo y se calcula con las valoraciones de CYLSTATS; no es una métrica oficial.
