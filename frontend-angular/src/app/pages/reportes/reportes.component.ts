import { Component, OnInit, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { FiltroMovimientosReporte, Kardex } from '../../models';
import { AuthService } from '../../services/auth.service';
import { ReporteService } from '../../services/reporte.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-reportes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './reportes.component.html'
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
    private reporteApi: ReporteService
  ) {
    effect(() => {
      const v = this.store.version();
      if (v > 0 && this.auth.hasAnyPermiso('KARDEX_VER', 'REPORTE_VALORIZADO', 'REPORTE_STOCK_MINIMO')) {
        this.consultarMovimientos(false);
      }
    });
  }

  ngOnInit(): void {
    if (this.auth.hasAnyPermiso('KARDEX_VER', 'REPORTE_VALORIZADO', 'REPORTE_STOCK_MINIMO')) {
      this.consultarMovimientos(false);
    }
  }

  private paramsMovimientos(): FiltroMovimientosReporte {
    return {
      inicio: this.fechaInicio || undefined,
      fin: this.fechaFin || undefined,
      tipo: this.tipoMovimiento !== 'TODOS' ? this.tipoMovimiento : undefined,
      articuloId: this.articuloId ? Number(this.articuloId) : null
    };
  }

  consultarMovimientos(limpiar = true): void {
    if (limpiar) {
      this.store.limpiarMensajes();
    }
    this.reporteApi.listarMovimientos(this.paramsMovimientos()).subscribe({
      next: (data) => this.movimientosVista.set(data),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al consultar movimientos'))
    });
  }

  descargarStockPdf(): void {
    this.store.limpiarMensajes();
    this.reporteApi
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
    this.reporteApi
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
    this.reporteApi.descargarMovimientosPdf(this.paramsMovimientos()).subscribe({
      next: (blob) =>
        this.store.descargarBlob(blob, `reporte_movimientos_${this.fechaInicio}_a_${this.fechaFin}.pdf`),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al generar PDF de movimientos'))
    });
  }

  descargarMovimientosExcel(): void {
    this.store.limpiarMensajes();
    this.reporteApi.descargarMovimientosExcel(this.paramsMovimientos()).subscribe({
      next: (blob) =>
        this.store.descargarBlob(blob, `reporte_movimientos_${this.fechaInicio}_a_${this.fechaFin}.xlsx`),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al generar Excel de movimientos'))
    });
  }
}
