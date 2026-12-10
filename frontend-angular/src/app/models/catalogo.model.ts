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
