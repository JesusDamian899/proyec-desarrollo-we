import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable } from 'rxjs';
import { environment } from '../../environments/environment';
import { FiltroMovimientosReporte, FiltroStockReporte, Kardex, ResumenDashboard } from '../models';
import { buildQueryString } from './http-query.util';

@Injectable({ providedIn: 'root' })
export class ReporteService {
  private readonly base = `${environment.apiUrl}/reportes`;

  constructor(private http: HttpClient) {}

  obtenerResumenDashboard(): Observable<ResumenDashboard> {
    return this.http.get<ResumenDashboard>(`${this.base}/resumen`);
  }

  listarMovimientos(params: FiltroMovimientosReporte): Observable<Kardex[]> {
    return this.http.get<Kardex[]>(`${this.base}/movimientos${buildQueryString({ ...params })}`);
  }

  descargarStockPdf(params: FiltroStockReporte = {}): Observable<Blob> {
    return this.http.get(`${this.base}/stock/pdf${buildQueryString({ ...params })}`, { responseType: 'blob' });
  }

  descargarStockExcel(params: FiltroStockReporte = {}): Observable<Blob> {
    return this.http.get(`${this.base}/stock/excel${buildQueryString({ ...params })}`, { responseType: 'blob' });
  }

  descargarMovimientosPdf(params: FiltroMovimientosReporte): Observable<Blob> {
    return this.http.get(`${this.base}/movimientos/pdf${buildQueryString({ ...params })}`, { responseType: 'blob' });
  }

  descargarMovimientosExcel(params: FiltroMovimientosReporte): Observable<Blob> {
    return this.http.get(`${this.base}/movimientos/excel${buildQueryString({ ...params })}`, { responseType: 'blob' });
  }
}
