import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Categoria, Ubicacion, UnidadMedida } from '../../models';
import { CatalogoService } from '../../services/catalogo.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-catalogos',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './catalogos.component.html'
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
    private catalogoApi: CatalogoService
  ) {}

  guardarCategoria(): void {
    this.store.limpiarMensajes();
    const nombre = this.formCatNombre.trim();
    if (!nombre) return;

    const obs = this.editandoCatId
      ? this.catalogoApi.actualizarCategoria(this.editandoCatId, { nombre })
      : this.catalogoApi.crearCategoria({ nombre });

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
    this.catalogoApi.eliminarCategoria(c.idCategoria!).subscribe({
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

  guardarUnidad(): void {
    this.store.limpiarMensajes();
    const payload = {
      nombre: this.formUni.nombre.trim(),
      abreviatura: this.formUni.abreviatura.trim().toUpperCase()
    };
    if (!payload.nombre || !payload.abreviatura) return;

    const obs = this.editandoUniId
      ? this.catalogoApi.actualizarUnidad(this.editandoUniId, payload)
      : this.catalogoApi.crearUnidad(payload);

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
    this.catalogoApi.eliminarUnidad((u.idUnidad ?? u.idUnidadMedida)!).subscribe({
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
      ? this.catalogoApi.actualizarUbicacion(this.editandoUbicId, payload)
      : this.catalogoApi.crearUbicacion(payload);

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
    this.catalogoApi.eliminarUbicacion(ub.id!).subscribe({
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
