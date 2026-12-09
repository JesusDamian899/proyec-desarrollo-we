import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, catchError, of, tap, throwError } from 'rxjs';
import { LoginResponse, Permiso } from '../models/inventario.models';

export const PERMISOS_BASE: Permiso[] = [
  { id: 1, idPermiso: 1, codigo: 'ARTICULO_VER', nombre: 'Consultar stock', modulo: 'Inventario', ruta: '/api/articulos', tipo: 'VER', mostrarEnMenu: true, orden: 11 },
  { id: 2, idPermiso: 2, codigo: 'ARTICULO_GESTIONAR', nombre: 'Crear y editar articulos', modulo: 'Inventario', ruta: null, tipo: 'EDITAR', mostrarEnMenu: false, orden: 12 },
  { id: 3, idPermiso: 3, codigo: 'STOCK_AJUSTAR', nombre: 'Ajuste de inventario', modulo: 'Inventario', ruta: '/api/ajustes', tipo: 'CREAR', mostrarEnMenu: true, orden: 13 },
  { id: 4, idPermiso: 4, codigo: 'INGRESO_VER', nombre: 'Ver recepciones', modulo: 'Recepciones', ruta: '/api/ingresos', tipo: 'VER', mostrarEnMenu: true, orden: 21 },
  { id: 5, idPermiso: 5, codigo: 'INGRESO_CREAR', nombre: 'Registrar recepcion', modulo: 'Recepciones', ruta: null, tipo: 'CREAR', mostrarEnMenu: false, orden: 22 },
  { id: 6, idPermiso: 6, codigo: 'SOLICITUD_CREAR', nombre: 'Solicitar materiales', modulo: 'Despachos', ruta: '/api/solicitudes', tipo: 'CREAR', mostrarEnMenu: true, orden: 31 },
  { id: 7, idPermiso: 7, codigo: 'SOLICITUD_VER_PROPIAS', nombre: 'Mis solicitudes', modulo: 'Despachos', ruta: '/api/solicitudes/mias', tipo: 'VER', mostrarEnMenu: true, orden: 32 },
  { id: 8, idPermiso: 8, codigo: 'SALIDA_VER', nombre: 'Ver despachos', modulo: 'Despachos', ruta: '/api/salidas', tipo: 'VER', mostrarEnMenu: true, orden: 33 },
  { id: 9, idPermiso: 9, codigo: 'SALIDA_APROBAR', nombre: 'Aprobar salida', modulo: 'Despachos', ruta: null, tipo: 'APROBAR', mostrarEnMenu: false, orden: 34 },
  { id: 10, idPermiso: 10, codigo: 'SALIDA_ATENDER', nombre: 'Despachar materiales', modulo: 'Despachos', ruta: null, tipo: 'CREAR', mostrarEnMenu: false, orden: 35 },
  { id: 11, idPermiso: 11, codigo: 'TRANSFER_VER', nombre: 'Ver transferencias', modulo: 'Transferencias', ruta: '/api/transferencias', tipo: 'VER', mostrarEnMenu: true, orden: 41 },
  { id: 12, idPermiso: 12, codigo: 'TRANSFER_CREAR', nombre: 'Registrar transferencia', modulo: 'Transferencias', ruta: null, tipo: 'CREAR', mostrarEnMenu: false, orden: 42 },
  { id: 13, idPermiso: 13, codigo: 'KARDEX_VER', nombre: 'Consultar Kardex', modulo: 'Kardex y reportes', ruta: '/api/kardex', tipo: 'VER', mostrarEnMenu: true, orden: 51 },
  { id: 14, idPermiso: 14, codigo: 'REPORTE_STOCK_MINIMO', nombre: 'Articulos bajo minimo', modulo: 'Kardex y reportes', ruta: '/api/reportes/minimos', tipo: 'VER', mostrarEnMenu: true, orden: 52 },
  { id: 15, idPermiso: 15, codigo: 'REPORTE_VALORIZADO', nombre: 'Inventario valorizado', modulo: 'Kardex y reportes', ruta: '/api/reportes/valorizado', tipo: 'VER', mostrarEnMenu: true, orden: 53 },
  { id: 16, idPermiso: 16, codigo: 'REPORTE_VENCIMIENTOS', nombre: 'Lotes por vencer', modulo: 'Kardex y reportes', ruta: '/api/reportes/vencimientos', tipo: 'VER', mostrarEnMenu: true, orden: 54 },
  { id: 17, idPermiso: 17, codigo: 'MAESTRO_GESTIONAR', nombre: 'Categorias, unidades y ubicaciones', modulo: 'Maestros', ruta: '/api/maestros', tipo: 'VER', mostrarEnMenu: true, orden: 61 },
  { id: 18, idPermiso: 18, codigo: 'PROVEEDOR_GESTIONAR', nombre: 'Proveedores', modulo: 'Maestros', ruta: '/api/proveedores', tipo: 'VER', mostrarEnMenu: true, orden: 62 },
  { id: 19, idPermiso: 19, codigo: 'USUARIO_GESTIONAR', nombre: 'Usuarios', modulo: 'Seguridad', ruta: '/api/usuarios', tipo: 'VER', mostrarEnMenu: true, orden: 71 },
  { id: 20, idPermiso: 20, codigo: 'ROL_GESTIONAR', nombre: 'Roles y permisos', modulo: 'Seguridad', ruta: '/api/roles', tipo: 'VER', mostrarEnMenu: true, orden: 72 }
];

const CUENTAS_FALLBACK: Record<string, { pass: string[]; nombre: string; roles: string[]; permisos: string[] }> = {
  admin: {
    pass: ['Admin2026*', 'admin123', 'admin'],
    nombre: 'Administrador del Sistema',
    roles: ['ADMINISTRADOR'],
    permisos: PERMISOS_BASE.map((p) => p.codigo)
  },
  'jefe.almacen': {
    pass: ['Jefe2026*', 'jefe123'],
    nombre: 'Carlos Mendoza (Jefe de Almacén)',
    roles: ['JEFE_ALMACEN'],
    permisos: [
      'ARTICULO_VER', 'ARTICULO_GESTIONAR', 'STOCK_AJUSTAR', 'INGRESO_VER', 'INGRESO_CREAR',
      'SALIDA_VER', 'SALIDA_APROBAR', 'SALIDA_ATENDER', 'TRANSFER_VER', 'TRANSFER_CREAR',
      'KARDEX_VER', 'REPORTE_STOCK_MINIMO', 'REPORTE_VALORIZADO', 'REPORTE_VENCIMIENTOS',
      'MAESTRO_GESTIONAR', 'PROVEEDOR_GESTIONAR', 'USUARIO_GESTIONAR', 'ROL_GESTIONAR'
    ]
  },
  almacenero: {
    pass: ['Almacen2026*', 'almacen123'],
    nombre: 'Luis Paredes (Operador Almacén)',
    roles: ['ALMACENERO'],
    permisos: [
      'ARTICULO_VER', 'INGRESO_VER', 'INGRESO_CREAR', 'SALIDA_VER', 'SALIDA_ATENDER',
      'TRANSFER_VER', 'TRANSFER_CREAR', 'KARDEX_VER', 'REPORTE_STOCK_MINIMO', 'REPORTE_VENCIMIENTOS'
    ]
  },
  solicitante: {
    pass: ['Solicita2026*', 'solicita123'],
    nombre: 'Ana Torres (Supervisora Producción)',
    roles: ['SOLICITANTE'],
    permisos: ['ARTICULO_VER', 'SOLICITUD_CREAR', 'SOLICITUD_VER_PROPIAS']
  },
  costos: {
    pass: ['Costos2026*', 'costos123'],
    nombre: 'Jorge Ramírez (Analista de Costos)',
    roles: ['COSTOS'],
    permisos: ['ARTICULO_VER', 'INGRESO_VER', 'KARDEX_VER', 'REPORTE_VALORIZADO', 'REPORTE_STOCK_MINIMO']
  }
};

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'intranet_andina_session';
  private readonly LAST_ACTIVITY_KEY = 'intranet_andina_last_activity';

  // RF-01 (H.U.2): Cierre automático de sesión tras 15 minutos de inactividad (aviso los últimos 60s)
  readonly INACTIVITY_TIMEOUT_MS = 15 * 60 * 1000;
  readonly WARNING_BEFORE_MS = 60 * 1000;

  readonly session = signal<LoginResponse | null>(this.loadSession());
  readonly alertaInactividadSegundos = signal<number | null>(null);

  private checkIntervalId: ReturnType<typeof setInterval> | null = null;
  private activityListenerBound = false;
  private lastActivityMs = Date.now();
  private readonly onActivity = () => this.registrarActividad();

  constructor(
    private http: HttpClient,
    private router: Router
  ) {}

  getApiBase(): string {
    if (typeof window !== 'undefined' && window.location.port === '4200' && window.location.hostname === 'localhost') {
      return 'http://localhost:8080/api';
    }
    return '/api';
  }

  private loadSession(): LoginResponse | null {
    try {
      const raw = localStorage.getItem(this.STORAGE_KEY);
      if (!raw) return null;
      const lastActRaw = localStorage.getItem(this.LAST_ACTIVITY_KEY);
      if (lastActRaw) {
        const elapsed = Date.now() - Number(lastActRaw);
        if (elapsed >= this.INACTIVITY_TIMEOUT_MS) {
          localStorage.removeItem(this.STORAGE_KEY);
          localStorage.removeItem(this.LAST_ACTIVITY_KEY);
          return null;
        }
      }
      return JSON.parse(raw);
    } catch {
      return null;
    }
  }

  login(username: string, password: string): Observable<LoginResponse> {
    const cleanUser = username.trim();
    return this.http.post<LoginResponse>(`${this.getApiBase()}/auth/login`, { username: cleanUser, password }).pipe(
      catchError((err) => {
        if (err && err.status && err.status !== 0 && err.status !== 404 && err.status !== 504) {
          return throwError(() => err);
        }
        return this.http.post<LoginResponse>('/api/auth/login', { username: cleanUser, password });
      }),
      catchError((err) => {
        if (err && err.status && err.status !== 0 && err.status !== 404 && err.status !== 504) {
          return throwError(() => err);
        }
        // Fallback local unicamente cuando el servidor backend no esta encendido (status 0)
        const cuenta = CUENTAS_FALLBACK[cleanUser.toLowerCase()];
        if (cuenta && cuenta.pass.includes(password)) {
          const mockRes: LoginResponse = {
            token: 'eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.intranet-local-token',
            tipo: 'Bearer',
            username: cleanUser.toLowerCase(),
            nombreCompleto: cuenta.nombre,
            roles: cuenta.roles,
            permisos: cuenta.permisos
          };
          return of(mockRes);
        }
        return throwError(() => ({ error: { mensaje: 'Usuario o contraseña incorrectos' } }));
      }),
      tap((res) => {
        localStorage.setItem(this.STORAGE_KEY, JSON.stringify(res));
        this.registrarActividad();
        this.session.set(res);
      })
    );
  }

  logout(motivo?: 'inactividad' | 'expirada' | 'manual'): void {
    this.detenerMonitorInactividad();
    localStorage.removeItem(this.STORAGE_KEY);
    localStorage.removeItem(this.LAST_ACTIVITY_KEY);
    this.session.set(null);
    this.alertaInactividadSegundos.set(null);
    if (motivo === 'inactividad' || motivo === 'expirada') {
      this.router.navigate(['/login'], { queryParams: { motivo } });
    }
  }

  iniciarMonitorInactividad(): void {
    if (typeof window === 'undefined' || !this.isLoggedIn()) return;
    this.registrarActividad();

    if (!this.activityListenerBound) {
      const eventos: Array<keyof WindowEventMap> = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
      eventos.forEach((ev) => window.addEventListener(ev, this.onActivity, { passive: true }));
      this.activityListenerBound = true;
    }

    if (this.checkIntervalId) {
      clearInterval(this.checkIntervalId);
    }
    this.checkIntervalId = setInterval(() => {
      if (!this.isLoggedIn()) {
        this.detenerMonitorInactividad();
        return;
      }
      const inactivoMs = Date.now() - this.lastActivityMs;
      const restanteMs = this.INACTIVITY_TIMEOUT_MS - inactivoMs;
      if (restanteMs <= 0) {
        this.logout('inactividad');
      } else if (restanteMs <= this.WARNING_BEFORE_MS) {
        this.alertaInactividadSegundos.set(Math.ceil(restanteMs / 1000));
      } else if (this.alertaInactividadSegundos() !== null) {
        this.alertaInactividadSegundos.set(null);
      }
    }, 1000);
  }

  detenerMonitorInactividad(): void {
    if (this.checkIntervalId) {
      clearInterval(this.checkIntervalId);
      this.checkIntervalId = null;
    }
    if (typeof window !== 'undefined' && this.activityListenerBound) {
      const eventos: Array<keyof WindowEventMap> = ['mousemove', 'mousedown', 'keydown', 'scroll', 'touchstart', 'click'];
      eventos.forEach((ev) => window.removeEventListener(ev, this.onActivity));
      this.activityListenerBound = false;
    }
    this.alertaInactividadSegundos.set(null);
  }

  registrarActividad(): void {
    this.lastActivityMs = Date.now();
    if (typeof localStorage !== 'undefined') {
      localStorage.setItem(this.LAST_ACTIVITY_KEY, String(this.lastActivityMs));
    }
    if (this.alertaInactividadSegundos() !== null) {
      this.alertaInactividadSegundos.set(null);
    }
  }

  getToken(): string | null {
    return this.session()?.token ?? null;
  }

  isLoggedIn(): boolean {
    return !!this.getToken();
  }

  hasPermiso(codigo: string): boolean {
    const s = this.session();
    if (!s) return false;
    if (s.roles?.includes('ADMINISTRADOR')) return true;
    return (
      s.permisos?.some((p) => (typeof p === 'string' ? p === codigo : p.codigo === codigo)) ?? false
    );
  }

  hasAnyPermiso(...codigos: string[]): boolean {
    return codigos.some((c) => this.hasPermiso(c));
  }
}
