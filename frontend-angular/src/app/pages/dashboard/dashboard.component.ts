import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  template: `
    <div class="page-stack">
      <!-- RF-13: Indicadores principales (Stock Total, Movimientos del Día, Alertas Stock Mínimo, Operaciones) -->
      <section class="kpi-grid">
        <div class="card kpi-card">
          <span class="kpi-label">Stock Total en Almacén</span>
          <span class="kpi-value mono">{{ store.resumen()?.stockTotalUnidades ?? store.stockTotalUnidades() | number:'1.0-2' }}</span>
          <span class="kpi-foot">
            Unidades totales en {{ store.articulos().length }} artículos ({{ store.categorias().length }} categorías)
          </span>
        </div>

        <div class="card kpi-card">
          <span class="kpi-label">Movimientos del Día</span>
          <span class="kpi-value mono">{{ store.movimientosHoy() }}</span>
          <span class="kpi-foot">
            Ingresos: {{ store.resumen()?.ingresosHoy ?? 0 }} · Salidas: {{ store.resumen()?.salidasHoy ?? 0 }} · Transf.: {{ store.resumen()?.transferenciasHoy ?? 0 }}
          </span>
        </div>

        <div class="card kpi-card">
          <span class="kpi-label">Alertas Stock Mínimo</span>
          <span class="kpi-value mono" [class.text-danger]="store.totalBajoStock() > 0">{{ store.totalBajoStock() }}</span>
          <span class="kpi-foot">Artículos con saldo &le; stock mínimo</span>
        </div>

        <div class="card kpi-card">
          <span class="kpi-label">Solicitudes / Vencimientos</span>
          <span class="kpi-value mono">
            {{ store.resumen()?.solicitudesPendientes ?? store.solicitudesPendientes() }}
            /
            {{ store.resumen()?.lotesPorVencer ?? store.lotesPorVencer().length }}
          </span>
          <span class="kpi-foot">Pendientes de producción / Lotes &le; 30 días</span>
        </div>
      </section>

      <!-- RF-13: Panel dedicado de Alertas de Stock Crítico -->
      @if (store.articulosBajoStock().length > 0) {
        <div class="card" style="border-color: #fecaca; background: #fffbfb;">
          <div class="section-head">
            <h2 class="text-danger">
              Alerta de Reposición: {{ store.articulosBajoStock().length }} artículo(s) en o por debajo de su stock mínimo
            </h2>
            <div class="section-actions">
              @if (auth.hasPermiso('INGRESO_CREAR')) {
                <a routerLink="/almacen" class="btn btn-sm btn-primary">Registrar Ingreso</a>
              }
              @if (puedeVerReportes) {
                <button type="button" class="btn btn-sm btn-danger" (click)="exportarStockPDF(true)">
                  PDF Críticos
                </button>
              }
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table compact">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Artículo</th>
                  <th>Categoría</th>
                  <th>Stock Actual</th>
                  <th>Stock Mínimo</th>
                  <th>Déficit / Margen</th>
                </tr>
              </thead>
              <tbody>
                @for (art of store.articulosBajoStock(); track art.idArticulo) {
                  <tr>
                    <td class="mono"><strong>{{ art.codigoInterno }}</strong></td>
                    <td class="cell-wrap">{{ art.descripcion }}</td>
                    <td class="cell-wrap">{{ art.categoria?.nombre }}</td>
                    <td class="mono text-danger"><strong>{{ art.stockActual }}</strong> {{ art.unidadMedida?.abreviatura }}</td>
                    <td class="mono">{{ art.stockMinimo }} {{ art.unidadMedida?.abreviatura }}</td>
                    <td class="mono">
                      @if (art.stockActual < art.stockMinimo) {
                        <span class="badge badge-danger">Faltan {{ (art.stockMinimo - art.stockActual) | number:'1.0-2' }}</span>
                      } @else {
                        <span class="badge badge-warning">En el límite mínimo</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <div class="two-col-layout">
        <div class="card">
          <div class="section-head">
            <h2>Estado Actual del Inventario</h2>
            <div class="section-actions">
              @if (puedeVerReportes) {
                <button type="button" class="btn btn-sm btn-secondary" (click)="exportarStockExcel(false)">
                  Exportar Excel (.xlsx)
                </button>
                <button type="button" class="btn btn-sm btn-danger" (click)="exportarStockPDF(false)">
                  Exportar PDF
                </button>
                <a routerLink="/reportes" class="btn btn-sm btn-secondary">
                  Centro de Reportes
                </a>
              }
              @if (auth.hasPermiso('ARTICULO_VER')) {
                <a routerLink="/articulos" class="btn btn-sm btn-primary">
                  Catálogo
                </a>
              }
            </div>
          </div>
          <div class="table-wrap">
            <table class="data-table compact">
              <thead>
                <tr>
                  <th>Artículo</th>
                  <th>Categoría</th>
                  <th>Ubic.</th>
                  <th>Stock / Mín.</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                @for (art of store.articulos(); track art.idArticulo) {
                  <tr>
                    <td class="cell-wrap">
                      <strong class="mono">{{ art.codigoInterno }}</strong>
                      <div class="text-muted">{{ art.descripcion }}</div>
                    </td>
                    <td class="cell-wrap">{{ art.categoria?.nombre }}</td>
                    <td class="mono">{{ art.ubicacion?.codigo || '-' }}</td>
                    <td class="mono">
                      <strong>{{ art.stockActual }}</strong> {{ art.unidadMedida?.abreviatura }}
                      <div class="text-muted">Mín: {{ art.stockMinimo }}</div>
                    </td>
                    <td>
                      @if (art.stockActual <= art.stockMinimo) {
                        <span class="badge badge-danger">BAJO STOCK</span>
                      } @else {
                        <span class="badge badge-success">ÓPTIMO</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>

        <div class="card">
          <div class="section-head">
            <h2>Resumen Operativo</h2>
            @if (auth.hasPermiso('MAESTRO_GESTIONAR')) {
              <a routerLink="/catalogos" class="btn btn-sm btn-secondary">
                Catálogos
              </a>
            }
          </div>
          <ul class="summary-list">
            <li>
              <span>Categorías de Materiales</span>
              <span class="badge badge-info">{{ store.categorias().length }}</span>
            </li>
            <li>
              <span>Unidades de Medida</span>
              <span class="badge badge-info">{{ store.unidades().length }}</span>
            </li>
            <li>
              <span>Ubicaciones Físicas</span>
              <span class="badge badge-info">{{ store.ubicaciones().length }}</span>
            </li>
            <li>
              <span>Proveedores Registrados</span>
              <span class="badge badge-info">{{ store.proveedores().length }}</span>
            </li>
            @if (auth.hasAnyPermiso('INGRESO_VER', 'SALIDA_VER', 'TRANSFER_VER', 'KARDEX_VER', 'REPORTE_VENCIMIENTOS')) {
              <li>
                <span>Lotes Registrados</span>
                <span class="badge badge-info">{{ store.lotes().length }}</span>
              </li>
              <li>
                <span>Lotes por Vencer (&le; 30 días)</span>
                <span class="badge" [class.badge-warning]="store.lotesPorVencer().length > 0" [class.badge-info]="store.lotesPorVencer().length === 0">
                  {{ store.lotesPorVencer().length }}
                </span>
              </li>
            }
            @if (auth.hasAnyPermiso('SOLICITUD_CREAR', 'SOLICITUD_VER_PROPIAS', 'SALIDA_VER', 'SALIDA_ATENDER', 'SALIDA_APROBAR')) {
              <li>
                <span>Solicitudes Pendientes</span>
                <span class="badge" [class.badge-warning]="store.solicitudesPendientes() > 0" [class.badge-info]="store.solicitudesPendientes() === 0">
                  {{ store.solicitudesPendientes() }}
                </span>
              </li>
            }
            @if (auth.hasPermiso('KARDEX_VER')) {
              <li>
                <span>Movimientos en Kardex</span>
                <span class="badge badge-info">{{ store.kardex().length }}</span>
              </li>
            }
          </ul>
        </div>
      </div>
    </div>
  `
})
export class DashboardComponent {
  constructor(
    public auth: AuthService,
    public store: StoreService,
    private api: ApiService
  ) {}

  get puedeVerReportes(): boolean {
    return this.auth.hasAnyPermiso(
      'KARDEX_VER',
      'REPORTE_STOCK_MINIMO',
      'REPORTE_VALORIZADO',
      'REPORTE_VENCIMIENTOS'
    );
  }

  exportarStockExcel(soloBajoStock: boolean): void {
    this.store.limpiarMensajes();
    this.api.descargarStockExcel({ soloBajoStock }).subscribe({
      next: (blob) => {
        const sufijo = soloBajoStock ? 'bajo_stock' : 'stock_actual';
        this.store.descargarBlob(blob, `reporte_${sufijo}_${new Date().toISOString().slice(0, 10)}.xlsx`);
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al exportar Excel'))
    });
  }

  exportarStockPDF(soloBajoStock: boolean): void {
    this.store.limpiarMensajes();
    this.api.descargarStockPdf({ soloBajoStock }).subscribe({
      next: (blob) => {
        const sufijo = soloBajoStock ? 'bajo_stock' : 'stock_actual';
        this.store.descargarBlob(blob, `reporte_${sufijo}_${new Date().toISOString().slice(0, 10)}.pdf`);
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al exportar PDF'))
    });
  }
}
