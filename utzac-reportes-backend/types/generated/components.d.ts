import type { Schema, Struct } from '@strapi/strapi';

export interface InspeccionDetalleServicio extends Struct.ComponentSchema {
  collectionName: 'components_inspeccion_detalle_servicios';
  info: {
    description: 'Rengl\u00F3n del formato de inspecci\u00F3n: actividad y revisi\u00F3n por d\u00EDa';
    displayName: 'Detalle Servicio';
    icon: 'check';
  };
  attributes: {
    actividad: Schema.Attribute.String & Schema.Attribute.Required;
    jueves: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    lunes: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    martes: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    miercoles: Schema.Attribute.Enumeration<['OK', 'Falla', 'No_aplica']>;
    numero: Schema.Attribute.Integer;
    observaciones: Schema.Attribute.Text;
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
