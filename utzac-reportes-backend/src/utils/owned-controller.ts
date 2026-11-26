// ============================================
// OWNED-CONTROLLER.TS
//
// Métodos de controlador para registros que pertenecen
// a un técnico (bitácora de soporte e inspección semanal):
//
//   - Técnico: solo ve, edita y borra los suyos.
//     Al crear, el sistema lo asigna como dueño.
//   - Administrador: ve y administra todos.
//   - Otros roles: sin acceso.
// ============================================

// Error de validación que se responde como 400.
export class OwnedError extends Error {
  constructor(message: string, public details: Record<string, unknown> = {}) {
    super(message);
  }
}

const ROLE_ADMIN = 'administrador';
const ROLE_TECNICO = 'tecnico';

type Options = {
  uid: any;
  ownerField: string; // relación con el usuario dueño
  beforeCreate?: (data: any, user: any) => Promise<any> | any;
};

export function ownedMethods(strapi: any, { uid, ownerField, beforeCreate }: Options) {
  const roleOf = (ctx: any): string | undefined => ctx.state.user?.role?.type;

  const allowed = (ctx: any): boolean => {
    const role = roleOf(ctx);
    if (role !== ROLE_ADMIN && role !== ROLE_TECNICO) {
      ctx.forbidden('No tienes permisos para acceder a este recurso.');
      return false;
    }
    return true;
  };

  // Devuelve true si el usuario puede tocar el registro.
  const canTouch = async (ctx: any): Promise<boolean> => {
    if (!allowed(ctx)) return false;

    const documentId = ctx.params.documentId ?? ctx.params.id;
    const record: any = await strapi.documents(uid).findOne({
      documentId,
      populate: { [ownerField]: { fields: ['id', 'documentId'] } },
    });

    if (!record) {
      ctx.notFound('Registro no encontrado.');
      return false;
    }

    if (roleOf(ctx) === ROLE_TECNICO) {
      const owner = record[ownerField];
      const user = ctx.state.user;
      const isOwner =
        !!owner && (String(owner.id) === String(user.id) || owner.documentId === user.documentId);
      if (!isOwner) {
        ctx.forbidden('Este registro pertenece a otro técnico.');
        return false;
      }
    }
    return true;
  };

  return {
    async find(ctx: any) {
      if (!allowed(ctx)) return;

      const contentType = strapi.contentType(uid);
      const auth = ctx.state.auth;
      await strapi.contentAPI.validate.query(ctx.query, contentType, { auth });
      const query: any = await strapi.contentAPI.sanitize.query(ctx.query, contentType, { auth });

      if (roleOf(ctx) === ROLE_TECNICO) {
        query.filters = {
          $and: [query.filters || {}, { [ownerField]: { id: { $eq: ctx.state.user.id } } }],
        };
      }

      const { results, pagination } = await strapi.service(uid).find(query);
      const data = await strapi.contentAPI.sanitize.output(results, contentType, { auth });
      return { data, meta: { pagination } };
    },

    async findOne(ctx: any) {
      if (!(await canTouch(ctx))) return;
      const self: any = this;
      const documentId = ctx.params.documentId ?? ctx.params.id;
      const query = await self.sanitizeQuery(ctx);
      const entity = await strapi.service(uid).findOne(documentId, query);
      return self.transformResponse(await self.sanitizeOutput(entity, ctx));
    },

    async create(ctx: any) {
      if (!allowed(ctx)) return;
      const self: any = this;

      const body = ctx.request.body?.data;
      if (!body || typeof body !== 'object') {
        return ctx.badRequest('Los datos son requeridos.');
      }

      const user = ctx.state.user;
      const requestedOwner = body[ownerField];
      delete body[ownerField];

      await self.validateInput(body, ctx);
      let data: any = await self.sanitizeInput(body, ctx);

      // El técnico siempre queda como dueño. El Administrador
      // puede registrar a nombre de otro técnico.
      data[ownerField] =
        roleOf(ctx) === ROLE_ADMIN && requestedOwner ? requestedOwner : user.id;

      if (beforeCreate) {
        try {
          data = await beforeCreate(data, user);
        } catch (error) {
          if (error instanceof OwnedError) {
            return ctx.badRequest(error.message, error.details);
          }
          throw error;
        }
      }

      const query = await self.sanitizeQuery(ctx);
      const entity = await strapi.service(uid).create({ ...query, data });
      ctx.status = 201;
      return self.transformResponse(await self.sanitizeOutput(entity, ctx));
    },

    async update(ctx: any) {
      if (!(await canTouch(ctx))) return;
      const self: any = this;

      const body = ctx.request.body?.data;
      if (!body || typeof body !== 'object') {
        return ctx.badRequest('Los datos son requeridos.');
      }

      const requestedOwner = body[ownerField];
      delete body[ownerField];

      await self.validateInput(body, ctx);
      const data: any = await self.sanitizeInput(body, ctx);

      if (roleOf(ctx) === ROLE_ADMIN && requestedOwner) {
        data[ownerField] = requestedOwner;
      }

      const documentId = ctx.params.documentId ?? ctx.params.id;
      const query = await self.sanitizeQuery(ctx);
      const entity = await strapi.service(uid).update(documentId, { ...query, data });
      return self.transformResponse(await self.sanitizeOutput(entity, ctx));
    },

    async delete(ctx: any) {
      if (!(await canTouch(ctx))) return;
      const self: any = this;
      const documentId = ctx.params.documentId ?? ctx.params.id;
      const query = await self.sanitizeQuery(ctx);
      const entity = await strapi.service(uid).delete(documentId, query);
      return self.transformResponse(await self.sanitizeOutput(entity, ctx));
    },
  };
}
