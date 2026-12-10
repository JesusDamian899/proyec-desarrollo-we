import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { StoreService } from '../../services/store.service';
import { Categoria, Ubicacion, UnidadMedida } from '../../models/inventario.models';

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-stack">
      <div class="tab-bar">
        <button
          type="button"
          class="tab-btn"
          [class.active]="tab() === 'categorias'"
          (click)="tab.set('categorias')"
        >
          Categorías de Materiales ({{ store.categorias().length }})
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="tab() === 'unidades'"
          (click)="tab.set('unidades')"
        >
          Unidades de Medida ({{ store.unidades().length }})
        </button>
        <button
          type="button"
          class="tab-btn"
          [class.active]="tab() === 'ubicaciones'"
          (click)="tab.set('ubicaciones')"
        >
          Ubicaciones Físicas ({{ store.ubicaciones().length }})
        </button>
      </div>

      <!-- CATEGORIAS -->
      @if (tab() === 'categorias') {
        <div class="card">
          <div class="section-head">
            <h2>{{ editandoCatId ? 'Editar Categoría #' + editandoCatId : 'Registrar Categoría de Materiales' }}</h2>
            @if (editandoCatId) {
              <button type="button" class="btn btn-sm btn-secondary" (click)="cancelarCat()">Cancelar Edición</button>
            }
          </div>
          <form (ngSubmit)="guardarCategoria()" class="inline-form">
            <input
              name="catNombre"
              type="text"
              class="form-control"
              [(ngModel)]="formCatNombre"
              placeholder="Ej. Aceros y Perfiles, Componentes Electrónicos, Cables..."
              required
            />
            <button type="submit" class="btn btn-primary">
              {{ editandoCatId ? 'Actualizar Categoría' : 'Agregar Categoría' }}
            </button>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Nombre de Categoría</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (c of store.categorias(); track c.idCategoria) {
                  <tr>
                    <td class="mono">#{{ c.idCategoria }}</td>
                    <td><strong>{{ c.nombre }}</strong></td>
                    <td class="actions-cell">
                      <button type="button" class="btn btn-sm btn-secondary" (click)="editarCat(c)">Editar</button>
                      <button type="button" class="btn btn-sm btn-danger" (click)="eliminarCat(c)">Eliminar</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- UNIDADES DE MEDIDA -->
      @if (tab() === 'unidades') {
        <div class="card">
          <div class="section-head">
            <h2>{{ editandoUniId ? 'Editar Unidad #' + editandoUniId : 'Registrar Unidad de Medida' }}</h2>
            @if (editandoUniId) {
              <button type="button" class="btn btn-sm btn-secondary" (click)="cancelarUni()">Cancelar Edición</button>
            }
          </div>
          <form (ngSubmit)="guardarUnidad()" class="form-grid" style="margin-bottom: 1rem;">
            <div class="form-field">
              <label for="uni-nombre">Nombre</label>
              <input
                id="uni-nombre"
                name="uniNombre"
                type="text"
                class="form-control"
                [(ngModel)]="formUni.nombre"
                placeholder="Ej. Caja, Rollo, Metro"
                required
              />
            </div>
            <div class="form-field">
              <label for="uni-abrev">Abreviatura (Única)</label>
              <input
                id="uni-abrev"
                name="uniAbrev"
                type="text"
                maxlength="10"
                class="form-control mono"
                [(ngModel)]="formUni.abreviatura"
                placeholder="Ej. CJ, RLL, M"
                required
              />
            </div>
            <div class="form-field form-actions-end">
              <button type="submit" class="btn btn-primary">
                {{ editandoUniId ? 'Actualizar Unidad' : 'Registrar Unidad' }}
              </button>
            </div>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Unidad de Medida</th>
                  <th>Abreviatura</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (u of store.unidades(); track u.idUnidad) {
                  <tr>
                    <td class="mono">#{{ u.idUnidad }}</td>
                    <td><strong>{{ u.nombre }}</strong></td>
                    <td class="mono"><span class="badge badge-info">{{ u.abreviatura }}</span></td>
                    <td class="actions-cell">
                      <button type="button" class="btn btn-sm btn-secondary" (click)="editarUni(u)">Editar</button>
                      <button type="button" class="btn btn-sm btn-danger" (click)="eliminarUni(u)">Eliminar</button>
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- UBICACIONES -->
      @if (tab() === 'ubicaciones') {
        <div class="card">
          <div class="section-head">
            <h2>{{ editandoUbicId ? 'Editar Ubicación #' + editandoUbicId : 'Registrar Ubicación Física del Almacén' }}</h2>
            @if (editandoUbicId) {
              <button type="button" class="btn btn-sm btn-secondary" (click)="cancelarUbic()">Cancelar Edición</button>
            }
          </div>
          <form (ngSubmit)="guardarUbicacion()" class="form-grid" style="margin-bottom: 1rem;">
            <div class="form-field">
              <label for="ubic-cod">Código (Único)</label>
              <input
                id="ubic-cod"
                name="ubicCodigo"
                type="text"
                maxlength="50"
                class="form-control mono"
                [(ngModel)]="formUbic.codigo"
                placeholder="Ej. ALM-C1"
                required
              />
            </div>
            <div class="form-field">
              <label for="ubic-tipo">Tipo de Zona</label>
              <select id="ubic-tipo" name="ubicTipo" class="form-control" [(ngModel)]="formUbic.tipo">
                <option value="ESTANTERIA">ESTANTERIA</option>
                <option value="RECEPCION">RECEPCION</option>
                <option value="PRODUCCION">PRODUCCION</option>
                <option value="DESPACHO">DESPACHO</option>
              </select>
            </div>
            <div class="form-field">
              <label for="ubic-nombre">Descripción de la Ubicación</label>
              <input
                id="ubic-nombre"
                name="ubicNombre"
                type="text"
                maxlength="100"
                class="form-control"
                [(ngModel)]="formUbic.nombre"
                placeholder="Ej. Almacén Principal - Estante C1"
                required
              />
            </div>
            <div class="form-field form-actions-end">
              <button type="submit" class="btn btn-primary">
                {{ editandoUbicId ? 'Actualizar Ubicación' : 'Registrar Ubicación' }}
              </button>
            </div>
          </form>

          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Código</th>
                  <th>Descripción de Ubicación</th>
                  <th>Tipo</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (ub of store.ubicaciones(); track ub.id) {
                  <tr>
                    <td class="mono"><strong>{{ ub.codigo }}</strong></td>
                    <td>{{ ub.nombre }}</td>
                    <td><span class="badge badge-info">{{ ub.tipo }}</span></td>
                    <td class="actions-cell">
                      <button type="button" class="btn btn-sm btn-secondary" (click)="editarUbic(ub)">Editar</button>
                      <button type="button" class="btn btn-sm btn-danger" (click)="eliminarUbic(ub)">Eliminar</button>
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
export class CatalogosComponent {
  readonly tab = signal<'categorias' | 'unidades' | 'ubicaciones'>('categorias');

  editandoCatId: number | null = null;
  formCatNombre = '';

  editandoUniId: number | null = null;
  formUni = { nombre: '', abreviatura: '' };

  editandoUbicId: number | null = null;
  formUbic = { codigo: '', nombre: '', tipo: 'ESTANTERIA' };

  constructor(
    public store: StoreService,
    private api: ApiService
  ) {}

  // Categorias
  guardarCategoria(): void {
    this.store.limpiarMensajes();
    const nombre = this.formCatNombre.trim();
    if (!nombre) return;

    const obs = this.editandoCatId
      ? this.api.actualizarCategoria(this.editandoCatId, { nombre })
      : this.api.crearCategoria({ nombre });

    obs.subscribe({
      next: () => {
        this.store.notificarExito(
          this.editandoCatId ? 'Categoría actualizada.' : 'Categoría registrada exitosamente.'
        );
        this.cancelarCat();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar categoría'))
    });
  }

  editarCat(c: Categoria): void {
    this.editandoCatId = c.idCategoria!;
    this.formCatNombre = c.nombre;
  }

  cancelarCat(): void {
    this.editandoCatId = null;
    this.formCatNombre = '';
  }

  eliminarCat(c: Categoria): void {
    if (!this.store.confirmarEliminacion(`la categoría "${c.nombre}"`)) return;
    this.store.limpiarMensajes();
    this.api.eliminarCategoria(c.idCategoria!).subscribe({
      next: () => {
        this.store.notificarExito('Categoría eliminada.');
        this.store.cargarDatos();
      },
      error: (err) =>
        this.store.notificarError(
          this.store.extraerError(err, 'No se puede eliminar una categoría con artículos asociados.')
        )
    });
  }

  // Unidades
  guardarUnidad(): void {
    this.store.limpiarMensajes();
    const payload = {
      nombre: this.formUni.nombre.trim(),
      abreviatura: this.formUni.abreviatura.trim().toUpperCase()
    };
    if (!payload.nombre || !payload.abreviatura) return;

    const obs = this.editandoUniId
      ? this.api.actualizarUnidad(this.editandoUniId, payload)
      : this.api.crearUnidad(payload);

    obs.subscribe({
      next: () => {
        this.store.notificarExito(
          this.editandoUniId ? 'Unidad de medida actualizada.' : 'Unidad de medida creada.'
        );
        this.cancelarUni();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar unidad'))
    });
  }

  editarUni(u: UnidadMedida): void {
    this.editandoUniId = (u.idUnidad ?? u.idUnidadMedida)!;
    this.formUni = { nombre: u.nombre, abreviatura: u.abreviatura };
  }

  cancelarUni(): void {
    this.editandoUniId = null;
    this.formUni = { nombre: '', abreviatura: '' };
  }

  eliminarUni(u: UnidadMedida): void {
    if (!this.store.confirmarEliminacion(`la unidad "${u.nombre} (${u.abreviatura})"`)) return;
    this.store.limpiarMensajes();
    this.api.eliminarUnidad((u.idUnidad ?? u.idUnidadMedida)!).subscribe({
      next: () => {
        this.store.notificarExito('Unidad de medida eliminada.');
        this.store.cargarDatos();
      },
      error: (err) =>
        this.store.notificarError(
          this.store.extraerError(err, 'No se puede eliminar una unidad en uso por artículos.')
        )
    });
  }

  // Ubicaciones
  guardarUbicacion(): void {
    this.store.limpiarMensajes();
    const payload = {
      codigo: this.formUbic.codigo.trim().toUpperCase(),
      nombre: this.formUbic.nombre.trim(),
      tipo: this.formUbic.tipo.trim().toUpperCase(),
      activo: true
    };
    if (!payload.codigo || !payload.nombre) return;

    const obs = this.editandoUbicId
      ? this.api.actualizarUbicacion(this.editandoUbicId, payload)
      : this.api.crearUbicacion(payload);

    obs.subscribe({
      next: () => {
        this.store.notificarExito(
          this.editandoUbicId ? 'Ubicación actualizada.' : 'Ubicación registrada exitosamente.'
        );
        this.cancelarUbic();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar ubicación'))
    });
  }

  editarUbic(ub: Ubicacion): void {
    this.editandoUbicId = ub.id!;
    this.formUbic = { codigo: ub.codigo, nombre: ub.nombre, tipo: ub.tipo };
  }

  cancelarUbic(): void {
    this.editandoUbicId = null;
    this.formUbic = { codigo: '', nombre: '', tipo: 'ESTANTERIA' };
  }

  eliminarUbic(ub: Ubicacion): void {
    if (!this.store.confirmarEliminacion(`la ubicación "${ub.codigo} — ${ub.nombre}"`)) return;
    this.store.limpiarMensajes();
    this.api.eliminarUbicacion(ub.id!).subscribe({
      next: () => {
        this.store.notificarExito('Ubicación eliminada.');
        this.store.cargarDatos();
      },
      error: (err) =>
        this.store.notificarError(
          this.store.extraerError(err, 'No se puede eliminar una ubicación con stock o lotes.')
        )
    });
  }
}
