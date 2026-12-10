import { Component, OnDestroy, OnInit, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import {
  ActivatedRoute,
  NavigationEnd,
  Router,
  RouterLink,
  RouterLinkActive,
  RouterOutlet
} from '@angular/router';
import { filter } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { StoreService } from '../services/store.service';

@Component({
  selector: 'app-shell',
  standalone: true,
  imports: [CommonModule, RouterOutlet, RouterLink, RouterLinkActive],
  templateUrl: './shell.component.html',
  styleUrl: './shell.component.css'
})
export class ShellComponent implements OnInit, OnDestroy {
  readonly tituloActual = signal<string>('Panel de Control e Indicadores');

  constructor(
    public auth: AuthService,
    public store: StoreService,
    private router: Router,
    private route: ActivatedRoute
  ) {}

  ngOnInit(): void {
    this.auth.iniciarMonitorInactividad();
    this.store.cargarDatos();
    this.actualizarTitulo();
    this.router.events
      .pipe(filter((e) => e instanceof NavigationEnd))
      .subscribe(() => this.actualizarTitulo());
  }

  ngOnDestroy(): void {
    this.auth.detenerMonitorInactividad();
  }

  private actualizarTitulo(): void {
    let child = this.route.firstChild;
    while (child?.firstChild) {
      child = child.firstChild;
    }
    this.tituloActual.set(child?.snapshot.data['titulo'] || 'Panel de Control e Indicadores');
  }

  cerrarSesion(): void {
    this.auth.logout('manual');
    this.store.limpiarDatos();
    this.router.navigate(['/login']);
  }
}
