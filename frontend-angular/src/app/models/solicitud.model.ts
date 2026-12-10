export interface SolicitudMaterialDetalle {
  idDetalleSolicitud?: number;
  articuloId: number;
  articuloCodigo: string;
  articuloDescripcion: string;
  unidadAbreviatura: string;
  stockActual: number;
  cantidadSolicitada: number;
}

export interface SolicitudMaterial {
  idSolicitud: number;
  ordenProduccion: string;
  fechaSolicitud: string;
  estado: 'PENDIENTE' | 'ATENDIDA' | 'RECHAZADA' | string;
  observacion?: string | null;
  motivoRechazo?: string | null;
  fechaRespuesta?: string | null;
  solicitanteId?: number;
  solicitanteUsername: string;
  solicitanteNombre: string;
  atiendeUsername?: string | null;
  atiendeNombre?: string | null;
  detalles: SolicitudMaterialDetalle[];
}

export interface SolicitudMaterialPayload {
  ordenProduccion: string;
  observacion?: string | null;
  items: Array<{ articuloId: number; cantidadSolicitada: number }>;
}
