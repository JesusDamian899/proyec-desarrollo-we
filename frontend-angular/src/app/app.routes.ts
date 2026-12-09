import { Routes } from '@angular/router';
import { anyPermisoGuard, authGuard, guestGuard, permisoGuard } from './guards/auth.guard';
import { ShellComponent } from './layout/shell.component';

export const routes: Routes = [
  {
    path: 'login',
    loadComponent: () => import('./pages/login/login.component').then((m) => m.LoginComponent),
    canActivate: [guestGuard]
  },
  {
    path: '',
    component: ShellComponent,
    canActivate: [authGuard],
    children: [
      { path: '', redirectTo: 'resumen', pathMatch: 'full' },
      {
        path: 'resumen',
        loadComponent: () =>
          import('./pages/dashboard/dashboard.component').then((m) => m.DashboardComponent),
        data: { titulo: 'Panel de Control e Indicadores' }
      },
      {
        path: 'articulos',
        loadComponent: () =>
          import('./pages/articulos/articulos.component').then((m) => m.ArticulosComponent),
        canActivate: [permisoGuard('ARTICULO_VER')],
        data: { titulo: 'Catálogo y Búsqueda de Artículos' }
      },
      {
        path: 'catalogos',
        loadComponent: () =>
          import('./pages/catalogos/catalogos.component').then((m) => m.CatalogosComponent),
        canActivate: [permisoGuard('MAESTRO_GESTIONAR')],
        data: { titulo: 'Categorías, Unidades de Medida y Ubicaciones' }
      },
      {
        path: 'proveedores',
        loadComponent: () =>
          import('./pages/proveedores/proveedores.component').then((m) => m.ProveedoresComponent),
        canActivate: [permisoGuard('PROVEEDOR_GESTIONAR')],
        data: { titulo: 'Directorio y Gestión de Proveedores' }
      },
      {
        path: 'solicitudes',
        loadComponent: () =>
          import('./pages/solicitudes/solicitudes.component').then((m) => m.SolicitudesComponent),
        canActivate: [
          anyPermisoGuard(
            'SOLICITUD_CREAR',
            'SOLICITUD_VER_PROPIAS',
            'SALIDA_VER',
            'SALIDA_ATENDER',
            'SALIDA_APROBAR'
          )
        ],
        data: { titulo: 'Solicitudes de Materiales de Producción' }
      },
      {
        path: 'almacen',
        loadComponent: () =>
          import('./pages/almacen/almacen.component').then((m) => m.AlmacenComponent),
        canActivate: [
          anyPermisoGuard(
            'INGRESO_VER',
            'INGRESO_CREAR',
            'SALIDA_VER',
            'SALIDA_ATENDER',
            'TRANSFER_VER',
            'TRANSFER_CREAR',
            'KARDEX_VER'
          )
        ],
        data: { titulo: 'Operaciones de Almacén, FIFO y Kardex' }
      },
      {
        path: 'ajustes',
        loadComponent: () =>
          import('./pages/ajustes/ajustes.component').then((m) => m.AjustesComponent),
        canActivate: [anyPermisoGuard('STOCK_AJUSTAR', 'KARDEX_VER')],
        data: { titulo: 'Conteo de Inventario Físico y Ajustes' }
      },
      {
        path: 'reportes',
        loadComponent: () =>
          import('./pages/reportes/reportes.component').then((m) => m.ReportesComponent),
        canActivate: [
          anyPermisoGuard(
            'KARDEX_VER',
            'REPORTE_STOCK_MINIMO',
            'REPORTE_VALORIZADO',
            'REPORTE_VENCIMIENTOS',
            'ARTICULO_VER'
          )
        ],
        data: { titulo: 'Centro de Reportes (PDF y Excel)' }
      },
      {
        path: 'seguridad',
        loadComponent: () =>
          import('./pages/seguridad/seguridad.component').then((m) => m.SeguridadComponent),
        canActivate: [anyPermisoGuard('USUARIO_GESTIONAR', 'ROL_GESTIONAR')],
        data: { titulo: 'Administración de Usuarios, Roles y Permisos' }
      }
    ]
  },
  { path: '**', redirectTo: 'resumen' }
];
