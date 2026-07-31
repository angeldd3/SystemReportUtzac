import type { Schema, Struct } from '@strapi/strapi';

export interface InspeccionDetalleServicio extends Struct.ComponentSchema {
  collectionName: 'components_inspeccion_detalle_servicios';
  info: {
    displayName: 'Detalle Servicio';
    icon: 'check';
  };
  attributes: {
    jueves: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    lunes: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    martes: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    miercoles: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    observaciones: Schema.Attribute.Text;
    servicio: Schema.Attribute.Relation<
      'oneToOne',
      'api::catalogo-servicio-inspeccion.catalogo-servicio-inspeccion'
    >;
    viernes: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
  };
}

declare module '@strapi/strapi' {
  export module Public {
    export interface ComponentSchemas {
      'inspeccion.detalle-servicio': InspeccionDetalleServicio;
    }
  }
}
