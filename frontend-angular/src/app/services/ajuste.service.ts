import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { AjusteInventario, AjusteInventarioPayload } from '../models';

@Injectable({ providedIn: 'root' })
export class AjusteService {
  private readonly base = `${environment.apiUrl}/ajustes`;

  constructor(private http: HttpClient) {}

  listar(): Observable<AjusteInventario[]> {
    return this.http.get<AjusteInventario[]>(this.base);
  }

  registrar(payload: AjusteInventarioPayload): Observable<AjusteInventario> {
    return this.http.post<AjusteInventario>(this.base, payload);
  }

  descargarPdf(idAjuste: number): Observable<Blob> {
    return this.http.get(`${this.base}/${idAjuste}/pdf`, { responseType: 'blob' });
  }
}
