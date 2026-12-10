import { Articulo, Ubicacion } from './catalogo.model';
import { Usuario } from './seguridad.model';

export interface Lote {
  id: number;
  codigoLote: string;
  articulo?: Articulo | null;
  articuloId?: number;
  articuloCodigo?: string;
  articuloDescripcion?: string;
  ubicacion?: Ubicacion | null;
  ubicacionId?: number;
  ubicacionNombre?: string;
  ubicacionCodigo?: string;
  cantidadDisponible: number;
  cantidad?: number;
  fechaIngreso: string;
  fechaVencimiento?: string | null;
  estado?: string;
  activo: boolean;
}

export interface MovimientoResponse {
  id: number;
  tipoMovimiento: string;
  cantidad: number;
  fechaMovimiento: string;
  loteId: number;
  codigoLote: string;
  articuloId: number;
  articuloCodigo: string;
  articuloDescripcion: string;
  ubicacionOrigenId?: number | null;
  ubicacionOrigenNombre?: string | null;
  ubicacionDestinoId?: number | null;
  ubicacionDestinoNombre?: string | null;
  observacion?: string | null;
}

export interface Kardex {
  idKardex: number;
  fechaMovimiento: string;
  tipoMovimiento: string;
  referenciaDocumento: string;
  articulo?: Articulo | null;
  cantidad: number;
  saldoResultante: number;
  usuario?: Usuario | null;
}

export interface IngresoStockPayload {
  articuloId: number;
  codigoLote: string;
  cantidad: number;
  fechaVencimiento: string;
  ubicacionId: number;
  proveedorId?: number | null;
  documentoReferencia?: string | null;
  fechaRecepcion?: string | null;
}

export interface IngresoMultipleItemPayload {
  articuloId: number;
  codigoLote: string;
  cantidad: number;
  fechaVencimiento: string;
  ubicacionId: number;
}

export interface IngresoMultiplePayload {
  proveedorId: number;
  documentoReferencia: string;
  fechaRecepcion?: string | null;
  items: IngresoMultipleItemPayload[];
}

export interface SalidaStockPayload {
  articuloId: number;
  cantidadRequerida: number;
  ordenProduccion?: string | null;
}

export interface TransferenciaStockPayload {
  loteId: number;
  ubicacionOrigenId: number;
  ubicacionDestinoId: number;
  cantidad: number;
  motivo?: string | null;
}
