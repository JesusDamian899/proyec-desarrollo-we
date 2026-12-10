import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { Articulo } from '../models';

@Injectable({ providedIn: 'root' })
export class ArticuloService {
  private readonly base = `${environment.apiUrl}/articulos`;

  constructor(private http: HttpClient) {}

  listar(): Observable<Articulo[]> {
    return this.http.get<Articulo[]>(this.base);
  }

  listarBajoStock(): Observable<Articulo[]> {
    return this.http.get<Articulo[]>(`${this.base}/bajo-stock`);
  }

  crear(payload: Partial<Articulo>): Observable<Articulo> {
    return this.http.post<Articulo>(this.base, payload);
  }

  actualizar(id: number, payload: Partial<Articulo>): Observable<Articulo> {
    return this.http.put<Articulo>(`${this.base}/${id}`, payload);
  }

  eliminar(id: number): Observable<void> {
    return this.http.delete<void>(`${this.base}/${id}`);
  }
}
