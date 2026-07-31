import { factories } from '@strapi/strapi';

const UID = 'api::reporte-falla.reporte-falla' as const;

const ROLE_ADMIN = 'administrador';
const ROLE_TECNICO = 'tecnico';
const ROLE_USUARIO = 'usuario';

export default factories.createCoreController(UID, ({ strapi }) => ({


  // ── create ───────────────────────────────────────────────────────
  // Asigna automáticamente como reportante al usuario autenticado.
  async create(ctx) {
    const user = ctx.state.user;

    if (!user) {
      return ctx.unauthorized(
        'Debes iniciar sesión para crear un reporte.'
      );
    }

    const data = ctx.request.body?.data;

    if (!data || typeof data !== 'object') {
      return ctx.badRequest(
        'Los datos del reporte son requeridos.'
      );
    }

    // Sobrescribe cualquier reportante enviado desde el frontend.
    // Para relaciones con users-permissions se utiliza el id numérico.
    ctx.request.body.data = {
      ...data,
      reportante: user.id,
    };

    console.log('Creando reporte para el usuario:', {
      id: user.id,
      documentId: user.documentId,
      username: user.username,
    });

    // Ejecuta la creación normal de Strapi.
    return await super.create(ctx);
  },


  async find(ctx) {
    const user = ctx.state.user;

    if (!user) {
      return ctx.unauthorized('Debes iniciar sesión.');
    }

    const roleType = user.role?.type;
    const contentType = strapi.contentType(UID);
    const auth = ctx.state.auth;

    // Valida solamente los parámetros enviados por el cliente
    await strapi.contentAPI.validate.query(ctx.query, contentType, { auth });

    // Elimina parámetros no permitidos
    const sanitizedQuery = await strapi.contentAPI.sanitize.query(ctx.query, contentType, { auth });

    let filtroRol: Record<string, unknown> | null = null;

    if (roleType === ROLE_ADMIN) {
      filtroRol = null;
    } else if (roleType === ROLE_TECNICO) {
      filtroRol = {
        tecnico_asignado: {
          id: { $eq: user.id },
        },
      };
    } else if (roleType === ROLE_USUARIO) {
      filtroRol = {
        reportante: {
          id: { $eq: user.id },
        },
      };
    } else {
      return ctx.forbidden('No tienes permisos para acceder a este recurso.');
    }

    // Agrega el filtro obligatorio después de validar la consulta
    if (filtroRol) {
      sanitizedQuery.filters = {
        $and: [
          sanitizedQuery.filters || {},
          filtroRol,
        ],
      };
    }

    const { results, pagination } = await strapi
      .service(UID)
      .find(sanitizedQuery);

    const sanitizedResults = await strapi.contentAPI.sanitize.output(
      results,
      contentType,
      { auth }
    );

    return {
      data: sanitizedResults,
      meta: { pagination },
    };
  },

  // ── assignTecnico ────────────────────────────────────────────────
  async assignTecnico(ctx) {
    const { documentId } = ctx.params;
    const { tecnico_documentId } = ctx.request.body;

    if (!documentId) {
      return ctx.badRequest('El documentId del reporte es requerido.');
    }

    if (!tecnico_documentId) {
      return ctx.badRequest('El campo tecnico_documentId es requerido en el body.');
    }

    const tecnico = await strapi.db
      .query('plugin::users-permissions.user')
      .findOne({
        where: { documentId: tecnico_documentId },
        select: ['id', 'documentId', 'username', 'email'],
        populate: { role: { select: ['type', 'name'] } },
      });

    if (!tecnico) return ctx.notFound('Técnico no encontrado.');

    if (tecnico.role?.type !== ROLE_TECNICO) {
      return ctx.badRequest('El usuario seleccionado no tiene rol de técnico.');
    }

    const reporte = await strapi
      .documents(UID)
      .findOne({ documentId });

    if (!reporte) return ctx.notFound('Reporte de falla no encontrado.');

    const updated = await strapi
      .documents(UID)
      .update({
        documentId,
        data: {
          tecnico_asignado: tecnico.id,
          estado: 'En_Proceso',
          ciclo_pendiente_completado: false,
          validacion_usuario: false,
          fecha_validacion: null,
        },
        populate: {
          tecnico_asignado: { fields: ['id', 'documentId', 'username', 'email'] },
          reportante: { fields: ['id', 'documentId', 'username', 'email'] },
          edificio: true,
          departamento: true,
          tipo_solicitud: true,
        },
      });

    ctx.body = updated;
  },

  // ── advanceStatus ────────────────────────────────────────────────
  // Flujo:
  //
  // En_Proceso inicial + diagnóstico + material
  //      ↓
  // Pendiente
  //      ↓
  // En_Proceso final
  //      ↓
  // Resuelto
  //
  async advanceStatus(ctx) {
    const user = ctx.state.user;
    const { documentId } = ctx.params;

    if (!user) {
      return ctx.unauthorized('Debes iniciar sesión.');
    }

    if (!documentId) {
      return ctx.badRequest(
        'El documentId del reporte es requerido.'
      );
    }

    const roleType = user.role?.type;

    if (
      roleType !== ROLE_TECNICO &&
      roleType !== ROLE_ADMIN
    ) {
      return ctx.forbidden(
        'No tienes permisos para cambiar el estado.'
      );
    }

    const reporte = await strapi
      .documents(UID)
      .findOne({
        documentId,
        populate: {
          tecnico_asignado: {
            fields: [
              'id',
              'documentId',
              'username',
              'email',
            ],
          },
        },
      }) as any;

    if (!reporte) {
      return ctx.notFound(
        'Reporte de falla no encontrado.'
      );
    }

    // Permite comprobar la asignación tanto por id
    // numérico como por documentId.
    const tecnicoAsignadoId =
      reporte.tecnico_asignado?.id;

    const tecnicoAsignadoDocumentId =
      reporte.tecnico_asignado?.documentId;

    const esTecnicoAsignado =
      String(tecnicoAsignadoId) === String(user.id) ||
      tecnicoAsignadoDocumentId === user.documentId;

    if (
      roleType === ROLE_TECNICO &&
      !esTecnicoAsignado
    ) {
      return ctx.forbidden(
        'Este reporte no está asignado a tu usuario.'
      );
    }

    const cicloCompletado = Boolean(
      reporte.ciclo_pendiente_completado
    );

    // Solo se aceptan estos campos desde Angular.
    const requestData =
      ctx.request.body?.data &&
        typeof ctx.request.body.data === 'object'
        ? ctx.request.body.data
        : {};

    let datosActualizacion:
      Record<string, unknown>;

    switch (reporte.estado) {
      // Primera transición:
      // En_Proceso → Pendiente
      //
      // Guarda diagnóstico y material en la misma
      // operación que cambia el estado.
      case 'En_Proceso': {
        if (!cicloCompletado) {
          const diagnostico =
            typeof requestData.diagnostico_tecnico === 'string'
              ? requestData.diagnostico_tecnico.trim()
              : '';

          const material =
            typeof requestData.material_requerido === 'string'
              ? requestData.material_requerido.trim()
              : '';

          if (!diagnostico) {
            return ctx.badRequest(
              'Debes registrar el diagnóstico técnico.'
            );
          }

          if (!material) {
            return ctx.badRequest(
              'Debes registrar el material requerido.'
            );
          }

          datosActualizacion = {
            diagnostico_tecnico: diagnostico,
            material_requerido: material,
            estado: 'Pendiente',
            ciclo_pendiente_completado: false,
          };
        } else {
          // Tercera transición:
          // En_Proceso final → Resuelto
          datosActualizacion = {
            estado: 'Resuelto',
            ciclo_pendiente_completado: true,
          };
        }

        break;
      }

      // Segunda transición:
      // Pendiente → En_Proceso
      case 'Pendiente': {
        datosActualizacion = {
          estado: 'En_Proceso',
          ciclo_pendiente_completado: true,
        };

        break;
      }

      case 'Pendiente_Asignacion': {
        return ctx.badRequest(
          'El reporte todavía no tiene un técnico asignado.'
        );
      }

      case 'Resuelto': {
        return ctx.badRequest(
          'El reporte ya está resuelto.'
        );
      }

      default: {
        return ctx.badRequest(
          'El estado actual del reporte no es válido.'
        );
      }
    }

    const updated = await strapi
      .documents(UID)
      .update({
        documentId,
        data: datosActualizacion as any,
        populate: {
          tecnico_asignado: {
            fields: [
              'id',
              'documentId',
              'username',
              'email',
            ],
          },
          reportante: {
            fields: [
              'id',
              'documentId',
              'username',
              'email',
            ],
          },
          edificio: true,
          departamento: true,
          tipo_solicitud: true,
        },
      });

    const contentType = strapi.contentType(UID);
    const auth = ctx.state.auth;

    const sanitizedUpdated =
      await strapi.contentAPI.sanitize.output(
        updated,
        contentType,
        { auth }
      );

    ctx.body = {
      data: sanitizedUpdated,
    };
  },

}));