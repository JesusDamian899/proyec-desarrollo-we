import { Injectable, computed, signal } from '@angular/core';
import {
  AjusteInventario,
  Articulo,
  Categoria,
  Kardex,
  Lote,
  Permiso,
  Proveedor,
  ResumenDashboard,
  Rol,
  SolicitudMaterial,
  Ubicacion,
  UnidadMedida,
  Usuario
} from '../models';
import { AjusteService } from './ajuste.service';
import { AlmacenService } from './almacen.service';
import { ArticuloService } from './articulo.service';
import { AuthService } from './auth.service';
import { CatalogoService } from './catalogo.service';
import { ReporteService } from './reporte.service';
import { SeguridadService } from './seguridad.service';
import { SolicitudService } from './solicitud.service';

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
  readonly solicitudes = signal<SolicitudMaterial[]>([]);
  readonly ajustes = signal<AjusteInventario[]>([]);
  readonly resumen = signal<ResumenDashboard | null>(null);

  readonly mensajeExito = signal<string | null>(null);
  readonly mensajeError = signal<string | null>(null);
  readonly cargando = signal<boolean>(false);
  readonly version = signal<number>(0);
  readonly ultimaActualizacion = signal<Date | null>(null);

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
    private auth: AuthService,
    private catalogoApi: CatalogoService,
    private articuloApi: ArticuloService,
    private almacenApi: AlmacenService,
    private solicitudApi: SolicitudService,
    private ajusteApi: AjusteService,
    private reporteApi: ReporteService,
    private seguridadApi: SeguridadService
  ) {}

  cargarDatos(mostrarConfirmacion = false): void {
    if (!this.auth.isLoggedIn()) return;
    this.cargando.set(true);

    this.catalogoApi.listarCategorias().subscribe({ next: (d) => this.categorias.set(d), error: () => {} });
    this.catalogoApi.listarUnidades().subscribe({ next: (d) => this.unidades.set(d), error: () => {} });
    this.catalogoApi.listarUbicaciones().subscribe({ next: (d) => this.ubicaciones.set(d), error: () => {} });
    this.catalogoApi.listarProveedores().subscribe({ next: (d) => this.proveedores.set(d), error: () => {} });

    this.articuloApi.listar().subscribe({
      next: (d) => {
        this.articulos.set(d);
        this.cargando.set(false);
        const ahora = new Date();
        this.ultimaActualizacion.set(ahora);
        this.version.update((v) => v + 1);
        if (mostrarConfirmacion) {
          this.notificarExito(
            `Datos sincronizados con el servidor (${ahora.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit', second: '2-digit' })}).`
          );
        }
      },
      error: (err) => {
        this.cargando.set(false);
        if (mostrarConfirmacion) {
          this.notificarError(this.extraerError(err, 'No se pudo sincronizar con el servidor.'));
        }
      }
    });

    this.reporteApi.obtenerResumenDashboard().subscribe({
      next: (d) => this.resumen.set(d),
      error: () => {}
    });

    if (this.auth.hasPermiso('USUARIO_GESTIONAR')) {
      this.seguridadApi.listarUsuarios().subscribe({ next: (d) => this.usuarios.set(d), error: () => {} });
    } else {
      this.usuarios.set([]);
    }

    if (this.auth.hasPermiso('ROL_GESTIONAR')) {
      this.seguridadApi.listarRoles().subscribe({ next: (d) => this.roles.set(d), error: () => {} });
      this.seguridadApi.listarPermisos().subscribe({ next: (d) => this.permisos.set(d), error: () => {} });
    } else {
      this.roles.set([]);
      this.permisos.set([]);
    }

    this.almacenApi.listarLotesActivos().subscribe({ next: (d) => this.lotes.set(d), error: () => {} });
    this.almacenApi.listarLotesPorVencer().subscribe({ next: (d) => this.lotesPorVencer.set(d), error: () => {} });

    if (this.auth.hasPermiso('KARDEX_VER')) {
      this.almacenApi.listarKardex().subscribe({ next: (d) => this.kardex.set(d), error: () => {} });
    } else {
      this.kardex.set([]);
    }

    if (
      this.auth.hasAnyPermiso(
        'SOLICITUD_CREAR',
        'SOLICITUD_VER_PROPIAS',
        'SALIDA_VER',
        'SALIDA_ATENDER',
        'SALIDA_APROBAR'
      )
    ) {
      this.solicitudApi.listar().subscribe({ next: (d) => this.solicitudes.set(d), error: () => {} });
    } else {
      this.solicitudes.set([]);
    }

    if (this.auth.hasPermiso('STOCK_AJUSTAR')) {
      this.ajusteApi.listar().subscribe({ next: (d) => this.ajustes.set(d), error: () => {} });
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
    this.solicitudes.set([]);
    this.ajustes.set([]);
    this.resumen.set(null);
    this.ultimaActualizacion.set(null);
    this.limpiarMensajes();
  }

  extraerError(err: { error?: { mensaje?: string } | string; message?: string } | null | undefined, fallback: string): string {
    if (!err) return fallback;
    if (typeof err.error === 'string' && err.error.trim().length > 0) return err.error;
    if (err.error && typeof err.error === 'object' && err.error.mensaje) return err.error.mensaje;
    if (err.message) return err.message;
    return fallback;
  }

  confirmarEliminacion(entidad: string): boolean {
    return typeof window === 'undefined'
      ? true
      : window.confirm(`¿Deseas eliminar ${entidad}? Esta acción no se puede deshacer.`);
  }
}
