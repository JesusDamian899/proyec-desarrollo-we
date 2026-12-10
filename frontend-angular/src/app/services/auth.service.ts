import { Injectable, signal } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Router } from '@angular/router';
import { Observable, tap } from 'rxjs';
import { environment } from '../../environments/environment';
import { LoginResponse } from '../models';

@Injectable({
  providedIn: 'root'
})
export class AuthService {
  private readonly STORAGE_KEY = 'intranet_andina_session';
  private readonly LAST_ACTIVITY_KEY = 'intranet_andina_last_activity';

  // RF-01 (H.U.2): Cierre automático de sesión tras 15 minutos de inactividad (aviso los últimos 60s)
  readonly INACTIVITY_TIMEOUT_MS = environment.inactivityTimeoutMs;
  readonly WARNING_BEFORE_MS = environment.warningBeforeMs;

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
    return environment.apiUrl;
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
      return JSON.parse(raw) as LoginResponse;
    } catch {
      return null;
    }
  }

  login(username: string, password: string): Observable<LoginResponse> {
    const cleanUser = username.trim();
    return this.http
      .post<LoginResponse>(`${environment.apiUrl}/auth/login`, {
        username: cleanUser,
        password
      })
      .pipe(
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
      const eventos: Array<keyof WindowEventMap> = [
        'mousemove',
        'mousedown',
        'keydown',
        'scroll',
        'touchstart',
        'click'
      ];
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
      const eventos: Array<keyof WindowEventMap> = [
        'mousemove',
        'mousedown',
        'keydown',
        'scroll',
        'touchstart',
        'click'
      ];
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
