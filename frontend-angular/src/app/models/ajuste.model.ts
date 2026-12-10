export interface AjusteInventarioDetalle {
  idDetalleAjuste?: number;
  articuloId: number;
  articuloCodigo: string;
  articuloDescripcion: string;
  unidadAbreviatura: string;
  stockTeorico: number;
  stockFisico: number;
  diferencia: number;
}

export interface AjusteInventario {
  idAjuste: number;
  codigoDocumento: string;
  fechaAjuste: string;
  motivo: string;
  observaciones?: string | null;
  estado: string;
  responsableUsername: string;
  responsableNombre: string;
  detalles: AjusteInventarioDetalle[];
}

export interface AjusteInventarioPayload {
  motivo: string;
  observaciones?: string | null;
  items: Array<{ articuloId: number; stockFisico: number }>;
}
