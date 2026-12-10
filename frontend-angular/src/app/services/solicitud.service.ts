import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { SolicitudMaterial, SolicitudMaterialPayload } from '../models';

@Injectable({ providedIn: 'root' })
export class SolicitudService {
  private readonly base = `${environment.apiUrl}/solicitudes`;

  constructor(private http: HttpClient) {}

  listar(): Observable<SolicitudMaterial[]> {
    return this.http.get<SolicitudMaterial[]>(this.base);
  }

  crear(payload: SolicitudMaterialPayload): Observable<SolicitudMaterial> {
    return this.http.post<SolicitudMaterial>(this.base, payload);
  }

  atender(idSolicitud: number): Observable<SolicitudMaterial> {
    return this.http.post<SolicitudMaterial>(`${this.base}/${idSolicitud}/atender`, {});
  }

  rechazar(idSolicitud: number, motivoRechazo: string): Observable<SolicitudMaterial> {
    return this.http.post<SolicitudMaterial>(`${this.base}/${idSolicitud}/rechazar`, { motivoRechazo });
  }
}
