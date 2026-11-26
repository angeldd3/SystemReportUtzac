# Producto: Sistema de Reportes de Falla — UTZAC

## Qué es
Aplicación interna de la Universidad Tecnológica de Zacatecas (UTZAC) para levantar, asignar, atender y cerrar reportes de falla de equipo y mobiliario (formato FAF), y para registrar la inspección semanal de servicios del Departamento de Soporte Técnico.

## Quién la usa
- **Usuario** (personal y docentes): levanta reportes, sigue su estado y valida la conformidad del servicio.
- **Técnico / laboratorista**: atiende los reportes asignados, cambia su estado (En proceso, Pendiente, Resuelto), registra diagnóstico y material, llena la inspección semanal y descarga la bitácora en PDF.
- **Administrador**: asigna técnicos, consulta todos los reportes e inspecciones y administra catálogos (departamentos, edificios, tipos de solicitud, usuarios).

Todos los roles la usan por igual en PC (escritorio, oficina, laboratorio) y en celular (pasillos, salones, en sitio junto al equipo).

## Modo de superficie
Operate: tareas frecuentes, listas de estado, formularios. La legibilidad, la consistencia y los objetivos táctiles importan más que la expresión.

## Restricciones
- Frontend Ionic 8 + Angular 20 (NgModule), backend Strapi 5.
- Se publica probablemente en localhost / red local; PWA instalable en localhost o HTTPS.
- Colores institucionales de la UTZAC: verde del sello #31533C, blanco y negro. Tema claro principal y tema oscuro alterno (ver DESIGN.md).
- Los PDF (FAF, bitácora, inspección) conservan el formato institucional en papel.
- Idioma: español (México).
