import { Component, effect } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { Usuario, UsuarioUpdatePayload } from '../../../models';
import { AuthService } from '../../../services/auth.service';
import { SeguridadService } from '../../../services/seguridad.service';
import { StoreService } from '../../../services/store.service';

@Component({
  selector: 'app-usuarios-panel',
  standalone: true,
  imports: [CommonModule, FormsModule],
  templateUrl: './usuarios-panel.component.html'
})
export class UsuariosPanelComponent {
  editandoUsuarioId: number | null = null;
  formUsuario = {
    username: '',
    password: '',
    nombreCompleto: '',
    email: '',
    rolId: 0,
    activo: true
  };

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private seguridadApi: SeguridadService
  ) {
    effect(() => {
      const roles = this.store.roles();
      if (!this.formUsuario.rolId && roles.length > 0) {
        this.formUsuario.rolId = (roles[0].id ?? roles[0].idRol)!;
      }
    });
  }

  guardar(): void {
    this.store.limpiarMensajes();
    if (!this.formUsuario.rolId) {
      this.store.notificarError('Debe seleccionar un rol para el usuario.');
      return;
    }

    if (this.editandoUsuarioId) {
      const payload: UsuarioUpdatePayload = {
        nombreCompleto: this.formUsuario.nombreCompleto.trim(),
        email: this.formUsuario.email.trim(),
        activo: this.formUsuario.activo,
        rolesIds: [Number(this.formUsuario.rolId)]
      };
      if (this.formUsuario.password.trim().length > 0) {
        payload.password = this.formUsuario.password;
      }

      this.seguridadApi.actualizarUsuario(this.editandoUsuarioId, payload).subscribe({
        next: (u) => {
          this.store.notificarExito(`Usuario "${u.username}" actualizado correctamente.`);
          this.cancelarEdicion();
          this.store.cargarDatos();
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al actualizar usuario'))
      });
      return;
    }

    this.seguridadApi
      .crearUsuario({
        username: this.formUsuario.username.trim(),
        password: this.formUsuario.password,
        nombreCompleto: this.formUsuario.nombreCompleto.trim(),
        email: this.formUsuario.email.trim(),
        rolesIds: [Number(this.formUsuario.rolId)]
      })
      .subscribe({
        next: (u) => {
          this.store.notificarExito(`Usuario "${u.username}" creado exitosamente.`);
          this.cancelarEdicion();
          this.store.cargarDatos();
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar usuario'))
      });
  }

  prepararEdicion(u: Usuario): void {
    this.editandoUsuarioId = (u.id ?? u.idUsuario)!;
    const rolNombre = u.roles?.[0] ? (typeof u.roles[0] === 'string' ? u.roles[0] : u.roles[0].nombre) : '';
    const rolEncontrado = this.store.roles().find((r) => r.nombre === rolNombre);
    this.formUsuario = {
      username: u.username,
      password: '',
      nombreCompleto: u.nombreCompleto,
      email: u.email || '',
      rolId: (rolEncontrado?.id ?? rolEncontrado?.idRol ?? this.store.roles()[0]?.id ?? 0) as number,
      activo: u.activo
    };
  }

  cancelarEdicion(): void {
    this.editandoUsuarioId = null;
    this.formUsuario = {
      username: '',
      password: '',
      nombreCompleto: '',
      email: '',
      rolId: (this.store.roles()[0]?.id ?? this.store.roles()[0]?.idRol ?? 0) as number,
      activo: true
    };
  }

  alternarEstado(u: Usuario): void {
    this.store.limpiarMensajes();
    this.seguridadApi.cambiarEstadoUsuario((u.id ?? u.idUsuario)!, !u.activo).subscribe({
      next: (actualizado) => {
        this.store.notificarExito(
          `Estado de ${actualizado.username} actualizado a ${actualizado.activo ? 'ACTIVO' : 'INACTIVO'}.`
        );
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'No se pudo cambiar el estado'))
    });
  }
}
