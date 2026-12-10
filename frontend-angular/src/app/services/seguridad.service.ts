import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Permiso, Rol, RolPayload, Usuario, UsuarioCreatePayload, UsuarioUpdatePayload } from '../models';

@Injectable({ providedIn: 'root' })
export class SeguridadService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private normalizeUsuario(u: Usuario): Usuario {
    const id = u.idUsuario ?? u.id;
    return { ...u, id, idUsuario: id };
  }

  private normalizeRol(r: Rol): Rol {
    const id = r.idRol ?? r.id;
    return { ...r, id, idRol: id };
  }

  private normalizePermiso(p: Permiso): Permiso {
    const id = p.idPermiso ?? p.id;
    return { ...p, id, idPermiso: id };
  }

  // Usuarios
  listarUsuarios(): Observable<Usuario[]> {
    return this.http
      .get<Usuario[]>(`${this.base}/usuarios`)
      .pipe(map((list) => list.map((u) => this.normalizeUsuario(u))));
  }

  crearUsuario(payload: UsuarioCreatePayload): Observable<Usuario> {
    return this.http
      .post<Usuario>(`${this.base}/usuarios`, payload)
      .pipe(map((u) => this.normalizeUsuario(u)));
  }

  actualizarUsuario(id: number, payload: UsuarioUpdatePayload): Observable<Usuario> {
    return this.http
      .put<Usuario>(`${this.base}/usuarios/${id}`, payload)
      .pipe(map((u) => this.normalizeUsuario(u)));
  }

  cambiarEstadoUsuario(id: number, activo: boolean): Observable<Usuario> {
    return this.http
      .patch<Usuario>(`${this.base}/usuarios/${id}/estado?activo=${activo}`, {})
      .pipe(map((u) => this.normalizeUsuario(u)));
  }

  // Roles
  listarRoles(): Observable<Rol[]> {
    return this.http
      .get<Rol[]>(`${this.base}/roles`)
      .pipe(map((list) => list.map((r) => this.normalizeRol(r))));
  }

  crearRol(payload: RolPayload): Observable<Rol> {
    return this.http
      .post<Rol>(`${this.base}/roles`, payload)
      .pipe(map((r) => this.normalizeRol(r)));
  }

  actualizarRol(id: number, payload: RolPayload): Observable<Rol> {
    return this.http
      .put<Rol>(`${this.base}/roles/${id}`, payload)
      .pipe(map((r) => this.normalizeRol(r)));
  }

  eliminarRol(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/roles/${id}`);
  }

  // Permisos
  listarPermisos(): Observable<Permiso[]> {
    return this.http
      .get<Permiso[]>(`${this.base}/permisos`)
      .pipe(map((list) => list.map((p) => this.normalizePermiso(p))));
  }
}
