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
  styleUrl: './shell.component.css',
  template: `
    <div class="intranet-shell">
      <aside class="sidebar">
        <div class="sidebar-header">
          <div class="brand-badge">EA</div>
          <div>
            <div class="sidebar-title">Electromecánica Andina</div>
            <div class="sidebar-sub">Intranet Corporativa</div>
          </div>
        </div>

        <div class="user-box">
          <div class="user-name">{{ auth.session()?.nombreCompleto }}</div>
          <div class="user-meta mono">&#64;{{ auth.session()?.username }}</div>
          <div class="user-roles">
            @for (r of auth.session()?.roles ?? []; track r) {
              <span class="role-chip">{{ r }}</span>
            }
          </div>
        </div>

        <nav class="sidebar-nav">
          <div class="nav-group-label">Panel Principal</div>
          <a routerLink="/resumen" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
            <span>Resumen e Indicadores</span>
            @if (store.totalBajoStock() > 0) {
              <span class="nav-count nav-count-danger">{{ store.totalBajoStock() }}</span>
            }
          </a>

          @if (auth.hasAnyPermiso('ARTICULO_VER', 'MAESTRO_GESTIONAR', 'PROVEEDOR_GESTIONAR')) {
            <div class="nav-group-label">Catálogos Maestros</div>
            @if (auth.hasPermiso('ARTICULO_VER')) {
              <a routerLink="/articulos" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
                <span>Catálogo de Artículos</span>
                <span class="nav-count">{{ store.articulos().length }}</span>
              </a>
            }
            @if (auth.hasPermiso('MAESTRO_GESTIONAR')) {
              <a routerLink="/catalogos" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
                <span>Categorías, Unidades y Ubic.</span>
              </a>
            }
            @if (auth.hasPermiso('PROVEEDOR_GESTIONAR')) {
              <a routerLink="/proveedores" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
                <span>Proveedores</span>
                <span class="nav-count">{{ store.proveedores().length }}</span>
              </a>
            }
          }

          @if (auth.hasAnyPermiso('SOLICITUD_CREAR', 'SOLICITUD_VER_PROPIAS', 'INGRESO_VER', 'INGRESO_CREAR', 'SALIDA_VER', 'SALIDA_ATENDER', 'SALIDA_APROBAR', 'TRANSFER_VER', 'TRANSFER_CREAR', 'KARDEX_VER', 'STOCK_AJUSTAR')) {
            <div class="nav-group-label">Operaciones de Almacén</div>

            @if (auth.hasAnyPermiso('SOLICITUD_CREAR', 'SOLICITUD_VER_PROPIAS', 'SALIDA_VER', 'SALIDA_ATENDER', 'SALIDA_APROBAR')) {
              <a routerLink="/solicitudes" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
                <span>Solicitudes Producción</span>
                @if (store.solicitudesPendientes() > 0) {
                  <span class="nav-count nav-count-warn">{{ store.solicitudesPendientes() }}</span>
                }
              </a>
            }

            @if (auth.hasAnyPermiso('INGRESO_VER', 'INGRESO_CREAR', 'SALIDA_VER', 'SALIDA_ATENDER', 'TRANSFER_VER', 'TRANSFER_CREAR', 'KARDEX_VER')) {
              <a routerLink="/almacen" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
                <span>Movimientos, FIFO y Kardex</span>
              </a>
            }

            @if (auth.hasAnyPermiso('STOCK_AJUSTAR', 'KARDEX_VER')) {
              <a routerLink="/ajustes" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
                <span>Inventario Físico y Ajustes</span>
              </a>
            }
          }

          @if (auth.hasAnyPermiso('KARDEX_VER', 'REPORTE_STOCK_MINIMO', 'REPORTE_VALORIZADO', 'REPORTE_VENCIMIENTOS', 'ARTICULO_VER')) {
            <div class="nav-group-label">Reportería</div>
            <a routerLink="/reportes" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
              <span>Reportes PDF y Excel</span>
            </a>
          }

          @if (auth.hasAnyPermiso('USUARIO_GESTIONAR', 'ROL_GESTIONAR')) {
            <div class="nav-group-label">Administración y Acceso</div>
            <a routerLink="/seguridad" routerLinkActive="active" class="nav-item" (click)="store.limpiarMensajes()">
              <span>Usuarios y Roles</span>
              @if (store.usuarios().length > 0) {
                <span class="nav-count">{{ store.usuarios().length }}</span>
              }
            </a>
          }
        </nav>

        <div class="sidebar-footer">
          <div class="session-hint">Cierre automático: 15 min inactividad</div>
          <button type="button" class="btn btn-secondary btn-full" (click)="cerrarSesion()">
            Cerrar Sesión
          </button>
        </div>
      </aside>

      <main class="main-area">
        <header class="topbar">
          <div>
            <h1 class="page-heading">{{ tituloActual() }}</h1>
            <p class="page-subheading">
              Sistema de Gestión de Inventario y Almacén — Electromecánica Andina S.A.C.
            </p>
          </div>
          <div class="topbar-actions">
            <button type="button" class="btn btn-secondary" (click)="store.cargarDatos()">
              Actualizar Datos
            </button>
          </div>
        </header>

        <div class="content-body">
          @if (auth.alertaInactividadSegundos() !== null) {
            <div class="alert alert-warning">
              <span>
                Tu sesión se cerrará automáticamente por inactividad en
                <strong>{{ auth.alertaInactividadSegundos() }}s</strong>.
              </span>
              <button type="button" class="btn btn-sm btn-primary" (click)="auth.registrarActividad()">
                Continuar sesión
              </button>
            </div>
          }

          @if (store.mensajeExito()) {
            <div class="alert alert-success">
              <span>{{ store.mensajeExito() }}</span>
              <button type="button" class="btn btn-sm btn-secondary" (click)="store.limpiarMensajes()">OK</button>
            </div>
          }

          @if (store.mensajeError()) {
            <div class="alert alert-error">
              <span>{{ store.mensajeError() }}</span>
              <button type="button" class="btn btn-sm btn-secondary" (click)="store.limpiarMensajes()">Cerrar</button>
            </div>
          }

          <router-outlet />
        </div>
      </main>
    </div>
  `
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
