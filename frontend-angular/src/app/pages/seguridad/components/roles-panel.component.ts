import { Component, computed, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Permiso, Rol } from '../../../models';
import { SeguridadService } from '../../../services/seguridad.service';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-roles-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './roles-panel.component.html'
})
export class RolesPanelComponent {
  readonly permisosSeleccionados = signal<Set<number>>(new Set());

  readonly permisosPorModulo = computed(() => {
    const mapa = new Map<string, Permiso[]>();
    for (const p of this.store.permisos()) {
      const lista = mapa.get(p.modulo) ?? [];
      lista.push(p);
      mapa.set(p.modulo, lista);
    }
    return Array.from(mapa.entries()).map(([modulo, permisos]) => ({ modulo, permisos }));
  });

  editandoRolId: number | null = null;
  editandoRolNombre: string | null = null;
  formRol = { nombre: '', descripcion: '' };

  constructor(
    public store: StoreService,
    private seguridadApi: SeguridadService
  ) {}

  alternarPermiso(permisoId: number): void {
    const copia = new Set(this.permisosSeleccionados());
    if (copia.has(permisoId)) {
      copia.delete(permisoId);
    } else {
      copia.add(permisoId);
    }
    this.permisosSeleccionados.set(copia);
  }

  seleccionarTodos(): void {
    this.permisosSeleccionados.set(new Set(this.store.permisos().map((p) => (p.id ?? p.idPermiso)!)));
  }

  limpiarSeleccion(): void {
    this.permisosSeleccionados.set(new Set());
  }

  guardar(): void {
    this.store.limpiarMensajes();
    const permisosIds = Array.from(this.permisosSeleccionados());
    if (permisosIds.length === 0) {
      this.store.notificarError('Debe seleccionar al menos un permiso para el rol.');
      return;
    }

    const payload = {
      nombre: this.formRol.nombre.trim(),
      descripcion: this.formRol.descripcion.trim(),
      permisosIds
    };

    const obs = this.editandoRolId
      ? this.seguridadApi.actualizarRol(this.editandoRolId, payload)
      : this.seguridadApi.crearRol(payload);

    obs.subscribe({
      next: (r) => {
        this.store.notificarExito(
          this.editandoRolId ? `Rol "${r.nombre}" actualizado correctamente.` : `Rol "${r.nombre}" creado exitosamente.`
        );
        this.cancelarEdicion();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar el rol'))
    });
  }

  prepararEdicion(r: Rol): void {
    this.editandoRolId = (r.id ?? r.idRol)!;
    this.editandoRolNombre = r.nombre;
    this.formRol = {
      nombre: r.nombre,
      descripcion: r.descripcion || ''
    };
    const codigosRol = new Set((r.permisos ?? []).map((p) => (typeof p === 'string' ? p : p.codigo)));
    const ids = this.store
      .permisos()
      .filter((p) => codigosRol.has(p.codigo))
      .map((p) => (p.id ?? p.idPermiso)!);
    this.permisosSeleccionados.set(new Set(ids));
  }

  cancelarEdicion(): void {
    this.editandoRolId = null;
    this.editandoRolNombre = null;
    this.formRol = { nombre: '', descripcion: '' };
    this.permisosSeleccionados.set(new Set());
  }

  eliminar(r: Rol): void {
    if (!this.store.confirmarEliminacion(`el rol "${r.nombre}"`)) return;
    this.store.limpiarMensajes();
    this.seguridadApi.eliminarRol((r.id ?? r.idRol)!).subscribe({
      next: () => {
        this.store.notificarExito(`Rol "${r.nombre}" eliminado correctamente.`);
        this.store.cargarDatos();
      },
      error: (err) =>
        this.store.notificarError(
          this.store.extraerError(err, 'No se puede eliminar un rol que tiene usuarios asignados.')
        )
    });
  }
}
