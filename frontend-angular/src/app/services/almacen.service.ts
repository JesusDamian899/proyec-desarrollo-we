import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';
import { environment } from '../../environments/environment';
import {
  IngresoMultiplePayload,
  Kardex,
  Lote,
  MovimientoResponse,
  SalidaStockPayload,
  TransferenciaStockPayload
} from '../models';

@Injectable({ providedIn: 'root' })
export class AlmacenService {
  private readonly base = environment.apiUrl;

  constructor(private http: HttpClient) {}

  private normalizeLote(l: Lote): Lote {
    return {
      id: l.id,
      codigoLote: l.codigoLote,
      cantidadDisponible: Number(l.cantidadDisponible ?? l.cantidad ?? 0),
      fechaIngreso: l.fechaIngreso,
      fechaVencimiento: l.fechaVencimiento ?? null,
      activo: l.activo ?? (l.estado ? l.estado !== 'AGOTADO' : true),
      estado: l.estado,
      articulo: l.articulo ?? {
        idArticulo: l.articuloId,
        codigoInterno: l.articuloCodigo || '',
        descripcion: l.articuloDescripcion || '',
        stockMinimo: 0,
        stockActual: 0
      },
      ubicacion: l.ubicacion ?? {
        id: l.ubicacionId,
        nombre: l.ubicacionNombre || '',
        codigo: l.ubicacionCodigo || '',
        tipo: 'ESTANTERIA'
      }
    };
  }

  listarLotesActivos(): Observable<Lote[]> {
    return this.http
      .get<Lote[]>(`${this.base}/almacen/lotes`)
      .pipe(map((list) => list.map((l) => this.normalizeLote(l))));
  }

  sugerirLotesFIFO(articuloId: number): Observable<Lote[]> {
    return this.http
      .get<Lote[]>(`${this.base}/almacen/lotes/fifo/${articuloId}`)
      .pipe(map((list) => list.map((l) => this.normalizeLote(l))));
  }

  listarLotesPorVencer(): Observable<Lote[]> {
    return this.http
      .get<Lote[]>(`${this.base}/almacen/reportes/vencimientos`)
      .pipe(map((list) => list.map((l) => this.normalizeLote(l))));
  }

  listarMovimientos(): Observable<MovimientoResponse[]> {
    return this.http.get<MovimientoResponse[]>(`${this.base}/almacen/movimientos`);
  }

  listarKardex(): Observable<Kardex[]> {
    return this.http.get<Kardex[]>(`${this.base}/kardex`);
  }

  registrarIngreso(payload: {
    articuloId: number;
    codigoLote: string;
    cantidad: number;
    fechaVencimiento?: string | null;
    ubicacionDestinoId: number;
    proveedorId?: number | null;
    documentoReferencia?: string | null;
    fechaRecepcion?: string | null;
  }): Observable<MovimientoResponse> {
    const body = {
      articuloId: payload.articuloId,
      codigoLote: payload.codigoLote,
      cantidad: payload.cantidad,
      fechaVencimiento: payload.fechaVencimiento || '2027-12-31',
      ubicacionId: payload.ubicacionDestinoId,
      proveedorId: payload.proveedorId,
      documentoReferencia: payload.documentoReferencia,
      fechaRecepcion: payload.fechaRecepcion || null
    };
    return this.http.post<MovimientoResponse>(`${this.base}/almacen/ingresos`, body);
  }

  registrarIngresoMultiple(payload: IngresoMultiplePayload): Observable<MovimientoResponse[]> {
    return this.http.post<MovimientoResponse[]>(`${this.base}/almacen/ingresos/multiple`, payload);
  }

  registrarSalidaFIFO(payload: SalidaStockPayload): Observable<MovimientoResponse[]> {
    return this.http.post<MovimientoResponse[]>(`${this.base}/almacen/salidas`, payload);
  }

  registrarTransferencia(payload: TransferenciaStockPayload): Observable<MovimientoResponse> {
    return this.http.post<MovimientoResponse>(`${this.base}/almacen/transferencias`, payload);
  }
}
