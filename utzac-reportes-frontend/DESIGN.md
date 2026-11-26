# DESIGN.md — Sistema de Reportes de Falla UTZAC

Mundo visual: **Sello institucional**. El sistema se ve como la oficina propia de la UTZAC: un marco verde institucional alrededor de hojas de trabajo blancas tipo oficio. Superficie en modo *Operate*: primero la tarea, luego la expresión.

## Color
Estrategia contenida: neutros teñidos de verde más un solo color de acción. El estado de un reporte es lo único que lleva color propio.

| Token | Claro (principal) | Oscuro (alterno) | Uso |
|---|---|---|---|
| `--frame` | #31533C | #1F3527 | Marco: barra lateral (PC) y barra inferior (celular) |
| `--brand` | #31533C | #3F7A55 | Botón principal, paso actual, selección |
| `--brand-text` | #31533C | #8CC8A1 | Verde usado como texto o ícono; folio |
| `--bg` | #F2F4F1 | #0E1411 | Fondo de página |
| `--sheet` | #FFFFFF | #161E19 | Hojas (paneles) |
| `--line` | #DCE3DD | #27322B | Filetes y bordes |
| `--ink` / `-2` / `-3` | #121815 / #48534B / #66716A | #EDF2EE / #AAB6AE / #8A968E | Texto |

Los colores de estado tienen tres variantes (`--st-*`, `--st-*-bg` y `--st-*-line`):
- **asig**, Sin asignar: ámbar #995800.
- **proc**, En proceso: azul #1D5FB8.
- **pend**, Pendiente: rojo #B42335.
- **res**, Resuelto: verde #2C6A43.

El tema se elige entre Sistema, Claro y Oscuro (`ThemeService`, que pone `.theme-dark` en `<html>`).

## Tipografía
- **Montserrat**, la tipografía oficial de gob.mx. Es variable, se aloja en `src/assets/fonts` y tiene licencia OFL.
- Una sola familia, con números tabulares.
- Escala: h1 22–28 px/700, h2 18/700, títulos de hoja 15/700, cuerpo 15/400–500 y metadatos 13.

## Forma y espacio
- Radios: 8, 12 y 18 px (`--r-sm`, `--r-md` y `--r-lg`).
- Contenido de 1120 px como máximo; margen lateral de 16 px en celular y 28 px en PC.
- Las hojas llevan un filete de 1 px y una sombra suave con desplazamiento. No se anidan tarjetas.

## Componentes (src/theme/ui.scss y src/app/shared)
- **Marco**: `.frame` en `ion-menu` dentro de `ion-split-pane` a partir de 1024 px. Debajo de ese ancho se usa la barra inferior `.tabbar`, con 4 secciones por rol, y se oculta en formularios y detalles.
- **Hoja**: `.u-sheet`, con `__head` y `__body`.
- **Fila de reporte**: `.rrow`, con folio, estado, título con ícono de activo, metadatos y acciones. En PC se acomoda en tres columnas: folio, contenido y estado.
- **Folio**: `.folio`, una placa contorneada en verde con el número tabular.
- **Estado**: `<app-status-chip>`, una píldora tintada con punto de color.
- **Anillo-sello**: `<app-seal-ring>`, el avance (resueltos / total) dibujado como el anillo del sello, con la leyenda circular «RESUELTOS · UTZAC · SOPORTE TÉCNICO».
- **Trayecto**: `<app-report-track>`, con los pasos Registro → Asignado → Atención → Resuelto → Validado. Pendiente se muestra como paso detenido en rojo.
- **Controles**:
  - `.u-tabs`: filtros con conteo.
  - `.u-search`: búsqueda.
  - `.u-seg`: cambio rápido de estado.
  - `.u-choices`: estados como opciones de radio.
  - `.u-field`, `.u-input`, `.u-select` y `.u-textarea`: campos nativos.
- **Estados de pantalla**: `.u-state`, para carga, vacío y error, con una acción de salida.

## Movimiento
- Curvas: `--ease-out` cubic-bezier(.23,1,.32,1).
- Al presionar, escala 0,97 en 160 ms.
- Hover solo con un puntero fino.
- Momentos animados:
  - El arco del sello se dibuja al cargar.
  - El sello del login entra con un giro corto.
  - El cambio de tema usa View Transitions.
- Se respeta `prefers-reduced-motion`.

## Reglas
- Sin etiquetas pequeñas sobre los títulos.
- Sin barras de color en un solo lado de las tarjetas.
- Sin degradados de texto.
- Íconos solo de Ionicons, nunca glifos Unicode.
- El verde de marca se reserva para la acción principal y la selección; el color de estado, solo para el estado.
