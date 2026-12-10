import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Lote } from '../../../models';
import { AlmacenService } from '../../../services/almacen.service';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-salida-fifo-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './salida-fifo-tab.component.html'
})
export class SalidaFifoTabComponent {
  readonly articuloId = signal<number>(0);
  readonly cantidad = signal<number>(5);
  ordenProduccion = 'OP-2026-105';
  readonly lotesFifo = signal<Lote[]>([]);

  readonly stockDisponible = computed(() => {
    const sumaLotes = this.lotesFifo().reduce((acc, l) => acc + Number(l.cantidadDisponible || 0), 0);
    const art = this.store.articulos().find((a) => a.idArticulo === this.articuloId());
    return Math.max(sumaLotes, Number(art?.stockActual || 0));
  });

  readonly stockInsuficiente = computed(() => this.cantidad() > this.stockDisponible());

  readonly planConsumoFIFO = computed(() => {
    let restante = Math.max(0, Number(this.cantidad() || 0));
    return this.lotesFifo().map((lote) => {
      const disp = Number(lote.cantidadDisponible || 0);
      const aConsumir = Math.min(disp, restante);
      restante = Math.max(0, restante - aConsumir);
      return { lote, aConsumir };
    });
  });

  constructor(
    public store: StoreService,
    private almacenApi: AlmacenService
  ) {
    effect(() => {
      const arts = this.store.articulos();
      this.store.version();
      if (arts.length > 0 && !this.articuloId()) {
        this.articuloId.set(arts[0].idArticulo!);
        this.cargarSugerenciaFIFO(arts[0].idArticulo!);
      } else if (this.articuloId()) {
        this.cargarSugerenciaFIFO(this.articuloId());
      }
    });
  }

  alCambiarArticulo(artId: number): void {
    this.articuloId.set(Number(artId));
    this.cargarSugerenciaFIFO(Number(artId));
  }

  private cargarSugerenciaFIFO(artId: number): void {
    if (!artId) return;
    this.almacenApi.sugerirLotesFIFO(artId).subscribe({
      next: (lotes) => this.lotesFifo.set(lotes),
      error: () => {
        const local = this.store
          .lotes()
          .filter((l) => (l.articulo?.idArticulo ?? l.articuloId) === artId && l.cantidadDisponible > 0)
          .sort((a, b) => a.fechaIngreso.localeCompare(b.fechaIngreso) || a.id - b.id);
        this.lotesFifo.set(local);
      }
    });
  }

  ejecutarSalidaFIFO(): void {
    this.store.limpiarMensajes();
    const artId = this.articuloId();
    this.almacenApi
      .registrarSalidaFIFO({
        articuloId: artId,
        cantidadRequerida: Number(this.cantidad()),
        ordenProduccion: this.ordenProduccion.trim()
      })
      .subscribe({
        next: (movs) => {
          const lotesDesc = movs.map((m) => `${m.codigoLote} (-${m.cantidad})`).join(', ');
          this.store.notificarExito(
            `Salida FIFO atendida para ${this.ordenProduccion}: ${lotesDesc}. Stock actualizado.`
          );
          this.store.cargarDatos();
          this.cargarSugerenciaFIFO(artId);
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al procesar salida FIFO'))
      });
  }
}
