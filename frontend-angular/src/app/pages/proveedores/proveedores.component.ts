import { Component } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Proveedor } from '../../models';
import { CatalogoService } from '../../services/catalogo.service';
import { StoreService } from '../../services/store.service';

@Component({
  selector: 'app-proveedores',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './proveedores.component.html'
})
export class ProveedoresComponent {
  editandoId: number | null = null;
  form = { ruc: '', razonSocial: '', contacto: '' };

  constructor(
    public store: StoreService,
    private catalogoApi: CatalogoService
  ) {}

  guardar(): void {
    this.store.limpiarMensajes();
    const payload = {
      ruc: this.form.ruc.trim(),
      razonSocial: this.form.razonSocial.trim(),
      contacto: this.form.contacto.trim()
    };

    const obs = this.editandoId
      ? this.catalogoApi.actualizarProveedor(this.editandoId, payload)
      : this.catalogoApi.crearProveedor(payload);

    obs.subscribe({
      next: () => {
        this.store.notificarExito(
          this.editandoId ? 'Proveedor actualizado.' : 'Proveedor registrado exitosamente.'
        );
        this.cancelar();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar proveedor'))
    });
  }

  editar(p: Proveedor): void {
    this.editandoId = p.idProveedor!;
    this.form = { ruc: p.ruc, razonSocial: p.razonSocial, contacto: p.contacto };
  }

  cancelar(): void {
    this.editandoId = null;
    this.form = { ruc: '', razonSocial: '', contacto: '' };
  }

  eliminar(p: Proveedor): void {
    if (!this.store.confirmarEliminacion(`al proveedor "${p.razonSocial}" (RUC ${p.ruc})`)) return;
    this.store.limpiarMensajes();
    this.catalogoApi.eliminarProveedor(p.idProveedor!).subscribe({
      next: () => {
        this.store.notificarExito('Proveedor eliminado.');
        this.store.cargarDatos();
      },
      error: (err) =>
        this.store.notificarError(
          this.store.extraerError(err, 'No se puede eliminar un proveedor con ingresos registrados.')
        )
    });
  }
}
