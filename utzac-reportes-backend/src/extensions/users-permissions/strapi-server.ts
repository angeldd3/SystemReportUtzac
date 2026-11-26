export default (plugin) => {
  const routes = plugin.routes['content-api'].routes;

  // ── Campo "telefono" en el usuario ──────────────────────────────
  //
  // Número de WhatsApp para recibir alertas.
  // Strapi agrega la columna automáticamente a la
  // tabla up_users al iniciar.
  //
  plugin.contentTypes.user.schema.attributes.telefono = {
    type: 'string',
    maxLength: 20,
    configurable: true,
  };

  plugin.controllers.user.findTechnicians = async (ctx) => {
    const technicians = await strapi.db
      .query('plugin::users-permissions.user')
      .findMany({
        where: {
          role: { type: 'tecnico' },
        },
        select: ['id', 'documentId', 'username', 'email', 'telefono'],
        populate: { role: { select: ['id', 'documentId', 'name', 'type'] } },
      });

    ctx.body = technicians;
  };

  routes.unshift({
    method: 'GET',
    path: '/users/technicians',
    handler: 'user.findTechnicians',
    config: {
      prefix: '',
    },
  });

  // ── updateMeProfile ─────────────────────────────────────────────
  //
  // Permite que cualquier usuario autenticado edite
  // únicamente su propio username y email.
  //
  // El id se obtiene de ctx.state.user y nunca del
  // cuerpo enviado desde Angular.
  //
  plugin.controllers.user.updateMeProfile =
    async (ctx) => {
      const authenticatedUser = ctx.state.user;

      if (!authenticatedUser) {
        return ctx.unauthorized(
          'Debes iniciar sesión.'
        );
      }

      const body = ctx.request.body ?? {};

      const username =
        typeof body.username === 'string'
          ? body.username.trim()
          : '';

      const email =
        typeof body.email === 'string'
          ? body.email.trim().toLowerCase()
          : '';

      if (!username) {
        return ctx.badRequest(
          'El nombre de usuario es obligatorio.'
        );
      }

      // Teléfono de WhatsApp (opcional). Solo se
      // actualiza si viene en el cuerpo.
      const telefonoEnviado =
        Object.prototype.hasOwnProperty.call(body, 'telefono');

      const telefono =
        typeof body.telefono === 'string'
          ? body.telefono.trim()
          : '';

      if (
        telefono &&
        !/^\+?[\d\s()-]{10,20}$/.test(telefono)
      ) {
        return ctx.badRequest(
          'El teléfono debe tener al menos 10 dígitos.'
        );
      }

      if (username.length < 3) {
        return ctx.badRequest(
          'El nombre de usuario debe contener al menos 3 caracteres.'
        );
      }

      if (!email) {
        return ctx.badRequest(
          'El correo electrónico es obligatorio.'
        );
      }

      const emailPattern =
        /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

      if (!emailPattern.test(email)) {
        return ctx.badRequest(
          'El correo electrónico no es válido.'
        );
      }

      const userQuery = strapi.db.query(
        'plugin::users-permissions.user'
      );

      // Verifica que el username no pertenezca
      // a otro usuario.
      const usernameOwner =
        await userQuery.findOne({
          where: {
            username,
          },
          select: ['id'],
        });

      if (
        usernameOwner &&
        usernameOwner.id !== authenticatedUser.id
      ) {
        return ctx.badRequest(
          'El nombre de usuario ya está registrado.'
        );
      }

      // Verifica que el correo no pertenezca
      // a otro usuario.
      const emailOwner =
        await userQuery.findOne({
          where: {
            email,
          },
          select: ['id'],
        });

      if (
        emailOwner &&
        emailOwner.id !== authenticatedUser.id
      ) {
        return ctx.badRequest(
          'El correo electrónico ya está registrado.'
        );
      }

      await userQuery.update({
        where: {
          id: authenticatedUser.id,
        },
        data: {
          username,
          email,
          ...(telefonoEnviado
            ? { telefono: telefono || null }
            : {}),
        },
      });

      // Devuelve únicamente campos seguros.
      const updatedUser =
        await userQuery.findOne({
          where: {
            id: authenticatedUser.id,
          },
          select: [
            'id',
            'documentId',
            'username',
            'email',
            'telefono',
            'provider',
            'confirmed',
            'blocked',
            'createdAt',
            'updatedAt',
          ],
          populate: {
            role: {
              select: [
                'id',
                'documentId',
                'name',
                'description',
                'type',
              ],
            },
          },
        });

      ctx.body = updatedUser;
    };


  // ── Ruta PUT /api/users/me/profile ──────────────────────────────

  const updateMeProfileRouteExists =
    plugin.routes['content-api'].routes.some(
      (route) =>
        route.method === 'PUT' &&
        route.path === '/users/me/profile'
    );

  if (!updateMeProfileRouteExists) {
    plugin.routes['content-api'].routes.unshift({
      method: 'PUT',
      path: '/users/me/profile',
      handler: 'user.updateMeProfile',
      config: {
        prefix: '',
        policies: [],
      },
    });
  }

  return plugin;
};

