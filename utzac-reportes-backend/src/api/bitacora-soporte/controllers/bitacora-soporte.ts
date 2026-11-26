/**
 * bitacora-soporte controller
 *
 * Formato "SOPORTE TÉCNICO". El técnico (laboratorista)
 * registra cada servicio atendido; el número consecutivo
 * lo asigna el servidor.
 */

import { factories } from '@strapi/strapi';
import { ownedMethods } from '../../../utils/owned-controller';

const UID = 'api::bitacora-soporte.bitacora-soporte' as const;

export default factories.createCoreController(UID, ({ strapi }) =>
  ownedMethods(strapi, {
    uid: UID,
    ownerField: 'laboratorista',
    beforeCreate: async (data) => {
      const last = await strapi.db.query(UID).findOne({
        select: ['consecutivo'],
        orderBy: { consecutivo: 'desc' },
      });
      return { ...data, consecutivo: (last?.consecutivo ?? 0) + 1 };
    },
  })
);
