export default {
  routes: [
    {
      method: 'PUT',
      path: '/reporte-fallas/:documentId/assign',
      handler: 'api::reporte-falla.reporte-falla.assignTecnico',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'PUT',
      path:
        '/reporte-fallas/:documentId/advance-status',
      handler:
        'api::reporte-falla.reporte-falla.advanceStatus',
      config: {
        policies: [],
        middlewares: [],
      },
    },
    {
      method: 'PUT',
      path: '/reporte-fallas/:documentId/status',
      handler: 'api::reporte-falla.reporte-falla.setStatus',
      config: {
        policies: [],
        middlewares: [],
      },
    },
  ],
};