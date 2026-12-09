import { Injectable, computed, signal } from '@angular/core';
import { ApiService } from './api.service';
import { AuthService } from './auth.service';
import {
  AjusteInventario,
  Articulo,
  Categoria,
  Kardex,
  Lote,
  MovimientoResponse,
  Permiso,
  Proveedor,
  ResumenDashboard,
  Rol,
  SolicitudMaterial,
  Ubicacion,
  UnidadMedida,
  Usuario
} from '../models/inventario.models';

@Injectable({
  providedIn: 'root'
})
export class StoreService {
  readonly articulos = signal<Articulo[]>([]);
  readonly categorias = signal<Categoria[]>([]);
  readonly unidades = signal<UnidadMedida[]>([]);
  readonly ubicaciones = signal<Ubicacion[]>([]);
  readonly proveedores = signal<Proveedor[]>([]);
  readonly usuarios = signal<Usuario[]>([]);
  readonly roles = signal<Rol[]>([]);
  readonly permisos = signal<Permiso[]>([]);
  readonly lotes = signal<Lote[]>([]);
  readonly lotesPorVencer = signal<Lote[]>([]);
  readonly kardex = signal<Kardex[]>([]);
  readonly movimientos = signal<MovimientoResponse[]>([]);
  readonly solicitudes = signal<SolicitudMaterial[]>([]);
  readonly ajustes = signal<AjusteInventario[]>([]);
  readonly resumen = signal<ResumenDashboard | null>(null);

  readonly mensajeExito = signal<string | null>(null);
  readonly mensajeError = signal<string | null>(null);
  readonly cargando = signal<boolean>(false);

  readonly articulosBajoStock = computed(() =>
    this.articulos().filter((a) => Number(a.stockActual) <= Number(a.stockMinimo))
  );

  readonly totalBajoStock = computed(() => this.articulosBajoStock().length);

  readonly stockTotalUnidades = computed(() =>
    this.articulos().reduce((acc, a) => acc + Number(a.stockActual || 0), 0)
  );

  readonly movimientosHoy = computed(() => {
    const r = this.resumen();
    if (r) return r.movimientosHoy;
    const hoy = new Date().toISOString().slice(0, 10);
    return this.kardex().filter((k) => (k.fechaMovimiento || '').startsWith(hoy)).length;
  });

  readonly solicitudesPendientes = computed(
    () => this.solicitudes().filter((s) => s.estado === 'PENDIENTE').length
  );

  constructor(
    private api: ApiService,
    private auth: AuthService
  ) {}

  cargarDatos(): void {
    if (!this.auth.isLoggedIn()) return;
    this.cargando.set(true);

    this.api.listarCategorias().subscribe({ next: (d) => this.categorias.set(d), error: () => {} });
    this.api.listarUnidades().subscribe({ next: (d) => this.unidades.set(d), error: () => {} });
    this.api.listarUbicaciones().subscribe({ next: (d) => this.ubicaciones.set(d), error: () => {} });
    this.api.listarProveedores().subscribe({ next: (d) => this.proveedores.set(d), error: () => {} });

    this.api.listarArticulos().subscribe({
      next: (d) => {
        this.articulos.set(d);
        this.cargando.set(false);
      },
      error: () => this.cargando.set(false)
    });

    this.api.obtenerResumenDashboard().subscribe({
      next: (d) => this.resumen.set(d),
      error: () => {}
    });

    if (this.auth.hasPermiso('USUARIO_GESTIONAR')) {
      this.api.listarUsuarios().subscribe({ next: (d) => this.usuarios.set(d), error: () => {} });
    } else {
      this.usuarios.set([]);
    }

    if (this.auth.hasPermiso('ROL_GESTIONAR')) {
      this.api.listarRoles().subscribe({ next: (d) => this.roles.set(d), error: () => {} });
      this.api.listarPermisos().subscribe({ next: (d) => this.permisos.set(d), error: () => {} });
    } else {
      this.roles.set([]);
      this.permisos.set([]);
    }

    this.api.listarLotesActivos().subscribe({ next: (d) => this.lotes.set(d), error: () => {} });
    this.api.listarLotesPorVencer().subscribe({ next: (d) => this.lotesPorVencer.set(d), error: () => {} });

    if (this.auth.hasPermiso('KARDEX_VER')) {
      this.api.listarKardex().subscribe({ next: (d) => this.kardex.set(d), error: () => {} });
    } else {
      this.kardex.set([]);
    }

    this.api.listarMovimientos().subscribe({ next: (d) => this.movimientos.set(d), error: () => {} });

    if (
      this.auth.hasAnyPermiso(
        'SOLICITUD_CREAR',
        'SOLICITUD_VER_PROPIAS',
        'SALIDA_VER',
        'SALIDA_ATENDER',
        'SALIDA_APROBAR'
      )
    ) {
      this.api.listarSolicitudes().subscribe({ next: (d) => this.solicitudes.set(d), error: () => {} });
    } else {
      this.solicitudes.set([]);
    }

    if (this.auth.hasAnyPermiso('STOCK_AJUSTAR', 'KARDEX_VER')) {
      this.api.listarAjustes().subscribe({ next: (d) => this.ajustes.set(d), error: () => {} });
    } else {
      this.ajustes.set([]);
    }
  }

  descargarBlob(blob: Blob, filename: string): void {
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = filename;
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  notificarExito(msg: string): void {
    this.mensajeExito.set(msg);
    this.mensajeError.set(null);
  }

  notificarError(msg: string): void {
    this.mensajeError.set(msg);
    this.mensajeExito.set(null);
  }

  limpiarMensajes(): void {
    this.mensajeExito.set(null);
    this.mensajeError.set(null);
  }

  limpiarDatos(): void {
    this.articulos.set([]);
    this.categorias.set([]);
    this.unidades.set([]);
    this.ubicaciones.set([]);
    this.proveedores.set([]);
    this.usuarios.set([]);
    this.roles.set([]);
    this.permisos.set([]);
    this.lotes.set([]);
    this.lotesPorVencer.set([]);
    this.kardex.set([]);
    this.movimientos.set([]);
    this.solicitudes.set([]);
    this.ajustes.set([]);
    this.resumen.set(null);
    this.limpiarMensajes();
  }

  extraerError(err: any, fallback: string): string {
    if (!err) return fallback;
    if (typeof err.error === 'string' && err.error.trim().length > 0) return err.error;
    if (err.error?.mensaje) return err.error.mensaje;
    if (err.message) return err.message;
    return fallback;
  }

  confirmarEliminacion(entidad: string): boolean {
    return typeof window === 'undefined'
      ? true
      : window.confirm(`¿Deseas eliminar ${entidad}? Esta acción no se puede deshacer.`);
  }
}
