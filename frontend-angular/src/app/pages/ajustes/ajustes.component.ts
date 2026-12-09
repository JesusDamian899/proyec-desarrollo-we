import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { AjusteInventario } from '../../models/inventario.models';

@Component({
  selector: 'app-ajustes',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-stack">
      <!-- RF-15: Conteo de Inventario Físico, Diferencia vs Teórico y Documento de Ajuste -->
      @if (auth.hasPermiso('STOCK_AJUSTAR')) {
        <div class="card">
          <div class="section-head">
            <h2>Registrar Conteo de Inventario Físico y Generar Ajuste</h2>
            <span class="badge badge-info">
              Responsable: {{ auth.session()?.nombreCompleto }} (&#64;{{ auth.session()?.username }})
            </span>
          </div>

          <div class="form-grid" style="margin-bottom: 1rem;">
            <div class="form-field">
              <label for="aj-motivo">Motivo del Ajuste</label>
              <select id="aj-motivo" name="motivo" class="form-control" [(ngModel)]="motivo">
                <option value="Conteo físico cíclico de inventario">Conteo físico cíclico de inventario</option>
                <option value="Conciliación de inventario general">Conciliación de inventario general</option>
                <option value="Merma o deterioro detectado en almacén">Merma o deterioro detectado en almacén</option>
                <option value="Regularización de diferencia por error de registro">Regularización de diferencia por error de registro</option>
              </select>
            </div>
            <div class="form-field" style="grid-column: span 2;">
              <label for="aj-obs">Observaciones del Conteo</label>
              <input
                id="aj-obs"
                name="observaciones"
                type="text"
                class="form-control"
                [(ngModel)]="observaciones"
                placeholder="Detalle de zona inspeccionada, acta o comentarios..."
              />
            </div>
          </div>

          <div class="section-head" style="margin-bottom: 0.65rem;">
            <div class="filter-bar">
              <input
                type="text"
                class="form-control"
                placeholder="Filtrar artículo por código o descripción..."
                [ngModel]="filtroTexto()"
                (ngModelChange)="filtroTexto.set($event)"
              />
              <button type="button" class="btn btn-sm btn-secondary" (click)="igualarAlTeorico()">
                Restablecer conteo al stock teórico
              </button>
            </div>
            <span class="badge" [class.badge-warning]="itemsConDiferencia() > 0" [class.badge-info]="itemsConDiferencia() === 0">
              {{ itemsConDiferencia() }} artículo(s) con diferencia detectada
            </span>
          </div>

          <div class="table-wrap" style="margin-bottom: 1rem;">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Incluir</th>
                  <th>Código</th>
                  <th>Descripción</th>
                  <th>Ubicación</th>
                  <th>Stock Teórico</th>
                  <th>Conteo Físico</th>
                  <th>Diferencia (Físico - Teórico)</th>
                </tr>
              </thead>
              <tbody>
                @for (art of articulosFiltrados(); track art.idArticulo) {
                  <tr>
                    <td>
                      <input
                        type="checkbox"
                        [checked]="estaIncluido(art.idArticulo!)"
                        (change)="alternarIncluido(art.idArticulo!)"
                      />
                    </td>
                    <td class="mono"><strong>{{ art.codigoInterno }}</strong></td>
                    <td>{{ art.descripcion }}</td>
                    <td class="mono">{{ art.ubicacion?.codigo || '-' }}</td>
                    <td class="mono"><strong>{{ art.stockActual }}</strong> {{ art.unidadMedida?.abreviatura }}</td>
                    <td style="width: 120px;">
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        class="form-control mono"
                        style="width: 105px;"
                        [ngModel]="obtenerConteo(art.idArticulo!, art.stockActual)"
                        (ngModelChange)="actualizarConteo(art.idArticulo!, +$event, art.stockActual)"
                      />
                    </td>
                    <td class="mono">
                      @if (calcularDiferencia(art.idArticulo!, art.stockActual) > 0) {
                        <span class="badge badge-success">
                          +{{ calcularDiferencia(art.idArticulo!, art.stockActual) | number:'1.0-2' }} (Sobrante)
                        </span>
                      } @else if (calcularDiferencia(art.idArticulo!, art.stockActual) < 0) {
                        <span class="badge badge-danger">
                          {{ calcularDiferencia(art.idArticulo!, art.stockActual) | number:'1.0-2' }} (Faltante)
                        </span>
                      } @else {
                        <span class="text-muted">0 (Sin diferencia)</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>

          <div class="section-actions">
            <button
              type="button"
              class="btn btn-primary"
              (click)="registrarAjuste()"
              [disabled]="seleccionados().size === 0"
            >
              Generar Documento de Ajuste ({{ seleccionados().size }} artículo(s))
            </button>
            <span class="text-muted">
              Al editar el conteo físico de un artículo se selecciona automáticamente. Al confirmar, se actualiza el stock, los lotes y el Kardex.
            </span>
          </div>
        </div>
      }

      <!-- Historial de Documentos de Ajuste -->
      <div class="card">
        <div class="section-head">
          <h2>Historial de Documentos de Ajuste de Inventario ({{ store.ajustes().length }})</h2>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Documento</th>
                <th>Fecha</th>
                <th>Motivo</th>
                <th>Responsable</th>
                <th>Artículos Contados</th>
                <th>Acciones</th>
              </tr>
            </thead>
            <tbody>
              @for (aj of store.ajustes(); track aj.idAjuste) {
                <tr>
                  <td class="mono"><strong>{{ aj.codigoDocumento }}</strong></td>
                  <td class="mono">{{ aj.fechaAjuste | date:'dd/MM/yyyy HH:mm' }}</td>
                  <td>
                    <div><strong>{{ aj.motivo }}</strong></div>
                    @if (aj.observaciones) {
                      <div class="text-muted">{{ aj.observaciones }}</div>
                    }
                  </td>
                  <td>
                    <div>{{ aj.responsableNombre }}</div>
                    <div class="text-muted mono">&#64;{{ aj.responsableUsername }}</div>
                  </td>
                  <td>
                    <div class="chip-list">
                      @for (d of aj.detalles; track d.articuloId) {
                        <span
                          class="badge mono"
                          [class.badge-success]="d.diferencia > 0"
                          [class.badge-danger]="d.diferencia < 0"
                          [class.badge-info]="d.diferencia === 0"
                        >
                          {{ d.articuloCodigo }}: {{ d.stockTeorico }} &rarr; {{ d.stockFisico }}
                          ({{ d.diferencia > 0 ? '+' : '' }}{{ d.diferencia }})
                        </span>
                      }
                    </div>
                  </td>
                  <td class="actions-cell">
                    <button type="button" class="btn btn-sm btn-danger" (click)="descargarPdf(aj)">
                      Descargar PDF
                    </button>
                  </td>
                </tr>
              } @empty {
                <tr>
                  <td colspan="6" class="text-muted" style="text-align: center; padding: 1.5rem;">
                    Aún no se han generado documentos de ajuste de inventario físico.
                  </td>
                </tr>
              }
            </tbody>
          </table>
        </div>
      </div>
    </div>
  `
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
    private api: ApiService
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

    this.api
      .registrarAjuste({
        motivo: this.motivo.trim(),
        observaciones: this.observaciones.trim() || null,
        items
      })
      .subscribe({
        next: (aj: AjusteInventario) => {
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
    this.api.descargarAjustePdf(aj.idAjuste).subscribe({
      next: (blob) => this.store.descargarBlob(blob, `${aj.codigoDocumento}.pdf`),
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al descargar PDF del ajuste'))
    });
  }
}
