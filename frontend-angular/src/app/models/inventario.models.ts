export interface Permiso {
  id?: number;
  idPermiso?: number;
  codigo: string;
  nombre: string;
  modulo: string;
  ruta: string | null;
  tipo: string;
  mostrarEnMenu: boolean;
  orden: number;
}

export interface Rol {
  id?: number;
  idRol?: number;
  nombre: string;
  descripcion: string;
  activo?: boolean;
  permisos?: Array<Permiso | string>;
}

export interface Usuario {
  id?: number;
  idUsuario?: number;
  username: string;
  nombreCompleto: string;
  email: string;
  activo: boolean;
  fechaCreacion?: string;
  roles?: Array<Rol | string>;
}

export interface LoginResponse {
  token: string;
  tipo: string;
  idUsuario?: number;
  username: string;
  nombreCompleto: string;
  roles: string[];
  permisos: Array<Permiso | string>;
  expiraEnMs?: number;
}

export interface Categoria {
  idCategoria?: number;
  nombre: string;
}

export interface UnidadMedida {
  idUnidad?: number;
  idUnidadMedida?: number;
  nombre: string;
  abreviatura: string;
}

export interface Ubicacion {
  id?: number;
  nombre: string;
  codigo: string;
  tipo: string;
  activo?: boolean;
}

export interface Proveedor {
  idProveedor?: number;
  razonSocial: string;
  ruc: string;
  contacto: string;
}

export interface Articulo {
  idArticulo?: number;
  codigoInterno: string;
  descripcion: string;
  categoria?: Categoria | null;
  unidadMedida?: UnidadMedida | null;
  ubicacion?: Ubicacion | null;
  stockMinimo: number;
  stockActual: number;
}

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

export interface ResumenDashboard {
  totalArticulos: number;
  stockTotalUnidades: number;
  articulosBajoMinimo: number;
  movimientosHoy: number;
  ingresosHoy: number;
  salidasHoy: number;
  transferenciasHoy: number;
  ajustesHoy: number;
  solicitudesPendientes: number;
  lotesPorVencer: number;
}
