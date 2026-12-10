import { inject } from '@angular/core';
import { CanActivateFn, Router } from '@angular/router';
import { AuthService } from '../services/auth.service';

export const permisoGuard = (permiso: string): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }
    return auth.hasPermiso(permiso) ? true : router.createUrlTree(['/resumen']);
  };
};

export const anyPermisoGuard = (...permisos: string[]): CanActivateFn => {
  return () => {
    const auth = inject(AuthService);
    const router = inject(Router);
    if (!auth.isLoggedIn()) {
      return router.createUrlTree(['/login']);
    }
    return auth.hasAnyPermiso(...permisos) ? true : router.createUrlTree(['/resumen']);
  };
};
