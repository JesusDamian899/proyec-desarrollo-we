import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { AjusteInventario } from '../../models';
import { AjusteService } from '../../services/ajuste.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './ajustes.component.html'
})
export class AjustesComponent {
  motivo = 'Conteo físico cíclico de inventario';
  observaciones = '';
  readonly filtroTexto = signal<string>('');
  readonly conteos = signal<Map<number, number>>(new Map());
  readonly seleccionados = signal<Set<number>>(new Set());

  readonly articulosFiltrados = computed(() => {
    const q = this.filtroTexto().trim().toLowerCase();
    return this.store.articulos().filter(
      (a) =>
        !q ||
        a.codigoInterno.toLowerCase().includes(q) ||
        a.descripcion.toLowerCase().includes(q)
    );
  });

  readonly itemsConDiferencia = computed(() => {
    const map = this.conteos();
    return this.store.articulos().filter((a) => {
      if (!map.has(a.idArticulo!)) return false;
      return map.get(a.idArticulo!)! !== Number(a.stockActual);
    }).length;
  });

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private ajusteApi: AjusteService
  ) {}

  obtenerConteo(artId: number, teorico: number): number {
    return this.conteos().has(artId) ? this.conteos().get(artId)! : Number(teorico);
  }

  actualizarConteo(artId: number, valor: number, teorico: number): void {
    const safeVal = isNaN(valor) || valor < 0 ? 0 : valor;
    const copia = new Map(this.conteos());
    if (safeVal === Number(teorico)) {
      copia.delete(artId);
    } else {
      copia.set(artId, safeVal);
    }
    this.conteos.set(copia);

    const sel = new Set(this.seleccionados());
    if (safeVal !== Number(teorico)) {
      sel.add(artId);
    }
    this.seleccionados.set(sel);
  }

  calcularDiferencia(artId: number, teorico: number): number {
    return this.obtenerConteo(artId, teorico) - Number(teorico);
  }

  estaIncluido(artId: number): boolean {
    return this.seleccionados().has(artId);
  }

  alternarIncluido(artId: number): void {
    const sel = new Set(this.seleccionados());
    if (sel.has(artId)) {
      sel.delete(artId);
    } else {
      sel.add(artId);
    }
    this.seleccionados.set(sel);
  }

  igualarAlTeorico(): void {
    this.conteos.set(new Map());
    this.seleccionados.set(new Set());
  }

  registrarAjuste(): void {
    this.store.limpiarMensajes();
    const ids = Array.from(this.seleccionados());
    if (ids.length === 0) {
      this.store.notificarError('Selecciona o modifica el conteo físico de al menos un artículo.');
      return;
    }

    const items = ids.map((id) => {
      const art = this.store.articulos().find((a) => a.idArticulo === id);
      return {
        articuloId: id,
        stockFisico: this.obtenerConteo(id, art?.stockActual ?? 0)
      };
    });

    this.ajusteApi
      .registrar({
        motivo: this.motivo.trim(),
        observaciones: this.observaciones.trim() || null,
        items
      })
      .subscribe({
        next: (aj) => {
          this.store.notificarExito(
            `Documento de ajuste ${aj.codigoDocumento} generado y aplicado sobre ${aj.detalles.length} artículo(s).`
          );
          this.observaciones = '';
          this.seleccionados.set(new Set());
          this.conteos.set(new Map());
          this.store.cargarDatos();
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar ajuste'))
      });
  }

  descargarPdf(aj: AjusteInventario): void {
    this.ajusteApi.descargarPdf(aj.idAjuste).subscribe({
      next: (blob) => this.store.descargarBlob(blob, `${aj.codigoDocumento}.pdf`),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al descargar PDF del ajuste'))
    });
  }
}
