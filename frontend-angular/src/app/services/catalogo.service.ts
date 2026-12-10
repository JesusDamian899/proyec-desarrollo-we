import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import { Categoria, Proveedor, Ubicacion, UnidadMedida } from '../models';

@Injectable({ providedIn: 'root' })
export class CatalogoService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private normalizeUnidad(u: UnidadMedida): UnidadMedida {
    const id = u.idUnidadMedida ?? u.idUnidad;
    return { ...u, idUnidad: id, idUnidadMedida: id };
  }

  // Categorías
  listarCategorias(): Observable<Categoria[]> {
    return this.http.get<Categoria[]>(`${this.base}/categorias`);
  }

  crearCategoria(categoria: Partial<Categoria>): Observable<Categoria> {
    return this.http.post<Categoria>(`${this.base}/categorias`, categoria);
  }

  actualizarCategoria(id: number, categoria: Partial<Categoria>): Observable<Categoria> {
    return this.http.put<Categoria>(`${this.base}/categorias/${id}`, categoria);
  }

  eliminarCategoria(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/categorias/${id}`);
  }

  // Unidades de Medida
  listarUnidades(): Observable<UnidadMedida[]> {
    return this.http
      .get<UnidadMedida[]>(`${this.base}/unidades-medida`)
      .pipe(map((list) => list.map((u) => this.normalizeUnidad(u))));
  }

  crearUnidad(unidad: Partial<UnidadMedida>): Observable<UnidadMedida> {
    return this.http
      .post<UnidadMedida>(`${this.base}/unidades-medida`, unidad)
      .pipe(map((u) => this.normalizeUnidad(u)));
  }

  actualizarUnidad(id: number, unidad: Partial<UnidadMedida>): Observable<UnidadMedida> {
    return this.http
      .put<UnidadMedida>(`${this.base}/unidades-medida/${id}`, unidad)
      .pipe(map((u) => this.normalizeUnidad(u)));
  }

  eliminarUnidad(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/unidades-medida/${id}`);
  }

  // Ubicaciones Físicas
  listarUbicaciones(): Observable<Ubicacion[]> {
    return this.http.get<Ubicacion[]>(`${this.base}/ubicaciones`);
  }

  crearUbicacion(ubicacion: Partial<Ubicacion>): Observable<Ubicacion> {
    return this.http.post<Ubicacion>(`${this.base}/ubicaciones`, ubicacion);
  }

  actualizarUbicacion(id: number, ubicacion: Partial<Ubicacion>): Observable<Ubicacion> {
    return this.http.put<Ubicacion>(`${this.base}/ubicaciones/${id}`, ubicacion);
  }

  eliminarUbicacion(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/ubicaciones/${id}`);
  }

  // Proveedores
  listarProveedores(): Observable<Proveedor[]> {
    return this.http.get<Proveedor[]>(`${this.base}/proveedores`);
  }

  crearProveedor(proveedor: Partial<Proveedor>): Observable<Proveedor> {
    return this.http.post<Proveedor>(`${this.base}/proveedores`, proveedor);
  }

  actualizarProveedor(id: number, proveedor: Partial<Proveedor>): Observable<Proveedor> {
    return this.http.put<Proveedor>(`${this.base}/proveedores/${id}`, proveedor);
  }

  eliminarProveedor(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/proveedores/${id}`);
  }
}
