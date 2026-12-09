import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { SolicitudMaterial } from '../../models/inventario.models';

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
  template: `
    <div class="page-stack">
      <!-- RF-09: Registro de Solicitudes de Materiales asociadas a una Orden de Producción -->
      @if (auth.hasAnyPermiso('SOLICITUD_CREAR', 'SALIDA_ATENDER', 'SALIDA_APROBAR')) {
        <div class="card">
          <div class="section-head">
            <h2>Nueva Solicitud de Materiales para Producción</h2>
          </div>

          <div class="form-grid" style="margin-bottom: 1rem;">
            <div class="form-field">
              <label for="sol-op">Orden de Producción</label>
              <input
                id="sol-op"
                name="ordenProduccion"
                type="text"
                class="form-control mono"
                [(ngModel)]="ordenProduccion"
                placeholder="Ej. OP-2026-120"
                required
              />
            </div>
            <div class="form-field" style="grid-column: span 2;">
              <label for="sol-obs">Observación / Línea de Producción</label>
              <input
                id="sol-obs"
                name="observacion"
                type="text"
                class="form-control"
                [(ngModel)]="observacion"
                placeholder="Ej. Insumos requeridos para línea de ensamblaje 2"
              />
            </div>
          </div>

          <div class="fifo-box" style="margin-bottom: 1rem;">
            <div class="fifo-box-title">
              <span>Agregar Artículos Requeridos</span>
            </div>
            <div class="form-grid">
              <div class="form-field" style="grid-column: span 2;">
                <label for="sol-art">Artículo</label>
                <select id="sol-art" name="solArt" class="form-control" [(ngModel)]="itemForm.articuloId">
                  @for (a of store.articulos(); track a.idArticulo) {
                    <option [ngValue]="a.idArticulo">
                      {{ a.codigoInterno }} — {{ a.descripcion }} (Disp: {{ a.stockActual }} {{ a.unidadMedida?.abreviatura }})
                    </option>
                  }
                </select>
              </div>
              <div class="form-field">
                <label for="sol-cant">Cantidad Solicitada</label>
                <input
                  id="sol-cant"
                  name="solCant"
                  type="number"
                  min="0.01"
                  step="0.01"
                  class="form-control mono"
                  [(ngModel)]="itemForm.cantidadSolicitada"
                />
              </div>
              <div class="form-field form-actions-end">
                <button type="button" class="btn btn-secondary" (click)="agregarItem()">
                  + Añadir Artículo
                </button>
              </div>
            </div>
          </div>

          @if (itemsBorrador().length > 0) {
            <div class="table-wrap" style="margin-bottom: 1rem;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Código</th>
                    <th>Descripción</th>
                    <th>Stock Disponible</th>
                    <th>Cantidad Solicitada</th>
                    <th>Quitar</th>
                  </tr>
                </thead>
                <tbody>
                  @for (it of itemsBorrador(); track $index) {
                    <tr>
                      <td class="mono"><strong>{{ it.codigo }}</strong></td>
                      <td>{{ it.descripcion }}</td>
                      <td class="mono">{{ it.stockActual }} {{ it.unidad }}</td>
                      <td class="mono">
                        <strong>{{ it.cantidadSolicitada }}</strong> {{ it.unidad }}
                        @if (it.cantidadSolicitada > it.stockActual) {
                          <span class="badge badge-danger" style="margin-left: 0.35rem;">Supera stock</span>
                        }
                      </td>
                      <td>
                        <button type="button" class="btn btn-sm btn-danger" (click)="quitarItem($index)">Quitar</button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <div class="section-actions">
            <button type="button" class="btn btn-primary" (click)="enviarSolicitud()">
              Enviar Solicitud (Estado: PENDIENTE)
            </button>
          </div>
        </div>
      }

      <!-- Listado y gestión de estados: PENDIENTE / ATENDIDA / RECHAZADA -->
      <div class="card">
        <div class="section-head">
          <h2>Solicitudes de Materiales ({{ solicitudesFiltradas().length }})</h2>
          <div class="filter-bar">
            <select
              class="form-control"
              style="min-width: 180px;"
              [ngModel]="estadoFiltro()"
              (ngModelChange)="estadoFiltro.set($event)"
            >
              <option value="TODAS">Todos los estados</option>
              <option value="PENDIENTE">PENDIENTE</option>
              <option value="ATENDIDA">ATENDIDA</option>
              <option value="RECHAZADA">RECHAZADA</option>
            </select>
            <input
              type="text"
              class="form-control"
              placeholder="Buscar por Orden de Producción o solicitante..."
              [ngModel]="busqueda()"
              (ngModelChange)="busqueda.set($event)"
            />
          </div>
        </div>

        <div class="table-wrap">
          <table class="data-table">
            <thead>
              <tr>
                <th>Orden Prod.</th>
                <th>Fecha</th>
                <th>Solicitante</th>
                <th>Materiales</th>
                <th>Estado</th>
                <th>Respuesta</th>
                @if (puedeGestionar()) {
                  <th>Acciones</th>
                }
              </tr>
            </thead>
            <tbody>
              @for (s of solicitudesFiltradas(); track s.idSolicitud) {
                <tr>
                  <td class="mono">
                    <strong>{{ s.ordenProduccion }}</strong>
                    <div class="text-muted">#{{ s.idSolicitud }}</div>
                  </td>
                  <td class="mono">{{ s.fechaSolicitud | date:'dd/MM/yy HH:mm' }}</td>
                  <td>
                    <div>{{ s.solicitanteNombre }}</div>
                    <div class="text-muted mono">&#64;{{ s.solicitanteUsername }}</div>
                  </td>
                  <td>
                    <div class="chip-list">
                      @for (d of s.detalles; track d.articuloId) {
                        <span class="badge badge-info mono">
                          {{ d.articuloCodigo }}: {{ d.cantidadSolicitada }} {{ d.unidadAbreviatura }}
                        </span>
                      }
                    </div>
                    @if (s.observacion) {
                      <div class="text-muted" style="margin-top: 0.25rem;">{{ s.observacion }}</div>
                    }
                  </td>
                  <td>
                    <span
                      class="badge"
                      [class.badge-warning]="s.estado === 'PENDIENTE'"
                      [class.badge-success]="s.estado === 'ATENDIDA'"
                      [class.badge-danger]="s.estado === 'RECHAZADA'"
                    >
                      {{ s.estado }}
                    </span>
                  </td>
                  <td>
                    @if (s.estado === 'ATENDIDA') {
                      <div class="text-success" style="font-size: 0.8rem;">
                        FIFO por <strong>{{ s.atiendeUsername }}</strong>
                      </div>
                      <div class="text-muted mono">{{ s.fechaRespuesta | date:'dd/MM/yy HH:mm' }}</div>
                    } @else if (s.estado === 'RECHAZADA') {
                      <div class="text-danger" style="font-size: 0.8rem;">
                        {{ s.motivoRechazo }}
                      </div>
                      <div class="text-muted mono">Por {{ s.atiendeUsername }}</div>
                    } @else {
                      <span class="text-muted">En espera</span>
                    }
                  </td>
                  @if (puedeGestionar()) {
                    <td>
                      @if (s.estado === 'PENDIENTE') {
                        @if (rechazandoId() === s.idSolicitud) {
                          <div class="stack-form" style="margin-bottom: 0; width: 170px; max-width: 100%;">
                            <input
                              type="text"
                              class="form-control"
                              [(ngModel)]="motivoRechazo"
                              placeholder="Motivo de rechazo..."
                            />
                            <div class="actions-cell">
                              <button type="button" class="btn btn-sm btn-danger" (click)="confirmarRechazo(s)">
                                Confirmar
                              </button>
                              <button type="button" class="btn btn-sm btn-secondary" (click)="rechazandoId.set(null)">
                                Cancelar
                              </button>
                            </div>
                          </div>
                        } @else {
                          <div class="actions-cell">
                            <button type="button" class="btn btn-sm btn-success" (click)="atender(s)">
                              Atender (FIFO)
                            </button>
                            <button type="button" class="btn btn-sm btn-danger" (click)="iniciarRechazo(s)">
                              Rechazar
                            </button>
                          </div>
                        }
                      } @else {
                        <span class="text-muted">Cerrada</span>
                      }
                    </td>
                  }
                </tr>
              } @empty {
                <tr>
                  <td colspan="7" class="text-muted" style="text-align: center; padding: 1.5rem;">
                    No hay solicitudes registradas con los filtros actuales.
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
    private api: ApiService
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

    this.api
      .crearSolicitud({
        ordenProduccion: op,
        observacion: this.observacion.trim() || null,
        items: items.map((i) => ({
          articuloId: i.articuloId,
          cantidadSolicitada: i.cantidadSolicitada
        }))
      })
      .subscribe({
        next: (creada: SolicitudMaterial) => {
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
    this.api.atenderSolicitud(s.idSolicitud).subscribe({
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
    this.api.rechazarSolicitud(s.idSolicitud, motivo).subscribe({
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
