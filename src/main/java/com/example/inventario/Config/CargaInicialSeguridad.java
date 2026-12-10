package com.example.inventario.Config;

import com.example.inventario.Entidades.Permiso;
import com.example.inventario.Entidades.Rol;
import com.example.inventario.Entidades.TipoPermiso;
import com.example.inventario.Entidades.Usuario;
import com.example.inventario.Repositorios.RepositorioPermiso;
import com.example.inventario.Repositorios.RepositorioRol;
import com.example.inventario.Repositorios.RepositorioUsuario;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

import java.util.HashMap;
import java.util.HashSet;
import java.util.Map;
import java.util.Set;

/**
 * Inicialización idempotente de permisos, roles RBAC y cuentas corporativas.
 */
@Component
public class CargaInicialSeguridad {

    private static final String HASH_PLACEHOLDER_SQL =
            "$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1T5pW3vJ8sL9mN2pQ4rS6tU8vW2";

    private final RepositorioPermiso repoPermiso;
    private final RepositorioRol repoRol;
    private final RepositorioUsuario repoUsuario;
    private final PasswordEncoder passwordEncoder;

    public CargaInicialSeguridad(RepositorioPermiso repoPermiso,
                                 RepositorioRol repoRol,
                                 RepositorioUsuario repoUsuario,
                                 PasswordEncoder passwordEncoder) {
        this.repoPermiso = repoPermiso;
        this.repoRol = repoRol;
        this.repoUsuario = repoUsuario;
        this.passwordEncoder = passwordEncoder;
    }

    public void ejecutar() {
        if (repoPermiso.count() == 0) {
            sembrarPermisosYRoles();
        }
        sincronizarPermisosJefeAlmacen();
        asegurarUsuario("admin", "Admin2026*", "Administrador del Sistema",
                "admin@electromecanicaandina.com", "ADMINISTRADOR");
        asegurarUsuario("jefe.almacen", "Jefe2026*", "Carlos Mendoza (Jefe de Almacen)",
                "cmendoza@electromecanicaandina.com", "JEFE_ALMACEN");
        asegurarUsuario("almacenero", "Almacen2026*", "Luis Paredes (Operador Almacen)",
                "lparedes@electromecanicaandina.com", "ALMACENERO");
        asegurarUsuario("solicitante", "Solicita2026*", "Ana Torres (Supervisora Produccion)",
                "atorres@electromecanicaandina.com", "SOLICITANTE");
        asegurarUsuario("costos", "Costos2026*", "Jorge Ramirez (Analista de Costos)",
                "jramirez@electromecanicaandina.com", "COSTOS");
    }

    private void sembrarPermisosYRoles() {
        crearPermiso("ARTICULO_VER", "Consultar stock", "Inventario", "/api/articulos", TipoPermiso.VER, true, 11);
        crearPermiso("ARTICULO_GESTIONAR", "Crear y editar articulos", "Inventario", null, TipoPermiso.EDITAR, false, 12);
        crearPermiso("STOCK_AJUSTAR", "Ajuste de inventario", "Inventario", "/api/ajustes", TipoPermiso.CREAR, true, 13);

        crearPermiso("INGRESO_VER", "Ver recepciones", "Recepciones", "/api/ingresos", TipoPermiso.VER, true, 21);
        crearPermiso("INGRESO_CREAR", "Registrar recepcion", "Recepciones", null, TipoPermiso.CREAR, false, 22);

        crearPermiso("SOLICITUD_CREAR", "Solicitar materiales", "Despachos", "/api/solicitudes", TipoPermiso.CREAR, true, 31);
        crearPermiso("SOLICITUD_VER_PROPIAS", "Mis solicitudes", "Despachos", "/api/solicitudes/mias", TipoPermiso.VER, true, 32);
        crearPermiso("SALIDA_VER", "Ver despachos", "Despachos", "/api/salidas", TipoPermiso.VER, true, 33);
        crearPermiso("SALIDA_APROBAR", "Aprobar salida", "Despachos", null, TipoPermiso.APROBAR, false, 34);
        crearPermiso("SALIDA_ATENDER", "Despachar materiales", "Despachos", null, TipoPermiso.CREAR, false, 35);

        crearPermiso("TRANSFER_VER", "Ver transferencias", "Transferencias", "/api/transferencias", TipoPermiso.VER, true, 41);
        crearPermiso("TRANSFER_CREAR", "Registrar transferencia", "Transferencias", null, TipoPermiso.CREAR, false, 42);

        crearPermiso("KARDEX_VER", "Consultar Kardex", "Kardex y reportes", "/api/kardex", TipoPermiso.VER, true, 51);
        crearPermiso("REPORTE_STOCK_MINIMO", "Articulos bajo minimo", "Kardex y reportes", "/api/reportes/minimos", TipoPermiso.VER, true, 52);
        crearPermiso("REPORTE_VALORIZADO", "Inventario valorizado", "Kardex y reportes", "/api/reportes/valorizado", TipoPermiso.VER, true, 53);
        crearPermiso("REPORTE_VENCIMIENTOS", "Lotes por vencer", "Kardex y reportes", "/api/reportes/vencimientos", TipoPermiso.VER, true, 54);

        crearPermiso("MAESTRO_GESTIONAR", "Categorias, unidades y ubicaciones", "Maestros", "/api/maestros", TipoPermiso.VER, true, 61);
        crearPermiso("PROVEEDOR_GESTIONAR", "Proveedores", "Maestros", "/api/proveedores", TipoPermiso.VER, true, 62);

        crearPermiso("USUARIO_GESTIONAR", "Usuarios", "Seguridad", "/api/usuarios", TipoPermiso.VER, true, 71);
        crearPermiso("ROL_GESTIONAR", "Roles y permisos", "Seguridad", "/api/roles", TipoPermiso.VER, true, 72);

        Map<String, Permiso> p = new HashMap<>();
        repoPermiso.findAll().forEach(x -> p.put(x.getCodigo(), x));

        crearRol("ADMINISTRADOR", "Acceso total y gestion de usuarios", new HashSet<>(p.values()));
        crearRol("JEFE_ALMACEN", "Supervisa, aprueba salidas, ajusta inventario y gestiona usuarios/roles",
                seleccionar(p, "ARTICULO_VER", "ARTICULO_GESTIONAR", "STOCK_AJUSTAR",
                        "INGRESO_VER", "INGRESO_CREAR", "SALIDA_VER", "SALIDA_APROBAR",
                        "SALIDA_ATENDER", "TRANSFER_VER", "TRANSFER_CREAR", "KARDEX_VER",
                        "REPORTE_STOCK_MINIMO", "REPORTE_VALORIZADO", "REPORTE_VENCIMIENTOS",
                        "MAESTRO_GESTIONAR", "PROVEEDOR_GESTIONAR",
                        "USUARIO_GESTIONAR", "ROL_GESTIONAR"));
        crearRol("ALMACENERO", "Ejecuta movimientos fisicos de almacen",
                seleccionar(p, "ARTICULO_VER", "INGRESO_VER", "INGRESO_CREAR",
                        "SALIDA_VER", "SALIDA_ATENDER", "TRANSFER_VER", "TRANSFER_CREAR",
                        "KARDEX_VER", "REPORTE_STOCK_MINIMO", "REPORTE_VENCIMIENTOS"));
        crearRol("SOLICITANTE", "Solicita materiales para produccion",
                seleccionar(p, "ARTICULO_VER", "SOLICITUD_CREAR", "SOLICITUD_VER_PROPIAS"));
        crearRol("COSTOS", "Consulta Kardex y reportes valorizados",
                seleccionar(p, "ARTICULO_VER", "INGRESO_VER", "KARDEX_VER",
                        "REPORTE_VALORIZADO", "REPORTE_STOCK_MINIMO"));
    }

    private void sincronizarPermisosJefeAlmacen() {
        repoRol.findByNombre("JEFE_ALMACEN").ifPresent(rolJefe -> {
            boolean cambiado = false;
            for (String codigo : Set.of("USUARIO_GESTIONAR", "ROL_GESTIONAR")) {
                if (rolJefe.getPermisos().stream().noneMatch(pm -> codigo.equals(pm.getCodigo()))) {
                    repoPermiso.findByCodigo(codigo).ifPresent(rolJefe.getPermisos()::add);
                    cambiado = true;
                }
            }
            if (cambiado) {
                repoRol.save(rolJefe);
            }
        });
    }

    private void asegurarUsuario(String username, String rawPassword,
                                 String nombreCompleto, String email, String rolNombre) {
        var existente = repoUsuario.buscarConRolesYPermisos(username);
        if (existente.isPresent()) {
            Usuario u = existente.get();
            boolean requiereActualizar = false;
            if (u.getPasswordHash() == null || u.getPasswordHash().isBlank()
                    || HASH_PLACEHOLDER_SQL.equals(u.getPasswordHash())) {
                u.setPasswordHash(passwordEncoder.encode(rawPassword));
                requiereActualizar = true;
            }
            if ("admin".equalsIgnoreCase(username) && !u.isActivo()) {
                u.setActivo(true);
                requiereActualizar = true;
            }
            if (u.getRoles() == null || u.getRoles().isEmpty()) {
                Set<Rol> rolesActualizados = new HashSet<>();
                repoRol.findByNombre(rolNombre).ifPresent(rolesActualizados::add);
                u.setRoles(rolesActualizados);
                requiereActualizar = true;
            }
            if (requiereActualizar) {
                repoUsuario.save(u);
            }
            return;
        }

        Usuario nuevo = new Usuario();
        nuevo.setUsername(username);
        nuevo.setPasswordHash(passwordEncoder.encode(rawPassword));
        nuevo.setNombreCompleto(nombreCompleto);
        nuevo.setEmail(email);
        nuevo.setActivo(true);
        Set<Rol> roles = new HashSet<>();
        repoRol.findByNombre(rolNombre).ifPresent(roles::add);
        nuevo.setRoles(roles);
        repoUsuario.save(nuevo);
    }

    private void crearPermiso(String codigo, String nombre, String modulo,
                              String ruta, TipoPermiso tipo, boolean menu, int orden) {
        Permiso permiso = new Permiso();
        permiso.setCodigo(codigo);
        permiso.setNombre(nombre);
        permiso.setModulo(modulo);
        permiso.setRuta(ruta);
        permiso.setTipo(tipo);
        permiso.setMostrarEnMenu(menu);
        permiso.setOrden(orden);
        repoPermiso.save(permiso);
    }

    private void crearRol(String nombre, String descripcion, Set<Permiso> permisos) {
        Rol rol = new Rol();
        rol.setNombre(nombre);
        rol.setDescripcion(descripcion);
        rol.setPermisos(permisos);
        repoRol.save(rol);
    }

    private Set<Permiso> seleccionar(Map<String, Permiso> mapa, String... codigos) {
        Set<Permiso> set = new HashSet<>();
        for (String codigo : codigos) {
            set.add(mapa.get(codigo));
        }
        return set;
    }
}
