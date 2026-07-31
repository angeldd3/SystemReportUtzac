export default (plugin) => {
  const routes = plugin.routes['content-api'].routes;

  plugin.controllers.user.findTechnicians = async (ctx) => {
    const technicians = await strapi.db
      .query('plugin::users-permissions.user')
      .findMany({
        where: {
          role: { type: 'tecnico' },
        },
        select: ['id', 'documentId', 'username', 'email'],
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

