import { Component, computed, effect, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormsModule } from '@angular/forms';
import { ApiService } from '../../services/api.service';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { Permiso, Rol, Usuario } from '../../models/inventario.models';

@Component({
  selector: 'app-seguridad',
  standalone: true,
  imports: [CommonModule, FormsModule],
  template: `
    <div class="page-stack">
      <div class="tab-bar">
        @if (auth.hasPermiso('USUARIO_GESTIONAR')) {
          <button
            type="button"
            class="tab-btn"
            [class.active]="tabActiva() === 'usuarios'"
            (click)="tabActiva.set('usuarios')"
          >
            Gestión de Usuarios ({{ store.usuarios().length }})
          </button>
        }
        @if (auth.hasPermiso('ROL_GESTIONAR')) {
          <button
            type="button"
            class="tab-btn"
            [class.active]="tabActiva() === 'roles'"
            (click)="tabActiva.set('roles')"
          >
            Gestión de Roles y Permisos ({{ store.roles().length }})
          </button>
        }
      </div>

      <!-- TAB USUARIOS (RF-03) -->
      @if (tabActiva() === 'usuarios' && auth.hasPermiso('USUARIO_GESTIONAR')) {
        <div class="card">
          <div class="section-head">
            <h2>
              {{ editandoUsuarioId ? 'Modificar Usuario #' + editandoUsuarioId + ' (@' + formUsuario.username + ')' : 'Registrar Nuevo Usuario Corporativo' }}
            </h2>
            @if (editandoUsuarioId) {
              <button type="button" class="btn btn-sm btn-secondary" (click)="cancelarEdicionUsuario()">
                Cancelar Edición
              </button>
            }
          </div>

          <form (ngSubmit)="guardarUsuario()" class="form-grid">
            <div class="form-field">
              <label for="usr-username">Username</label>
              <input
                id="usr-username"
                name="username"
                type="text"
                class="form-control mono"
                [(ngModel)]="formUsuario.username"
                [disabled]="!!editandoUsuarioId"
                placeholder="ej. supervisor.planta"
                required
              />
            </div>

            <div class="form-field">
              <label for="usr-pass">
                {{ editandoUsuarioId ? 'Nueva Contraseña (opcional)' : 'Contraseña' }}
              </label>
              <input
                id="usr-pass"
                name="password"
                type="password"
                [minlength]="editandoUsuarioId ? 0 : 8"
                class="form-control"
                [(ngModel)]="formUsuario.password"
                [placeholder]="editandoUsuarioId ? 'Dejar vacío para mantener actual' : 'Mínimo 8 caracteres'"
                [required]="!editandoUsuarioId"
              />
            </div>

            <div class="form-field">
              <label for="usr-nombre">Nombre Completo</label>
              <input
                id="usr-nombre"
                name="nombreCompleto"
                type="text"
                class="form-control"
                [(ngModel)]="formUsuario.nombreCompleto"
                placeholder="Nombre y Apellidos"
                required
              />
            </div>

            <div class="form-field">
              <label for="usr-email">Correo Electrónico</label>
              <input
                id="usr-email"
                name="email"
                type="email"
                class="form-control"
                [(ngModel)]="formUsuario.email"
                placeholder="usuario&#64;electromecanicaandina.com"
                required
              />
            </div>

            <div class="form-field">
              <label for="usr-rol">Rol Asignado</label>
              <select id="usr-rol" name="rolId" class="form-control" [(ngModel)]="formUsuario.rolId" required>
                @for (r of store.roles(); track r.id) {
                  <option [ngValue]="r.id">{{ r.nombre }}</option>
                }
              </select>
            </div>

            <div class="form-field form-actions-end">
              <button type="submit" class="btn btn-primary">
                {{ editandoUsuarioId ? 'Guardar Cambios' : 'Crear Usuario' }}
              </button>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="section-head">
            <h2>Usuarios Registrados ({{ store.usuarios().length }})</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>Usuario</th>
                  <th>Nombre y Correo</th>
                  <th>Rol Asignado</th>
                  <th>Estado</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (u of store.usuarios(); track u.id) {
                  <tr>
                    <td class="mono">
                      <strong>{{ u.username }}</strong>
                      <div class="text-muted">#{{ u.id }}</div>
                    </td>
                    <td>
                      <div><strong>{{ u.nombreCompleto }}</strong></div>
                      <div class="text-muted">{{ u.email }}</div>
                    </td>
                    <td>
                      <div class="chip-list">
                        @for (r of u.roles ?? []; track $index) {
                          <span class="badge badge-info">{{ $any(r).nombre || r }}</span>
                        }
                      </div>
                    </td>
                    <td>
                      @if (u.activo) {
                        <span class="badge badge-success">ACTIVO</span>
                      } @else {
                        <span class="badge badge-danger">INACTIVO</span>
                      }
                    </td>
                    <td class="actions-cell">
                      <button type="button" class="btn btn-sm btn-secondary" (click)="prepararEdicionUsuario(u)">
                        Editar
                      </button>
                      @if (u.username !== 'admin' && u.username !== auth.session()?.username) {
                        <button
                          type="button"
                          class="btn btn-sm"
                          [class.btn-danger]="u.activo"
                          [class.btn-success]="!u.activo"
                          (click)="alternarEstado(u)"
                        >
                          {{ u.activo ? 'Desactivar' : 'Activar' }}
                        </button>
                      } @else {
                        <span class="badge badge-info">Protegida</span>
                      }
                    </td>
                  </tr>
                }
              </tbody>
            </table>
          </div>
        </div>
      }

      <!-- TAB ROLES Y PERMISOS (RF-02) -->
      @if (tabActiva() === 'roles' && auth.hasPermiso('ROL_GESTIONAR')) {
        <div class="card">
          <div class="section-head">
            <h2>{{ editandoRolId ? 'Modificar Rol #' + editandoRolId : 'Crear Nuevo Rol del Sistema' }}</h2>
            @if (editandoRolId) {
              <button type="button" class="btn btn-sm btn-secondary" (click)="cancelarEdicionRol()">
                Cancelar Edición
              </button>
            }
          </div>

          <form (ngSubmit)="guardarRol()" class="stack-form">
            <div class="form-grid">
              <div class="form-field">
                <label for="rol-nombre">Nombre del Rol (Ej. OPERARIO_ALMACEN, PRODUCCION)</label>
                <input
                  id="rol-nombre"
                  name="rolNombre"
                  type="text"
                  class="form-control mono"
                  [(ngModel)]="formRol.nombre"
                  [disabled]="editandoRolNombre === 'ADMINISTRADOR'"
                  placeholder="Ej. OPERARIO_ALMACEN"
                  required
                />
              </div>
              <div class="form-field">
                <label for="rol-desc">Descripción del Perfil</label>
                <input
                  id="rol-desc"
                  name="rolDescripcion"
                  type="text"
                  class="form-control"
                  [(ngModel)]="formRol.descripcion"
                  placeholder="Responsabilidades y alcance del rol..."
                />
              </div>
              <div class="form-field form-actions-end">
                <button type="submit" class="btn btn-primary">
                  {{ editandoRolId ? 'Guardar Cambios del Rol' : 'Registrar Rol' }}
                </button>
              </div>
            </div>

            <div>
              <div class="section-head" style="margin-bottom: 0.4rem;">
                <label style="font-size: 0.82rem; font-weight: 700; color: var(--text-secondary);">
                  Permisos Habilitados ({{ permisosSeleccionados().size }} seleccionados)
                </label>
                <div class="section-actions">
                  <button type="button" class="btn btn-sm btn-secondary" (click)="seleccionarTodosPermisos()">
                    Marcar todos
                  </button>
                  <button type="button" class="btn btn-sm btn-secondary" (click)="limpiarPermisos()">
                    Limpiar selección
                  </button>
                </div>
              </div>

              <div class="perm-module-grid">
                @for (grupo of permisosPorModulo(); track grupo.modulo) {
                  <div class="perm-module-card">
                    <div class="perm-module-title">{{ grupo.modulo }}</div>
                    <div class="perm-list">
                      @for (p of grupo.permisos; track p.id) {
                        <label class="checkbox-inline" style="font-size: 0.8rem;">
                          <input
                            type="checkbox"
                            [checked]="permisosSeleccionados().has(p.id!)"
                            (change)="alternarPermiso(p.id!)"
                          />
                          <span>{{ p.nombre }}</span>
                        </label>
                      }
                    </div>
                  </div>
                }
              </div>
            </div>
          </form>
        </div>

        <div class="card">
          <div class="section-head">
            <h2>Roles Configurados ({{ store.roles().length }})</h2>
          </div>
          <div class="table-wrap">
            <table class="data-table">
              <thead>
                <tr>
                  <th>ID</th>
                  <th>Rol</th>
                  <th>Descripción</th>
                  <th>Permisos Asignados</th>
                  <th>Acciones</th>
                </tr>
              </thead>
              <tbody>
                @for (r of store.roles(); track r.id) {
                  <tr>
                    <td class="mono">#{{ r.id }}</td>
                    <td class="mono"><strong>{{ r.nombre }}</strong></td>
                    <td>{{ r.descripcion }}</td>
                    <td>
                      <div class="chip-list">
                        <span class="badge badge-info">{{ r.permisos?.length || 0 }} permisos</span>
                        @for (p of (r.permisos ?? []).slice(0, 4); track $index) {
                          <span class="badge badge-success mono">{{ $any(p).codigo || p }}</span>
                        }
                        @if ((r.permisos?.length || 0) > 4) {
                          <span class="text-muted">+{{ (r.permisos?.length || 0) - 4 }} más</span>
                        }
                      </div>
                    </td>
                    <td class="actions-cell">
                      <button type="button" class="btn btn-sm btn-secondary" (click)="prepararEdicionRol(r)">
                        Editar
                      </button>
                      @if (r.nombre !== 'ADMINISTRADOR') {
                        <button type="button" class="btn btn-sm btn-danger" (click)="eliminarRol(r)">
                          Eliminar
                        </button>
                      }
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
export class SeguridadComponent {
  readonly tabActiva = signal<'usuarios' | 'roles'>('usuarios');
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

  // Form Usuario (RF-03)
  editandoUsuarioId: number | null = null;
  formUsuario = {
    username: '',
    password: '',
    nombreCompleto: '',
    email: '',
    rolId: 0,
    activo: true
  };

  // Form Rol (RF-02)
  editandoRolId: number | null = null;
  editandoRolNombre: string | null = null;
  formRol = {
    nombre: '',
    descripcion: ''
  };

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private api: ApiService
  ) {
    if (!this.auth.hasPermiso('USUARIO_GESTIONAR') && this.auth.hasPermiso('ROL_GESTIONAR')) {
      this.tabActiva.set('roles');
    }

    effect(() => {
      const roles = this.store.roles();
      if (!this.formUsuario.rolId && roles.length > 0) {
        this.formUsuario.rolId = (roles[0].id ?? roles[0].idRol)!;
      }
    });
  }

  // ==================== USUARIOS (RF-03) ====================
  guardarUsuario(): void {
    this.store.limpiarMensajes();
    if (!this.formUsuario.rolId) {
      this.store.notificarError('Debe seleccionar un rol para el usuario.');
      return;
    }

    if (this.editandoUsuarioId) {
      const payload: {
        nombreCompleto: string;
        email: string;
        password?: string;
        activo?: boolean;
        rolesIds: number[];
      } = {
        nombreCompleto: this.formUsuario.nombreCompleto.trim(),
        email: this.formUsuario.email.trim(),
        activo: this.formUsuario.activo,
        rolesIds: [Number(this.formUsuario.rolId)]
      };
      if (this.formUsuario.password.trim().length > 0) {
        payload.password = this.formUsuario.password;
      }

      this.api.actualizarUsuario(this.editandoUsuarioId, payload).subscribe({
        next: (u) => {
          this.store.notificarExito(`Usuario "${u.username}" actualizado correctamente.`);
          this.cancelarEdicionUsuario();
          this.store.cargarDatos();
        },
        error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al actualizar usuario'))
      });
      return;
    }

    const payload = {
      username: this.formUsuario.username.trim(),
      password: this.formUsuario.password,
      nombreCompleto: this.formUsuario.nombreCompleto.trim(),
      email: this.formUsuario.email.trim(),
      rolesIds: [Number(this.formUsuario.rolId)]
    };

    this.api.crearUsuario(payload).subscribe({
      next: (u) => {
        this.store.notificarExito(`Usuario "${u.username}" creado exitosamente.`);
        this.cancelarEdicionUsuario();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al registrar usuario'))
    });
  }

  prepararEdicionUsuario(u: Usuario): void {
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

  cancelarEdicionUsuario(): void {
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
    this.api.cambiarEstadoUsuario((u.id ?? u.idUsuario)!, !u.activo).subscribe({
      next: (actualizado) => {
        this.store.notificarExito(
          `Estado de ${actualizado.username} actualizado a ${actualizado.activo ? 'ACTIVO' : 'INACTIVO'}.`
        );
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'No se pudo cambiar el estado'))
    });
  }

  // ==================== ROLES Y PERMISOS (RF-02) ====================
  alternarPermiso(permisoId: number): void {
    const copia = new Set(this.permisosSeleccionados());
    if (copia.has(permisoId)) {
      copia.delete(permisoId);
    } else {
      copia.add(permisoId);
    }
    this.permisosSeleccionados.set(copia);
  }

  seleccionarTodosPermisos(): void {
    this.permisosSeleccionados.set(new Set(this.store.permisos().map((p) => (p.id ?? p.idPermiso)!)));
  }

  limpiarPermisos(): void {
    this.permisosSeleccionados.set(new Set());
  }

  guardarRol(): void {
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
      ? this.api.actualizarRol(this.editandoRolId, payload)
      : this.api.crearRol(payload);

    obs.subscribe({
      next: (r) => {
        this.store.notificarExito(
          this.editandoRolId ? `Rol "${r.nombre}" actualizado correctamente.` : `Rol "${r.nombre}" creado exitosamente.`
        );
        this.cancelarEdicionRol();
        this.store.cargarDatos();
      },
      error: (err) => this.store.notificarError(this.store.extraerError(err, 'Error al guardar el rol'))
    });
  }

  prepararEdicionRol(r: Rol): void {
    this.editandoRolId = (r.id ?? r.idRol)!;
    this.editandoRolNombre = r.nombre;
    this.formRol = {
      nombre: r.nombre,
      descripcion: r.descripcion || ''
    };
    const codigosRol = new Set(
      (r.permisos ?? []).map((p) => (typeof p === 'string' ? p : p.codigo))
    );
    const ids = this.store
      .permisos()
      .filter((p) => codigosRol.has(p.codigo))
      .map((p) => (p.id ?? p.idPermiso)!);
    this.permisosSeleccionados.set(new Set(ids));
  }

  cancelarEdicionRol(): void {
    this.editandoRolId = null;
    this.editandoRolNombre = null;
    this.formRol = { nombre: '', descripcion: '' };
    this.permisosSeleccionados.set(new Set());
  }

  eliminarRol(r: Rol): void {
    if (!this.store.confirmarEliminacion(`el rol "${r.nombre}"`)) return;
    this.store.limpiarMensajes();
    this.api.eliminarRol((r.id ?? r.idRol)!).subscribe({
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
