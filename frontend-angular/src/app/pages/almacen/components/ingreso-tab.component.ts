import { Component, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AlmacenService } from '../../../services/almacen.service';
import { StoreService } from '../../../services/store.service';

interface ItemIngresoBorrador {
  articuloId: number;
  articuloLabel: string;
  codigoLote: string;
  cantidad: number;
  fechaVencimiento: string;
  ubicacionId: number;
  ubicacionLabel: string;
}

@Component({
  selector: 'app-ingreso-tab',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ingreso-tab.component.html'
})
export class IngresoTabComponent {
  cabeceraIngreso = {
    proveedorId: 0,
    documentoReferencia: 'GR-001-00500',
    fechaRecepcion: this.hoyLocalISO()
  };

  itemIngreso = {
    articuloId: 0,
    codigoLote: '',
    cantidad: 10,
    fechaVencimiento: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10),
    ubicacionId: 0
  };

  readonly itemsIngreso = signal<ItemIngresoBorrador[]>([]);

  constructor(
    public store: StoreService,
    private almacenApi: AlmacenService
  ) {
    effect(() => {
      const arts = this.store.articulos();
      const ubs = this.store.ubicaciones();
      const provs = this.store.proveedores();
      if (arts.length > 0 && !this.itemIngreso.articuloId) {
        this.itemIngreso.articuloId = arts[0].idArticulo!;
      }
      if (ubs.length > 0 && !this.itemIngreso.ubicacionId) {
        this.itemIngreso.ubicacionId = ubs[0].id!;
      }
      if (provs.length > 0 && !this.cabeceraIngreso.proveedorId) {
        this.cabeceraIngreso.proveedorId = provs[0].idProveedor!;
      }
    });
  }

  private hoyLocalISO(): string {
    const d = new Date();
    return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
  }

  agregarItem(): void {
    this.store.limpiarMensajes();
    const codigoLote = this.itemIngreso.codigoLote.trim();
    if (!codigoLote) {
      this.store.notificarError('Ingresa el número de lote del artículo antes de añadirlo.');
      return;
    }
    if (Number(this.itemIngreso.cantidad) <= 0) {
      this.store.notificarError('La cantidad debe ser mayor a 0.');
      return;
    }
    const art = this.store.articulos().find((a) => a.idArticulo === Number(this.itemIngreso.articuloId));
    const ub = this.store.ubicaciones().find((u) => u.id === Number(this.itemIngreso.ubicacionId));
    if (!art || !ub) {
      this.store.notificarError('Selecciona un artículo y una ubicación válidos.');
      return;
    }

    this.itemsIngreso.update((prev) => [
      ...prev,
      {
        articuloId: art.idArticulo!,
        articuloLabel: `${art.codigoInterno} — ${art.descripcion}`,
        codigoLote,
        cantidad: Number(this.itemIngreso.cantidad),
        fechaVencimiento: this.itemIngreso.fechaVencimiento,
        ubicacionId: ub.id!,
        ubicacionLabel: ub.codigo
      }
    ]);
    this.itemIngreso.codigoLote = '';
  }

  quitarItem(index: number): void {
    this.itemsIngreso.update((prev) => prev.filter((_, i) => i !== index));
  }

  confirmar(): void {
    this.store.limpiarMensajes();
    const docRef = this.cabeceraIngreso.documentoReferencia.trim();
    if (!docRef) {
      this.store.notificarError('Ingresa el documento de referencia (guía o factura).');
      return;
    }
    if (!this.cabeceraIngreso.proveedorId) {
      this.store.notificarError('Selecciona un proveedor.');
      return;
    }

    const fechaIso = this.cabeceraIngreso.fechaRecepcion
      ? `${this.cabeceraIngreso.fechaRecepcion}T${new Date().toTimeString().slice(0, 8)}`
      : null;

    if (this.itemsIngreso().length > 0 && this.itemIngreso.codigoLote.trim()) {
      this.agregarItem();
    }

    const lista = this.itemsIngreso();
    if (lista.length === 0) {
      if (!this.itemIngreso.codigoLote.trim()) {
        this.store.notificarError('Ingresa el número de lote o añade artículos a la lista.');
        return;
      }
      if (Number(this.itemIngreso.cantidad) <= 0) {
        this.store.notificarError('La cantidad recibida debe ser mayor a 0.');
        return;
      }
      this.almacenApi
        .registrarIngreso({
          articuloId: Number(this.itemIngreso.articuloId),
          codigoLote: this.itemIngreso.codigoLote.trim(),
          cantidad: Number(this.itemIngreso.cantidad),
          fechaVencimiento: this.itemIngreso.fechaVencimiento,
          ubicacionDestinoId: Number(this.itemIngreso.ubicacionId),
          proveedorId: Number(this.cabeceraIngreso.proveedorId),
          documentoReferencia: docRef,
          fechaRecepcion: fechaIso
        })
        .subscribe({
          next: (mov) => {
            this.store.notificarExito(
              `Ingreso registrado: +${mov.cantidad} en lote ${mov.codigoLote} (${mov.articuloDescripcion}).`
            );
            this.itemIngreso.codigoLote = '';
            this.store.cargarDatos();
          },
          error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar ingreso'))
        });
      return;
    }

    this.almacenApi
      .registrarIngresoMultiple({
        proveedorId: Number(this.cabeceraIngreso.proveedorId),
        documentoReferencia: docRef,
        fechaRecepcion: fechaIso,
        items: lista.map((it) => ({
          articuloId: it.articuloId,
          codigoLote: it.codigoLote,
          cantidad: it.cantidad,
          fechaVencimiento: it.fechaVencimiento,
          ubicacionId: it.ubicacionId
        }))
      })
      .subscribe({
        next: (movs) => {
          this.store.notificarExito(
            `Ingreso ${docRef} registrado con ${movs.length} lote(s). Stock actualizado automáticamente.`
          );
          this.itemsIngreso.set([]);
          this.store.cargarDatos();
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar ingreso'))
      });
  }
}
