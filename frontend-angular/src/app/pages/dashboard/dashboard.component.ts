import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { RouterLink } from '@angular/router';
import { AuthService } from '../../services/auth.service';
import { ReporteService } from '../../services/reporte.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-dashboard',
  standalone: true,
  imports: [CommonModule, RouterLink],
  templateUrl: './dashboard.component.html'
})
export class DashboardComponent {
  constructor(
    public auth: AuthService,
    public store: StoreService,
    private reporteApi: ReporteService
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
    this.reporteApi.descargarStockExcel({ soloBajoStock }).subscribe({
      next: (blob) => {
        const sufijo = soloBajoStock ? 'bajo_stock' : 'stock_actual';
        this.store.descargarBlob(blob, `reporte_${sufijo}_${new Date().toISOString().slice(0, 10)}.xlsx`);
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al exportar Excel'))
    });
  }

  exportarStockPDF(soloBajoStock: boolean): void {
    this.store.limpiarMensajes();
    this.reporteApi.descargarStockPdf({ soloBajoStock }).subscribe({
      next: (blob) => {
        const sufijo = soloBajoStock ? 'bajo_stock' : 'stock_actual';
        this.store.descargarBlob(blob, `reporte_${sufijo}_${new Date().toISOString().slice(0, 10)}.pdf`);
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al exportar PDF'))
    });
  }
}
