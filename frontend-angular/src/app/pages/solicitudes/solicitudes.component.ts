import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { SolicitudMaterial } from '../../models';
import { AuthService } from '../../services/auth.service';
import { SolicitudService } from '../../services/solicitud.service';
import { StoreService } from '../../services/store.service';

interface ItemSolicitudBorrador {
  articuloId: number;
  codigo: string;
  descripcion: string;
  stockActual: number;
  unidad: string;
  cantidadSolicitada: number;
}

@Component({
  selector: 'app-solicitudes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './solicitudes.component.html'
})
export class SolicitudesComponent {
  ordenProduccion = '';
  observacion = '';
  itemForm = { articuloId: 0, cantidadSolicitada: 2 };
  readonly itemsBorrador = signal<ItemSolicitudBorrador[]>([]);

  readonly estadoFiltro = signal<string>('TODAS');
  readonly busqueda = signal<string>('');
  readonly rechazandoId = signal<number | null>(null);
  motivoRechazo = '';

  readonly solicitudesFiltradas = computed(() => {
    const est = this.estadoFiltro();
    const q = this.busqueda().trim().toLowerCase();
    return this.store.solicitudes().filter((s) => {
      const okEst = est === 'TODAS' || s.estado === est;
      const okQ =
        !q ||
        s.ordenProduccion.toLowerCase().includes(q) ||
        s.solicitanteNombre.toLowerCase().includes(q) ||
        s.solicitanteUsername.toLowerCase().includes(q);
      return okEst && okQ;
    });
  });

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private solicitudApi: SolicitudService
  ) {
    effect(() => {
      const arts = this.store.articulos();
      if (!this.itemForm.articuloId && arts.length > 0) {
        this.itemForm.articuloId = arts[0].idArticulo!;
      }
    });
  }

  puedeGestionar(): boolean {
    return this.auth.hasAnyPermiso('SALIDA_ATENDER', 'SALIDA_APROBAR');
  }

  agregarItem(): void {
    this.store.limpiarMensajes();
    const art = this.store.articulos().find((a) => a.idArticulo === Number(this.itemForm.articuloId));
    if (!art || Number(this.itemForm.cantidadSolicitada) <= 0) {
      this.store.notificarError('Selecciona un artículo y una cantidad válida (> 0).');
      return;
    }
    this.itemsBorrador.update((prev) => [
      ...prev,
      {
        articuloId: art.idArticulo!,
        codigo: art.codigoInterno,
        descripcion: art.descripcion,
        stockActual: art.stockActual,
        unidad: art.unidadMedida?.abreviatura || '',
        cantidadSolicitada: Number(this.itemForm.cantidadSolicitada)
      }
    ]);
  }

  quitarItem(idx: number): void {
    this.itemsBorrador.update((prev) => prev.filter((_, i) => i !== idx));
  }

  enviarSolicitud(): void {
    this.store.limpiarMensajes();
    const op = this.ordenProduccion.trim();
    if (!op) {
      this.store.notificarError('Ingresa el número de Orden de Producción (Ej. OP-2026-120).');
      return;
    }

    let items = this.itemsBorrador();
    if (items.length === 0) {
      const art = this.store.articulos().find((a) => a.idArticulo === Number(this.itemForm.articuloId));
      if (!art || Number(this.itemForm.cantidadSolicitada) <= 0) {
        this.store.notificarError('Agrega al menos un artículo a la solicitud.');
        return;
      }
      items = [
        {
          articuloId: art.idArticulo!,
          codigo: art.codigoInterno,
          descripcion: art.descripcion,
          stockActual: art.stockActual,
          unidad: art.unidadMedida?.abreviatura || '',
          cantidadSolicitada: Number(this.itemForm.cantidadSolicitada)
        }
      ];
    }

    this.solicitudApi
      .crear({
        ordenProduccion: op,
        observacion: this.observacion.trim() || null,
        items: items.map((i) => ({
          articuloId: i.articuloId,
          cantidadSolicitada: i.cantidadSolicitada
        }))
      })
      .subscribe({
        next: (creada) => {
          this.store.notificarExito(
            `Solicitud #${creada.idSolicitud} (${creada.ordenProduccion}) registrada en estado PENDIENTE.`
          );
          this.ordenProduccion = '';
          this.observacion = '';
          this.itemsBorrador.set([]);
          this.store.cargarDatos();
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar solicitud'))
      });
  }

  atender(s: SolicitudMaterial): void {
    this.store.limpiarMensajes();
    this.solicitudApi.atender(s.idSolicitud).subscribe({
      next: () => {
        this.store.notificarExito(
          `Solicitud #${s.idSolicitud} (${s.ordenProduccion}) ATENDIDA. Se ejecutaron las salidas FIFO y se actualizó el stock.`
        );
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'No se pudo atender la solicitud'))
    });
  }

  iniciarRechazo(s: SolicitudMaterial): void {
    this.rechazandoId.set(s.idSolicitud);
    this.motivoRechazo = '';
  }

  confirmarRechazo(s: SolicitudMaterial): void {
    this.store.limpiarMensajes();
    const motivo = this.motivoRechazo.trim();
    if (!motivo) {
      this.store.notificarError('Indica el motivo del rechazo.');
      return;
    }
    this.solicitudApi.rechazar(s.idSolicitud, motivo).subscribe({
      next: () => {
        this.store.notificarExito(`Solicitud #${s.idSolicitud} marcada como RECHAZADA.`);
        this.rechazandoId.set(null);
        this.motivoRechazo = '';
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'No se pudo rechazar la solicitud'))
    });
  }
}
