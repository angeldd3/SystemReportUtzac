/**
 * inspeccion-semanal controller
 *
 * Formato de inspección semanal de servicios del
 * Departamento de Soporte Técnico. El técnico que la
 * crea queda como "Realizado por".
 */

import { factories } from '@strapi/strapi';
import { OwnedError } from '../../../utils/owned-controller';
import { ownedMethods } from '../../../utils/owned-controller';

const UID = 'api::inspeccion-semanal.inspeccion-semanal' as const;

export default factories.createCoreController(UID, ({ strapi }) =>
  ownedMethods(strapi, {
    uid: UID,
    ownerField: 'realizado_por',
    // Una inspección por técnico y por semana.
    beforeCreate: async (data, user) => {
      const existente = await strapi.db.query(UID).findOne({
        where: {
          fecha_inspeccion: data.fecha_inspeccion,
          realizado_por: { id: data.realizado_por },
        },
        select: ['documentId'],
      });

      if (existente) {
        throw new OwnedError(
          'Ya existe una inspección de esta semana. Ábrela desde la lista para continuarla.',
          { documentId: existente.documentId }
        );
      }

      return {
        ...data,
        realizado_por_nombre: data.realizado_por_nombre || user.username,
      };
    },
  })
);
