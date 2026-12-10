import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { IngresoTabComponent } from './components/ingreso-tab.component';
import { KardexTabComponent } from './components/kardex-tab.component';
import { LotesTabComponent } from './components/lotes-tab.component';
import { SalidaFifoTabComponent } from './components/salida-fifo-tab.component';
import { TransferenciaTabComponent } from './components/transferencia-tab.component';

@Component({
  selector: 'app-almacen',
  standalone: true,
  imports: [
    CommonModule,
    IngresoTabComponent,
    SalidaFifoTabComponent,
    TransferenciaTabComponent,
    LotesTabComponent,
    KardexTabComponent
  ],
  templateUrl: './almacen.component.html'
})
export class AlmacenComponent {
  readonly tab = signal<'ingresos' | 'salidas' | 'transferencias' | 'lotes' | 'kardex'>('ingresos');

  readonly lotesDisponiblesCount = computed(
    () => this.store.lotes().filter((l) => Number(l.cantidadDisponible) > 0).length
  );

  constructor(
    public auth: AuthService,
    public store: StoreService
  ) {
    if (!this.auth.hasPermiso('INGRESO_CREAR')) {
      if (this.auth.hasAnyPermiso('SALIDA_ATENDER', 'SALIDA_APROBAR')) {
        this.tab.set('salidas');
      } else if (this.auth.hasPermiso('TRANSFER_CREAR')) {
        this.tab.set('transferencias');
      } else if (this.auth.hasPermiso('KARDEX_VER')) {
        this.tab.set('kardex');
      } else {
        this.tab.set('lotes');
      }
    }
  }
}
