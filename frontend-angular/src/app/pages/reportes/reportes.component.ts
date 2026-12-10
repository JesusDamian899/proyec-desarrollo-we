import { Component, OnInit, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { Kardex } from '../../models/inventario.models';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-stack">
      <!-- RF-14 (1): Reporte de Stock Actual en PDF y Excel -->
      <div class="card">
        <div class="section-head">
          <h2>1. Reporte de Stock Actual ({{ stockFiltrado().length }} artículos)</h2>
          <div class="section-actions">
            <button type="button" class="btn btn-secondary" (click)="descargarStockExcel()">
              Descargar Excel (.xlsx)
            </button>
            <button type="button" class="btn btn-danger" (click)="descargarStockPdf()">
              Descargar PDF
            </button>
          </div>
        </div>

        <div class="filter-bar" style="margin-bottom: 1rem;">
          <select
            class="form-control"
            style="min-width: 210px;"
            [ngModel]="stockCategoriaId()"
            (ngModelChange)="stockCategoriaId.set(+$event)"
          >
            <option [ngValue]="0">Todas las categorías</option>
            @for (c of store.categorias(); track c.idCategoria) {
              <option [ngValue]="c.idCategoria">{{ c.nombre }}</option>
            }
          </select>

          <label class="checkbox-inline">
            <input
              type="checkbox"
              [ngModel]="stockSoloBajo()"
              (ngModelChange)="stockSoloBajo.set($event)"
            />
            <span>Solo artículos en stock mínimo / crítico</span>
          </label>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Código</th>
                <th>Descripción</th>
                <th>Categoría</th>
                <th>Ubicación</th>
                <th>Stock Actual</th>
                <th>Stock Mínimo</th>
                <th>Estado</th>
              </tr>
            </thead>
            <tbody>
              @for (a of stockFiltrado(); track a.idArticulo) {
                <tr>
                  <td class="mono"><strong>{{ a.codigoInterno }}</strong></td>
                  <td>{{ a.descripcion }}</td>
                  <td>{{ a.categoria?.nombre }}</td>
                  <td class="mono">{{ a.ubicacion?.codigo || '-' }}</td>
                  <td class="mono"><strong>{{ a.stockActual }}</strong> {{ a.unidadMedida?.abreviatura }}</td>
                  <td class="mono">{{ a.stockMinimo }}</td>
                  <td>
                    @if (a.stockActual <= a.stockMinimo) {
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

      <!-- RF-14 (2): Reporte de Movimientos de Inventario por Rango de Fechas en PDF y Excel -->
      @if (auth.hasAnyPermiso('KARDEX_VER', 'REPORTE_VALORIZADO', 'REPORTE_STOCK_MINIMO')) {
        <div class="card">
          <div class="section-head">
            <h2>2. Reporte de Movimientos de Inventario por Rango de Fechas ({{ movimientosVista().length }})</h2>
            <div class="section-actions">
              <button type="button" class="btn btn-secondary" (click)="descargarMovimientosExcel()">
                Descargar Excel (.xlsx)
              </button>
              <button type="button" class="btn btn-danger" (click)="descargarMovimientosPdf()">
                Descargar PDF
              </button>
            </div>
          </div>

          <div class="form-grid" style="margin-bottom: 1rem;">
            <div class="form-field">
              <label for="rep-inicio">Fecha Inicio</label>
              <input
                id="rep-inicio"
                type="date"
                class="form-control mono"
                [(ngModel)]="fechaInicio"
              />
            </div>
            <div class="form-field">
              <label for="rep-fin">Fecha Fin</label>
              <input
                id="rep-fin"
                type="date"
                class="form-control mono"
                [(ngModel)]="fechaFin"
              />
            </div>
            <div class="form-field">
              <label for="rep-tipo">Tipo de Movimiento</label>
              <select id="rep-tipo" class="form-control" [(ngModel)]="tipoMovimiento">
                <option value="TODOS">Todos los movimientos</option>
                <option value="INGRESO">INGRESO</option>
                <option value="SALIDA">SALIDA</option>
                <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                <option value="AJUSTE">AJUSTES</option>
              </select>
            </div>
            <div class="form-field">
              <label for="rep-art">Artículo</label>
              <select id="rep-art" class="form-control" [(ngModel)]="articuloId">
                <option [ngValue]="0">Todos los artículos</option>
                @for (a of store.articulos(); track a.idArticulo) {
                  <option [ngValue]="a.idArticulo">{{ a.codigoInterno }} — {{ a.descripcion }}</option>
                }
              </select>
            </div>
            <div class="form-field form-actions-end">
              <button type="button" class="btn btn-primary" (click)="consultarMovimientos()">
                Aplicar Filtros
              </button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table compact">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Tipo</th>
                  <th>Documento / Referencia</th>
                  <th>Artículo</th>
                  <th>Cant.</th>
                  <th>Saldo</th>
                  <th>Usuario</th>
                </tr>
              </thead>
              <tbody>
                @for (k of movimientosVista(); track k.idKardex) {
                  <tr>
                    <td class="mono">{{ k.fechaMovimiento | date:'dd/MM/yy HH:mm' }}</td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-success]="k.tipoMovimiento === 'INGRESO' || k.tipoMovimiento === 'AJUSTE_INGRESO'"
                        [class.badge-warning]="k.tipoMovimiento === 'SALIDA' || k.tipoMovimiento === 'AJUSTE_SALIDA'"
                        [class.badge-info]="k.tipoMovimiento === 'TRANSFERENCIA'"
                      >
                        {{ k.tipoMovimiento }}
                      </span>
                    </td>
                    <td class="mono cell-wrap">{{ k.referenciaDocumento }}</td>
                    <td class="cell-wrap">
                      <strong class="mono">{{ k.articulo?.codigoInterno }}</strong>
                      <div class="text-muted">{{ k.articulo?.descripcion }}</div>
                    </td>
                    <td class="mono"><strong>{{ k.cantidad }}</strong></td>
                    <td class="mono"><strong>{{ k.saldoResultante }}</strong></td>
                    <td class="mono">{{ k.usuario?.username }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="text-muted" style="text-align: center; padding: 1.5rem;">
                      No se encontraron movimientos en el rango de fechas seleccionado.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `
})
export class ReportesComponent implements OnInit {
  readonly stockCategoriaId = signal<number>(0);
  readonly stockSoloBajo = signal<boolean>(false);

  fechaInicio = new Date(Date.now() - 30 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
  fechaFin = new Date().toISOString().slice(0, 10);
  tipoMovimiento = 'TODOS';
  articuloId = 0;

  readonly movimientosVista = signal<Kardex[]>([]);

  readonly stockFiltrado = computed(() => {
    const catId = this.stockCategoriaId();
    const bajo = this.stockSoloBajo();
    return this.store.articulos().filter((a) => {
      const okCat = !catId || a.categoria?.idCategoria === catId;
      const okBajo = !bajo || Number(a.stockActual) <= Number(a.stockMinimo);
      return okCat && okBajo;
    });
  });

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private api: ApiService
  ) {}

  ngOnInit(): void {
    if (this.auth.hasAnyPermiso('KARDEX_VER', 'REPORTE_VALORIZADO', 'REPORTE_STOCK_MINIMO')) {
      this.consultarMovimientos();
    }
  }

  private paramsMovimientos() {
    return {
      inicio: this.fechaInicio || undefined,
      fin: this.fechaFin || undefined,
      tipo: this.tipoMovimiento !== 'TODOS' ? this.tipoMovimiento : undefined,
      articuloId: this.articuloId ? Number(this.articuloId) : null
    };
  }

  consultarMovimientos(): void {
    this.store.limpiarMensajes();
    this.api.listarMovimientosReporte(this.paramsMovimientos()).subscribe({
      next: (data) => this.movimientosVista.set(data),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al consultar movimientos'))
    });
  }

  descargarStockPdf(): void {
    this.store.limpiarMensajes();
    this.api
      .descargarStockPdf({
        categoriaId: this.stockCategoriaId() || null,
        soloBajoStock: this.stockSoloBajo()
      })
      .subscribe({
        next: (blob) =>
          this.store.descargarBlob(blob, `reporte_stock_${new Date().toISOString().slice(0, 10)}.pdf`),
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al generar PDF de stock'))
      });
  }

  descargarStockExcel(): void {
    this.store.limpiarMensajes();
    this.api
      .descargarStockExcel({
        categoriaId: this.stockCategoriaId() || null,
        soloBajoStock: this.stockSoloBajo()
      })
      .subscribe({
        next: (blob) =>
          this.store.descargarBlob(blob, `reporte_stock_${new Date().toISOString().slice(0, 10)}.xlsx`),
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al generar Excel de stock'))
      });
  }

  descargarMovimientosPdf(): void {
    this.store.limpiarMensajes();
    this.api.descargarMovimientosPdf(this.paramsMovimientos()).subscribe({
      next: (blob) =>
        this.store.descargarBlob(blob, `reporte_movimientos_${this.fechaInicio}_a_${this.fechaFin}.pdf`),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al generar PDF de movimientos'))
    });
  }

  descargarMovimientosExcel(): void {
    this.store.limpiarMensajes();
    this.api.descargarMovimientosExcel(this.paramsMovimientos()).subscribe({
      next: (blob) =>
        this.store.descargarBlob(blob, `reporte_movimientos_${this.fechaInicio}_a_${this.fechaFin}.xlsx`),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al generar Excel de movimientos'))
    });
  }
}
