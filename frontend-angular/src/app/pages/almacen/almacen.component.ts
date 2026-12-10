import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { Lote } from '../../models/inventario.models';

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
  selector: 'app-almacen',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-stack">
      <div class="tab-bar">
        @if (auth.hasPermiso('INGRESO_CREAR')) {
          <button type="button" class="tab-btn" [class.active]="tab() === 'ingresos'" (click)="tab.set('ingresos')">
            1. Ingreso de Materiales (Lotes)
          </button>
        }
        @if (auth.hasAnyPermiso('SALIDA_ATENDER', 'SALIDA_APROBAR', 'SOLICITUD_CREAR')) {
          <button type="button" class="tab-btn" [class.active]="tab() === 'salidas'" (click)="tab.set('salidas')">
            2. Salida a Producción (FIFO)
          </button>
        }
        @if (auth.hasPermiso('TRANSFER_CREAR')) {
          <button type="button" class="tab-btn" [class.active]="tab() === 'transferencias'" (click)="tab.set('transferencias')">
            3. Transferencias entre Ubicaciones
          </button>
        }
        <button type="button" class="tab-btn" [class.active]="tab() === 'lotes'" (click)="tab.set('lotes')">
          Lotes y Ubicaciones ({{ lotesDisponibles().length }})
        </button>
        @if (auth.hasPermiso('KARDEX_VER')) {
          <button type="button" class="tab-btn" [class.active]="tab() === 'kardex'" (click)="tab.set('kardex')">
            Kardex Cronológico ({{ kardexFiltrado().length }})
          </button>
        }
      </div>

      <!-- TAB 1: INGRESO DE MATERIALES (RF-07 + RF-08) -->
      @if (tab() === 'ingresos' && auth.hasPermiso('INGRESO_CREAR')) {
        <div class="card">
          <div class="section-head">
            <h2>Registrar Recepción / Ingreso de Materiales por Lote</h2>
          </div>

          <div class="form-grid" style="margin-bottom: 1rem;">
            <div class="form-field">
              <label for="ing-prov">Proveedor</label>
              <select id="ing-prov" name="ingProv" class="form-control" [(ngModel)]="cabeceraIngreso.proveedorId" required>
                @for (p of store.proveedores(); track p.idProveedor) {
                  <option [ngValue]="p.idProveedor">{{ p.razonSocial }} ({{ p.ruc }})</option>
                }
              </select>
            </div>
            <div class="form-field">
              <label for="ing-doc">Documento de Referencia (Guía / Factura)</label>
              <input
                id="ing-doc"
                name="ingDoc"
                type="text"
                class="form-control mono"
                [(ngModel)]="cabeceraIngreso.documentoReferencia"
                placeholder="Ej. GR-001-00520"
                required
              />
            </div>
            <div class="form-field">
              <label for="ing-fecha-rec">Fecha de Recepción</label>
              <input
                id="ing-fecha-rec"
                name="ingFechaRec"
                type="date"
                class="form-control mono"
                [(ngModel)]="cabeceraIngreso.fechaRecepcion"
                required
              />
            </div>
          </div>

          <div class="fifo-box" style="margin-bottom: 1rem;">
            <div class="fifo-box-title">
              <span>Agregar Artículo y Lote al Documento de Ingreso</span>
            </div>
            <div class="form-grid">
              <div class="form-field">
                <label for="ing-art">Artículo</label>
                <select id="ing-art" name="ingArt" class="form-control" [(ngModel)]="itemIngreso.articuloId">
                  @for (a of store.articulos(); track a.idArticulo) {
                    <option [ngValue]="a.idArticulo">{{ a.codigoInterno }} — {{ a.descripcion }}</option>
                  }
                </select>
              </div>
              <div class="form-field">
                <label for="ing-lote">Número de Lote</label>
                <input
                  id="ing-lote"
                  name="ingLote"
                  type="text"
                  maxlength="50"
                  class="form-control mono"
                  [(ngModel)]="itemIngreso.codigoLote"
                  placeholder="LOT-2026-099"
                />
              </div>
              <div class="form-field">
                <label for="ing-cant">Cantidad Recibida</label>
                <input
                  id="ing-cant"
                  name="ingCant"
                  type="number"
                  min="0.01"
                  step="0.01"
                  class="form-control mono"
                  [(ngModel)]="itemIngreso.cantidad"
                />
              </div>
              <div class="form-field">
                <label for="ing-venc">Fecha de Vencimiento</label>
                <input
                  id="ing-venc"
                  name="ingVenc"
                  type="date"
                  class="form-control mono"
                  [(ngModel)]="itemIngreso.fechaVencimiento"
                />
              </div>
              <div class="form-field">
                <label for="ing-ubic">Ubicación Destino</label>
                <select id="ing-ubic" name="ingUbic" class="form-control" [(ngModel)]="itemIngreso.ubicacionId">
                  @for (ub of store.ubicaciones(); track ub.id) {
                    <option [ngValue]="ub.id">{{ ub.codigo }} — {{ ub.nombre }}</option>
                  }
                </select>
              </div>
              <div class="form-field form-actions-end">
                <button type="button" class="btn btn-secondary" (click)="agregarItemIngreso()">
                  + Añadir a la Lista
                </button>
              </div>
            </div>
          </div>

          @if (itemsIngreso().length > 0) {
            <div class="table-wrap" style="margin-bottom: 1rem;">
              <table class="data-table">
                <thead>
                  <tr>
                    <th>Artículo</th>
                    <th>Número de Lote</th>
                    <th>Cantidad</th>
                    <th>Vencimiento</th>
                    <th>Ubicación</th>
                    <th>Quitar</th>
                  </tr>
                </thead>
                <tbody>
                  @for (it of itemsIngreso(); track $index) {
                    <tr>
                      <td>{{ it.articuloLabel }}</td>
                      <td class="mono"><strong>{{ it.codigoLote }}</strong></td>
                      <td class="mono"><strong>{{ it.cantidad }}</strong></td>
                      <td class="mono">{{ it.fechaVencimiento }}</td>
                      <td class="mono">{{ it.ubicacionLabel }}</td>
                      <td>
                        <button type="button" class="btn btn-sm btn-danger" (click)="quitarItemIngreso($index)">
                          Quitar
                        </button>
                      </td>
                    </tr>
                  }
                </tbody>
              </table>
            </div>
          }

          <div class="section-actions">
            <button type="button" class="btn btn-primary" (click)="confirmarIngreso()">
              {{ itemsIngreso().length > 1 ? 'Confirmar Ingreso (' + itemsIngreso().length + ' artículos)' : 'Confirmar Ingreso y Actualizar Stock' }}
            </button>
            <span class="text-muted">
              El stock del artículo y el Kardex se actualizarán automáticamente al confirmar.
            </span>
          </div>
        </div>
      }

      <!-- TAB 2: SALIDA A PRODUCCION CON SUGERENCIA FIFO (RF-10 + RF-08) -->
      @if (tab() === 'salidas' && auth.hasAnyPermiso('SALIDA_ATENDER', 'SALIDA_APROBAR', 'SOLICITUD_CREAR')) {
        <div class="two-col-layout">
          <div class="card">
            <div class="section-head">
              <h2>Despacho / Salida de Materiales a Producción (FIFO)</h2>
            </div>
            <form (ngSubmit)="ejecutarSalidaFIFO()" class="stack-form">
              <div class="form-field">
                <label for="sal-art">Artículo a Despachar</label>
                <select
                  id="sal-art"
                  name="salArt"
                  class="form-control"
                  [ngModel]="salidaArticuloId()"
                  (ngModelChange)="alCambiarArticuloSalida($event)"
                >
                  @for (a of store.articulos(); track a.idArticulo) {
                    <option [ngValue]="a.idArticulo">
                      {{ a.codigoInterno }} — {{ a.descripcion }} (Stock: {{ a.stockActual }} {{ a.unidadMedida?.abreviatura }})
                    </option>
                  }
                </select>
              </div>
              <div class="two-inputs">
                <div class="form-field">
                  <label for="sal-cant">Cantidad Requerida</label>
                  <input
                    id="sal-cant"
                    name="salCant"
                    type="number"
                    min="0.01"
                    step="0.01"
                    class="form-control mono"
                    [ngModel]="salidaCantidad()"
                    (ngModelChange)="salidaCantidad.set(+$event)"
                    required
                  />
                </div>
                <div class="form-field">
                  <label for="sal-op">Orden de Producción</label>
                  <input
                    id="sal-op"
                    name="salOp"
                    type="text"
                    class="form-control mono"
                    [(ngModel)]="salidaOrdenProduccion"
                    placeholder="OP-2026-105"
                    required
                  />
                </div>
              </div>

              @if (stockInsuficienteSalida()) {
                <div class="alert alert-error" style="margin-bottom: 0;">
                  <span>
                    Stock insuficiente: disponible {{ stockDisponibleSalida() }}, solicitado {{ salidaCantidad() }}.
                  </span>
                </div>
              }

              <button
                type="submit"
                class="btn btn-primary"
                [disabled]="stockInsuficienteSalida() || salidaCantidad() <= 0"
              >
                Confirmar Salida FIFO y Descontar Stock
              </button>
            </form>
          </div>

          <!-- RF-10 (H.U.15): Panel de Sugerencia FIFO en tiempo real -->
          <div class="card">
            <div class="section-head">
              <h2>Sugerencia Automática FIFO (Lote Más Antiguo Primero)</h2>
              <span class="badge badge-info">Criterio PEPS / FIFO</span>
            </div>
            <div class="fifo-box">
              <div class="fifo-box-title">
                <span>Plan de consumo sugerido por fecha de ingreso</span>
                <span class="mono">Disponible: {{ stockDisponibleSalida() }}</span>
              </div>
              @for (plan of planConsumoFIFO(); track plan.lote.id; let idx = $index) {
                <div class="fifo-item">
                  <div>
                    <span class="badge badge-info mono" style="margin-right: 0.4rem;">#{{ idx + 1 }}</span>
                    <strong class="mono">{{ plan.lote.codigoLote }}</strong>
                    <div class="text-muted">
                      Ingreso: {{ plan.lote.fechaIngreso }} · Ubic: {{ plan.lote.ubicacion?.codigo || '-' }}
                      @if (plan.lote.fechaVencimiento) {
                        · Vence: {{ plan.lote.fechaVencimiento }}
                      }
                    </div>
                  </div>
                  <div style="text-align: right;">
                    <div class="mono">Disp: <strong>{{ plan.lote.cantidadDisponible }}</strong></div>
                    @if (plan.aConsumir > 0) {
                      <span class="badge badge-warning mono">Descontar: -{{ plan.aConsumir }}</span>
                    } @else {
                      <span class="text-muted">En reserva</span>
                    }
                  </div>
                </div>
              } @empty {
                <div class="text-muted">No hay lotes disponibles con saldo positivo para este artículo.</div>
              }
            </div>
          </div>
        </div>
      }

      <!-- TAB 3: TRANSFERENCIA ENTRE UBICACIONES (RF-11) -->
      @if (tab() === 'transferencias' && auth.hasPermiso('TRANSFER_CREAR')) {
        <div class="card">
          <div class="section-head">
            <h2>Transferencia de Materiales entre Ubicaciones Internas</h2>
          </div>
          <form (ngSubmit)="ejecutarTransferencia()" class="form-grid">
            <div class="form-field" style="grid-column: span 2;">
              <label for="trf-lote">Lote con Stock Disponible</label>
              <select
                id="trf-lote"
                name="trfLote"
                class="form-control"
                [ngModel]="transferenciaLoteId()"
                (ngModelChange)="alCambiarLote($event)"
              >
                @for (l of lotesDisponibles(); track l.id) {
                  <option [ngValue]="l.id">
                    {{ l.codigoLote }} — {{ l.articulo?.codigoInterno }} ({{ l.articulo?.descripcion }}) · Saldo: {{ l.cantidadDisponible }} en {{ l.ubicacion?.codigo }}
                  </option>
                }
              </select>
            </div>

            <div class="form-field">
              <label>Ubicación de Origen (Actual)</label>
              <input
                type="text"
                class="form-control mono"
                [value]="ubicacionOrigenLabel()"
                disabled
              />
            </div>

            <div class="form-field">
              <label for="trf-dest">Ubicación de Destino</label>
              <select id="trf-dest" name="trfDest" class="form-control" [(ngModel)]="formTransferencia.ubicacionDestinoId">
                @for (ub of ubicacionesDestinoDisponibles(); track ub.id) {
                  <option [ngValue]="ub.id">{{ ub.codigo }} — {{ ub.nombre }}</option>
                }
              </select>
            </div>

            <div class="form-field">
              <label for="trf-cant">Cantidad a Transferir</label>
              <input
                id="trf-cant"
                name="trfCant"
                type="number"
                min="0.01"
                step="0.01"
                class="form-control mono"
                [(ngModel)]="formTransferencia.cantidad"
                required
              />
            </div>

            <div class="form-field">
              <label for="trf-motivo">Motivo de Reubicación</label>
              <input
                id="trf-motivo"
                name="trfMotivo"
                type="text"
                class="form-control"
                [(ngModel)]="formTransferencia.motivo"
                placeholder="Ej. Reubicación a estante principal"
                required
              />
            </div>

            <div class="form-field form-actions-end">
              <button type="submit" class="btn btn-primary" [disabled]="lotesDisponibles().length === 0">
                Registrar Transferencia
              </button>
            </div>
          </form>
        </div>
      }

      <!-- TAB 4: LOTES Y UBICACIONES ACTIVAS (RF-07 + RF-11) -->
      @if (tab() === 'lotes') {
        <div class="card">
          <div class="section-head">
            <h2>Inventario Físico por Lote y Ubicación ({{ lotesDisponibles().length }} lotes con saldo)</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Lote</th>
                  <th>Artículo</th>
                  <th>Ubicación Física</th>
                  <th>Ingreso / Venc.</th>
                  <th>Saldo</th>
                  <th>Estado</th>
                </tr>
              </thead>
              <tbody>
                @for (l of store.lotes(); track l.id) {
                  <tr>
                    <td class="mono"><strong>{{ l.codigoLote }}</strong></td>
                    <td>
                      <strong class="mono">{{ l.articulo?.codigoInterno }}</strong>
                      <div class="text-muted">{{ l.articulo?.descripcion }}</div>
                    </td>
                    <td>
                      <span class="badge badge-info mono">{{ l.ubicacion?.codigo }}</span>
                      <div class="text-muted">{{ l.ubicacion?.nombre }}</div>
                    </td>
                    <td class="mono">
                      <div>Ing: {{ l.fechaIngreso }}</div>
                      <div class="text-muted">Venc: {{ l.fechaVencimiento || '-' }}</div>
                    </td>
                    <td class="mono"><strong>{{ l.cantidadDisponible }}</strong></td>
                    <td>
                      @if (l.cantidadDisponible > 0) {
                        <span class="badge badge-success">DISPONIBLE</span>
                      } @else {
                        <span class="badge badge-danger">AGOTADO</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB 5: KARDEX CRONOLOGICO POR ARTICULO (RF-12) -->
      @if (tab() === 'kardex' && auth.hasPermiso('KARDEX_VER')) {
        <div class="card">
          <div class="section-head">
            <h2>Kardex Cronológico de Movimientos ({{ kardexFiltrado().length }} registros)</h2>
            <div class="filter-bar">
              <select
                id="kdx-art"
                class="form-control"
                style="min-width: 200px;"
                [ngModel]="kardexArticuloId()"
                (ngModelChange)="kardexArticuloId.set(+$event)"
              >
                <option [ngValue]="0">Todos los artículos</option>
                @for (a of store.articulos(); track a.idArticulo) {
                  <option [ngValue]="a.idArticulo">{{ a.codigoInterno }} — {{ a.descripcion }}</option>
                }
              </select>

              <select
                id="kdx-tipo"
                class="form-control"
                style="min-width: 145px;"
                [ngModel]="kardexTipo()"
                (ngModelChange)="kardexTipo.set($event)"
              >
                <option value="TODOS">Todos los tipos</option>
                <option value="INGRESO">INGRESO</option>
                <option value="SALIDA">SALIDA</option>
                <option value="TRANSFERENCIA">TRANSFERENCIA</option>
                <option value="AJUSTE">AJUSTES</option>
              </select>

              <input
                type="date"
                class="form-control mono"
                style="min-width: 135px;"
                [ngModel]="kardexDesde()"
                (ngModelChange)="kardexDesde.set($event)"
                title="Desde"
              />
              <input
                type="date"
                class="form-control mono"
                style="min-width: 135px;"
                [ngModel]="kardexHasta()"
                (ngModelChange)="kardexHasta.set($event)"
                title="Hasta"
              />

              <button
                type="button"
                class="btn btn-sm btn-secondary"
                (click)="kardexAscendente.set(!kardexAscendente())"
              >
                Orden: {{ kardexAscendente() ? 'Cronológico ↑' : 'Más recientes ↓' }}
              </button>
            </div>
          </div>

          <div class="table-wrap">
            <table class="data-table compact">
              <thead>
                <tr>
                  <th>Fecha / Hora</th>
                  <th>Tipo</th>
                  <th>Referencia</th>
                  <th>Artículo</th>
                  <th>Cant.</th>
                  <th>Saldo</th>
                  <th>Usuario</th>
                </tr>
              </thead>
              <tbody>
                @for (k of kardexFiltrado(); track k.idKardex) {
                  <tr>
                    <td class="mono">
                      <div>{{ k.fechaMovimiento | date:'dd/MM/yy HH:mm' }}</div>
                      <div class="text-muted">#{{ k.idKardex }}</div>
                    </td>
                    <td>
                      <span
                        class="badge"
                        [class.badge-success]="k.tipoMovimiento === 'INGRESO' || k.tipoMovimiento === 'AJUSTE_INGRESO'"
                        [class.badge-warning]="k.tipoMovimiento === 'SALIDA' || k.tipoMovimiento === 'AJUSTE_SALIDA'"
                        [class.badge-info]="k.tipoMovimiento === 'TRANSFERENCIA'"
                      >
                        {{ k.tipoMovimiento }}
                      </span>
                    </td>
                    <td class="mono cell-wrap">{{ k.referenciaDocumento }}</td>
                    <td class="cell-wrap">
                      <strong class="mono">{{ k.articulo?.codigoInterno }}</strong>
                      <div class="text-muted">{{ k.articulo?.descripcion }}</div>
                    </td>
                    <td class="mono"><strong>{{ k.cantidad }}</strong></td>
                    <td class="mono"><strong>{{ k.saldoResultante }}</strong></td>
                    <td class="mono">{{ k.usuario?.username }}</td>
                  </tr>
                } @empty {
                  <tr>
                    <td colspan="7" class="text-muted" style="text-align: center; padding: 1.5rem;">
                      No hay movimientos en Kardex para los filtros aplicados.
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }
    </div>
  `
})
export class AlmacenComponent {
  readonly tab = signal<'ingresos' | 'salidas' | 'transferencias' | 'lotes' | 'kardex'>('ingresos');

  private hoyLocalISO(): string {
    const d = new Date();
    const y = d.getFullYear();
    const m = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${y}-${m}-${day}`;
  }

  // RF-07: Cabecera + lista de ítems para ingreso multi-artículo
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

  // RF-10: Salida FIFO con sugerencia en vivo
  readonly salidaArticuloId = signal<number>(0);
  readonly salidaCantidad = signal<number>(5);
  salidaOrdenProduccion = 'OP-2026-105';
  readonly lotesFifoSugeridos = signal<Lote[]>([]);

  readonly stockDisponibleSalida = computed(() => {
    const sumaLotes = this.lotesFifoSugeridos().reduce((acc, l) => acc + Number(l.cantidadDisponible || 0), 0);
    const art = this.store.articulos().find((a) => a.idArticulo === this.salidaArticuloId());
    return Math.max(sumaLotes, Number(art?.stockActual || 0));
  });

  readonly stockInsuficienteSalida = computed(
    () => this.salidaCantidad() > this.stockDisponibleSalida()
  );

  readonly planConsumoFIFO = computed(() => {
    let restante = Math.max(0, Number(this.salidaCantidad() || 0));
    return this.lotesFifoSugeridos().map((lote) => {
      const disp = Number(lote.cantidadDisponible || 0);
      const aConsumir = Math.min(disp, restante);
      restante = Math.max(0, restante - aConsumir);
      return { lote, aConsumir };
    });
  });

  // RF-11: Transferencias
  readonly transferenciaLoteId = signal<number>(0);
  formTransferencia = {
    ubicacionOrigenId: 0,
    ubicacionDestinoId: 0,
    cantidad: 5,
    motivo: 'Reubicación operativa de estantería'
  };

  readonly lotesDisponibles = computed(() =>
    this.store.lotes().filter((l) => Number(l.cantidadDisponible) > 0)
  );

  readonly ubicacionOrigenLabel = computed(() => {
    const lote = this.lotesDisponibles().find((l) => l.id === this.transferenciaLoteId());
    return lote?.ubicacion ? `${lote.ubicacion.codigo} — ${lote.ubicacion.nombre}` : 'Seleccione un lote';
  });

  readonly ubicacionesDestinoDisponibles = computed(() => {
    const lote = this.lotesDisponibles().find((l) => l.id === this.transferenciaLoteId());
    const origenId = lote?.ubicacion?.id;
    return this.store.ubicaciones().filter((u) => u.id !== origenId);
  });

  // RF-12: Filtros de Kardex
  readonly kardexArticuloId = signal<number>(0);
  readonly kardexTipo = signal<string>('TODOS');
  readonly kardexDesde = signal<string>('');
  readonly kardexHasta = signal<string>('');
  readonly kardexAscendente = signal<boolean>(true);

  readonly kardexFiltrado = computed(() => {
    const artId = this.kardexArticuloId();
    const tipo = this.kardexTipo();
    const desde = this.kardexDesde();
    const hasta = this.kardexHasta();
    const asc = this.kardexAscendente();

    const lista = this.store.kardex().filter((k) => {
      const okArt = !artId || k.articulo?.idArticulo === artId;
      const okTipo =
        tipo === 'TODOS' ||
        (k.tipoMovimiento || '').toUpperCase().includes(tipo.toUpperCase());
      const fechaSolo = (k.fechaMovimiento || '').slice(0, 10);
      const okDesde = !desde || fechaSolo >= desde;
      const okHasta = !hasta || fechaSolo <= hasta;
      return okArt && okTipo && okDesde && okHasta;
    });

    return [...lista].sort((a, b) => {
      const cmp = (a.fechaMovimiento || '').localeCompare(b.fechaMovimiento || '') || a.idKardex - b.idKardex;
      return asc ? cmp : -cmp;
    });
  });

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private api: ApiService
  ) {
    // Seleccionar primera pestaña disponible según permisos del rol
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

    effect(() => {
      const arts = this.store.articulos();
      const ubs = this.store.ubicaciones();
      const provs = this.store.proveedores();
      const lotes = this.lotesDisponibles();

      if (arts.length > 0) {
        if (!this.itemIngreso.articuloId) this.itemIngreso.articuloId = arts[0].idArticulo!;
        if (!this.salidaArticuloId()) {
          this.salidaArticuloId.set(arts[0].idArticulo!);
          this.cargarSugerenciaFIFO(arts[0].idArticulo!);
        }
      }
      if (ubs.length > 0 && !this.itemIngreso.ubicacionId) {
        this.itemIngreso.ubicacionId = ubs[0].id!;
      }
      if (provs.length > 0 && !this.cabeceraIngreso.proveedorId) {
        this.cabeceraIngreso.proveedorId = provs[0].idProveedor!;
      }
      if (lotes.length > 0 && !lotes.some((l) => l.id === this.transferenciaLoteId())) {
        this.alCambiarLote(lotes[0].id);
      }
    });
  }

  // ==================== INGRESOS (RF-07) ====================
  agregarItemIngreso(): void {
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
        ubicacionLabel: `${ub.codigo}`
      }
    ]);
    this.itemIngreso.codigoLote = '';
  }

  quitarItemIngreso(index: number): void {
    this.itemsIngreso.update((prev) => prev.filter((_, i) => i !== index));
  }

  confirmarIngreso(): void {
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

    // Si ya hay ítems en la lista y además el usuario escribió otro lote pendiente, incluirlo automáticamente
    if (this.itemsIngreso().length > 0 && this.itemIngreso.codigoLote.trim()) {
      this.agregarItemIngreso();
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
      this.api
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
            if (this.salidaArticuloId()) this.cargarSugerenciaFIFO(this.salidaArticuloId());
          },
          error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar ingreso'))
        });
      return;
    }

    this.api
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
          if (this.salidaArticuloId()) this.cargarSugerenciaFIFO(this.salidaArticuloId());
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar ingreso'))
      });
  }

  // ==================== SALIDAS FIFO (RF-10) ====================
  alCambiarArticuloSalida(artId: number): void {
    this.salidaArticuloId.set(Number(artId));
    this.cargarSugerenciaFIFO(Number(artId));
  }

  private cargarSugerenciaFIFO(articuloId: number): void {
    if (!articuloId) return;
    this.api.sugerirLotesFIFO(articuloId).subscribe({
      next: (lotes) => this.lotesFifoSugeridos.set(lotes),
      error: () => {
        const local = this.store
          .lotes()
          .filter((l) => (l.articulo?.idArticulo ?? l.articuloId) === articuloId && l.cantidadDisponible > 0)
          .sort((a, b) => a.fechaIngreso.localeCompare(b.fechaIngreso) || a.id - b.id);
        this.lotesFifoSugeridos.set(local);
      }
    });
  }

  ejecutarSalidaFIFO(): void {
    this.store.limpiarMensajes();
    const artId = this.salidaArticuloId();
    this.api
      .registrarSalidaFIFO({
        articuloId: artId,
        cantidadRequerida: Number(this.salidaCantidad()),
        ordenProduccion: this.salidaOrdenProduccion.trim()
      })
      .subscribe({
        next: (movs) => {
          const lotesDesc = movs.map((m) => `${m.codigoLote} (-${m.cantidad})`).join(', ');
          this.store.notificarExito(
            `Salida FIFO atendida para ${this.salidaOrdenProduccion}: ${lotesDesc}. Stock actualizado.`
          );
          this.store.cargarDatos();
          this.cargarSugerenciaFIFO(artId);
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al procesar salida FIFO'))
      });
  }

  // ==================== TRANSFERENCIAS (RF-11) ====================
  alCambiarLote(loteId: number): void {
    this.transferenciaLoteId.set(Number(loteId));
    const lote = this.lotesDisponibles().find((l) => l.id === Number(loteId));
    if (lote?.ubicacion?.id) {
      this.formTransferencia.ubicacionOrigenId = lote.ubicacion.id;
      const destinos = this.store.ubicaciones().filter((u) => u.id !== lote.ubicacion!.id);
      if (destinos.length > 0) {
        this.formTransferencia.ubicacionDestinoId = destinos[0].id!;
      }
      this.formTransferencia.cantidad = Math.min(this.formTransferencia.cantidad || 1, lote.cantidadDisponible);
    }
  }

  ejecutarTransferencia(): void {
    this.store.limpiarMensajes();
    this.api
      .registrarTransferencia({
        loteId: this.transferenciaLoteId(),
        ubicacionOrigenId: Number(this.formTransferencia.ubicacionOrigenId),
        ubicacionDestinoId: Number(this.formTransferencia.ubicacionDestinoId),
        cantidad: Number(this.formTransferencia.cantidad),
        motivo: this.formTransferencia.motivo.trim()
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
