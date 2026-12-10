import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlmacenService } from '../../../services/almacen.service';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-transferencia-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './transferencia-tab.component.html'
})
export class TransferenciaTabComponent {
  readonly loteId = signal<number>(0);
  form = {
    ubicacionOrigenId: 0,
    ubicacionDestinoId: 0,
    cantidad: 5,
    motivo: 'Reubicación operativa de estantería'
  };

  readonly lotesDisponibles = computed(() =>
    this.store.lotes().filter((l) => Number(l.cantidadDisponible) > 0)
  );

  readonly ubicacionOrigenLabel = computed(() => {
    const lote = this.lotesDisponibles().find((l) => l.id === this.loteId());
    return lote?.ubicacion ? `${lote.ubicacion.codigo} — ${lote.ubicacion.nombre}` : 'Seleccione un lote';
  });

  readonly ubicacionesDestino = computed(() => {
    const lote = this.lotesDisponibles().find((l) => l.id === this.loteId());
    const origenId = lote?.ubicacion?.id;
    return this.store.ubicaciones().filter((u) => u.id !== origenId);
  });

  constructor(
    public store: StoreService,
    private almacenApi: AlmacenService
  ) {
    effect(() => {
      const lotes = this.lotesDisponibles();
      if (lotes.length > 0 && !lotes.some((l) => l.id === this.loteId())) {
        this.alCambiarLote(lotes[0].id);
      }
    });
  }

  alCambiarLote(id: number): void {
    this.loteId.set(Number(id));
    const lote = this.lotesDisponibles().find((l) => l.id === Number(id));
    if (lote?.ubicacion?.id) {
      this.form.ubicacionOrigenId = lote.ubicacion.id;
      const destinos = this.store.ubicaciones().filter((u) => u.id !== lote.ubicacion!.id);
      if (destinos.length > 0) {
        this.form.ubicacionDestinoId = destinos[0].id!;
      }
      this.form.cantidad = Math.min(this.form.cantidad || 1, lote.cantidadDisponible);
    }
  }

  ejecutarTransferencia(): void {
    this.store.limpiarMensajes();
    this.almacenApi
      .registrarTransferencia({
        loteId: this.loteId(),
        ubicacionOrigenId: Number(this.form.ubicacionOrigenId),
        ubicacionDestinoId: Number(this.form.ubicacionDestinoId),
        cantidad: Number(this.form.cantidad),
        motivo: this.form.motivo.trim()
      })
      .subscribe({
        next: (mov) => {
          this.store.notificarExito(
            `Transferencia registrada: ${mov.cantidad} unidades del lote ${mov.codigoLote} hacia ${mov.ubicacionDestinoNombre}.`
          );
          this.store.cargarDatos();
        },
        error: (err) =>
          this.store.notificarError(this.store.extraerError(err, 'Error al registrar transferencia'))
      });
  }
}
