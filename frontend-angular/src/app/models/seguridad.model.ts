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

export interface LoginRequest {
  username: string;
  password: string;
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

export interface UsuarioCreatePayload {
  username: string;
  password: string;
  nombreCompleto: string;
  email: string;
  rolesIds: number[];
}

export interface UsuarioUpdatePayload {
  nombreCompleto: string;
  email?: string;
  password?: string | null;
  activo?: boolean;
  rolesIds: number[];
}

export interface RolPayload {
  nombre: string;
  descripcion?: string;
  permisosIds: number[];
}
