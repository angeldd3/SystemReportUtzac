import type { Core } from '@strapi/strapi';

// ============================================
// INDEX.TS
//
// bootstrap():
//   1. Carga el catálogo de servicios del formato de
//      inspección semanal si está vacío.
//   2. Agrega a los roles Técnico y Administrador los
//      permisos de las funciones nuevas (bitácora de
//      soporte, inspección semanal y cambio de estado).
//      Solo agrega los que falten; no quita ninguno.
// ============================================

const SERVICIOS_INSPECCION = [
  'Conexión enlace NOC Metrocarrier de internet',
  'Enlace UTZAC -Pinos',
  'Pagina institucional',
  'Plataforma de aprendizaje English Academy',
  'Plataforma de aprendizaje Moodle',
  'Sistema de Control Escolar (SITO)',
  'Servicio de Licencias AUTOCAD',
  'Servicio DNS externo',
  'Servicio DNS interno',
  'Sistema de video vigilancia',
  'Controlador Inalámbrico Ruckus',
  'Servicio Proxy Web',
  'Conmutador Telefónico',
  'Mini Split Enfriador de temperatura Site',
  'Servicio de referencias',
  'Conexión Reloj Checador',
];

const CRUD = ['find', 'findOne', 'create', 'update', 'delete'];

const PERMISOS: Record<string, string[]> = {
  tecnico: [
    'api::reporte-falla.reporte-falla.setStatus',
    ...CRUD.map((a) => `api::bitacora-soporte.bitacora-soporte.${a}`),
    ...CRUD.map((a) => `api::inspeccion-semanal.inspeccion-semanal.${a}`),
    'api::catalogo-servicio-inspeccion.catalogo-servicio-inspeccion.find',
    'api::departamento.departamento.find',
    'api::tipo-solicitud.tipo-solicitud.find',
  ],
  administrador: [
    'api::reporte-falla.reporte-falla.setStatus',
    ...CRUD.map((a) => `api::bitacora-soporte.bitacora-soporte.${a}`),
    ...CRUD.map((a) => `api::inspeccion-semanal.inspeccion-semanal.${a}`),
    ...CRUD.map((a) => `api::catalogo-servicio-inspeccion.catalogo-servicio-inspeccion.${a}`),
    'api::departamento.departamento.find',
    'api::tipo-solicitud.tipo-solicitud.find',
  ],
};

async function seedCatalogo(strapi: Core.Strapi) {
  const UID = 'api::catalogo-servicio-inspeccion.catalogo-servicio-inspeccion';
  const total = await strapi.db.query(UID).count();
  if (total > 0) return;

  for (const [i, actividad] of SERVICIOS_INSPECCION.entries()) {
    await strapi.documents(UID as any).create({
      data: { numero: i + 1, actividad, activo: true } as any,
    });
  }
  strapi.log.info(`[bootstrap] Catálogo de inspección cargado (${SERVICIOS_INSPECCION.length} servicios).`);
}

async function ensurePermissions(strapi: Core.Strapi) {
  const roleQuery = strapi.db.query('plugin::users-permissions.role');
  const permQuery = strapi.db.query('plugin::users-permissions.permission');

  for (const [type, actions] of Object.entries(PERMISOS)) {
    const role = await roleQuery.findOne({ where: { type } });
    if (!role) continue;

    const existing = await permQuery.findMany({
      where: { role: role.id, action: { $in: actions } },
      select: ['action'],
    });
    const have = new Set(existing.map((p: any) => p.action));

    const missing = actions.filter((a) => !have.has(a));
    for (const action of missing) {
      await permQuery.create({ data: { action, role: role.id } });
    }
    if (missing.length) {
      strapi.log.info(`[bootstrap] Permisos agregados al rol "${type}": ${missing.length}.`);
    }
  }
}

export default {
  register(/* { strapi }: { strapi: Core.Strapi } */) {},

  async bootstrap({ strapi }: { strapi: Core.Strapi }) {
    try {
      await seedCatalogo(strapi);
      await ensurePermissions(strapi);
    } catch (error) {
      strapi.log.error(`[bootstrap] ${(error as Error).message}`);
    }
  },
};
