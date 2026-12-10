import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { AuthService } from '../../services/auth.service';
import { StoreService } from '../../services/store.service';
import { RolesPanelComponent } from './components/roles-panel.component';
import { UsuariosPanelComponent } from './components/usuarios-panel.component';

@Component({
  selector: 'app-seguridad',
  standalone: true,
  imports: [CommonModule, UsuariosPanelComponent, RolesPanelComponent],
  templateUrl: './seguridad.component.html'
})
export class SeguridadComponent {
  readonly tabActiva = signal<'usuarios' | 'roles'>('usuarios');

  constructor(
    public auth: AuthService,
    public store: StoreService
  ) {
    if (!this.auth.hasPermiso('USUARIO_GESTIONAR') && this.auth.hasPermiso('ROL_GESTIONAR')) {
      this.tabActiva.set('roles');
    }
  }
}
