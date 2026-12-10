package com.example.inventario.Config;

import com.example.inventario.DTOs.IngresoStockRequestDTO;
import com.example.inventario.DTOs.SolicitudMaterialRequestDTO;
import com.example.inventario.Entidades.*;
import com.example.inventario.Repositorios.*;
import com.example.inventario.Servicios.AlmacenService;
import com.example.inventario.Servicios.SolicitudMaterialService;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;

/**
 * Inicialización idempotente de catálogos maestros, artículos, lotes y solicitud demo.
 */
@Component
public class CargaInicialInventario {

    private final CategoriaRepository repoCategoria;
    private final UnidadMedidaRepository repoUnidadMedida;
    private final UbicacionRepository repoUbicacion;
    private final ProveedorRepository repoProveedor;
    private final ArticuloRepository repoArticulo;
    private final SolicitudMaterialRepository repoSolicitud;
    private final RepositorioUsuario repoUsuario;
    private final AlmacenService almacenService;
    private final SolicitudMaterialService solicitudService;

    public CargaInicialInventario(CategoriaRepository repoCategoria,
                                  UnidadMedidaRepository repoUnidadMedida,
                                  UbicacionRepository repoUbicacion,
                                  ProveedorRepository repoProveedor,
                                  ArticuloRepository repoArticulo,
                                  SolicitudMaterialRepository repoSolicitud,
                                  RepositorioUsuario repoUsuario,
                                  AlmacenService almacenService,
                                  SolicitudMaterialService solicitudService) {
        this.repoCategoria = repoCategoria;
        this.repoUnidadMedida = repoUnidadMedida;
        this.repoUbicacion = repoUbicacion;
        this.repoProveedor = repoProveedor;
        this.repoArticulo = repoArticulo;
        this.repoSolicitud = repoSolicitud;
        this.repoUsuario = repoUsuario;
        this.almacenService = almacenService;
        this.solicitudService = solicitudService;
    }

    public void ejecutar() {
        if (repoCategoria.count() == 0) {
            crearCategoria("Materiales Electricos");
            crearCategoria("Componentes Mecanicos");
            crearCategoria("Herramientas e Insumos");
            crearCategoria("Equipos de Proteccion (EPP)");
        }
        if (repoUnidadMedida.count() == 0) {
            crearUnidad("Unidad", "UND");
            crearUnidad("Metro", "M");
            crearUnidad("Kilogramo", "KG");
            crearUnidad("Litro", "LT");
            crearUnidad("Rollo", "RLL");
        }
        if (repoUbicacion.count() == 0) {
            crearUbicacion("Almacen Principal - Estante A1", "ALM-A1", "ESTANTERIA");
            crearUbicacion("Almacen Principal - Estante B1", "ALM-B1", "ESTANTERIA");
            crearUbicacion("Zona de Recepcion", "REC-01", "RECEPCION");
            crearUbicacion("Planta de Produccion", "PROD-01", "PRODUCCION");
        }
        if (repoProveedor.count() == 0) {
            crearProveedor("Suministros Industriales Andinos SAC", "20512345678", "ventas@suministrosandinos.pe");
            crearProveedor("Importadora Electromecanica Peru SAA", "20609876543", "contacto@imep.com.pe");
            crearProveedor("Ferreyros Industrial Corp SAC", "20100028698", "atencion@ferreyrosind.pe");
        }
        if (repoArticulo.count() == 0) {
            sembrarArticulosYLotes();
        }
    }

    private void sembrarArticulosYLotes() {
        List<Categoria> cats = repoCategoria.findAll();
        List<UnidadMedida> ums = repoUnidadMedida.findAll();
        List<Ubicacion> ubs = repoUbicacion.findAll();
        List<Proveedor> provs = repoProveedor.findAll();
        if (cats.isEmpty() || ums.isEmpty() || ubs.isEmpty() || provs.isEmpty()) return;

        Articulo a1 = crearArticulo("EL-00101", "Interruptor Termomagnetico Trifasico 63A",
                cats.get(0), ums.get(0), ubs.get(0), new BigDecimal("10.00"));
        Articulo a2 = crearArticulo("EL-00102", "Cable THW-90 12 AWG Indeco (Rollo 100m)",
                cats.get(0), ums.get(4 % ums.size()), ubs.get(0), new BigDecimal("8.00"));
        Articulo a3 = crearArticulo("MC-00201", "Rodamiento Rigido de Bolas SKF 6205-2RSH",
                cats.get(1 % cats.size()), ums.get(0), ubs.get(1 % ubs.size()), new BigDecimal("20.00"));
        Articulo a4 = crearArticulo("IN-00301", "Lubricante Dielectrico Industrial WD-40",
                cats.get(2 % cats.size()), ums.get(3 % ums.size()), ubs.get(1 % ubs.size()), new BigDecimal("15.00"));
        Articulo a5 = crearArticulo("EP-00401", "Guantes Dielectricos Clase 00 Certificados",
                cats.get(3 % cats.size()), ums.get(0), ubs.get(0), new BigDecimal("12.00"));

        almacenService.registrarIngreso(new IngresoStockRequestDTO(
                a1.getIdArticulo(), "LOT-2026-001", new BigDecimal("25.00"),
                LocalDate.now().plusMonths(18), ubs.get(0).getId(), provs.get(0).getIdProveedor(), "GR-001-00451"));
        almacenService.registrarIngreso(new IngresoStockRequestDTO(
                a2.getIdArticulo(), "LOT-2026-002", new BigDecimal("14.00"),
                LocalDate.now().plusMonths(24), ubs.get(0).getId(), provs.get(1 % provs.size()).getIdProveedor(), "GR-001-00452"));
        almacenService.registrarIngreso(new IngresoStockRequestDTO(
                a3.getIdArticulo(), "LOT-2026-003", new BigDecimal("12.00"),
                LocalDate.now().plusDays(20), ubs.get(1 % ubs.size()).getId(), provs.get(0).getIdProveedor(), "GR-001-00453"));
        almacenService.registrarIngreso(new IngresoStockRequestDTO(
                a4.getIdArticulo(), "LOT-2026-004", new BigDecimal("30.00"),
                LocalDate.now().plusDays(15), ubs.get(1 % ubs.size()).getId(), provs.get(2 % provs.size()).getIdProveedor(), "GR-001-00454"));
        almacenService.registrarIngreso(new IngresoStockRequestDTO(
                a5.getIdArticulo(), "LOT-2026-005", new BigDecimal("8.00"),
                LocalDate.now().plusMonths(6), ubs.get(0).getId(), provs.get(1 % provs.size()).getIdProveedor(), "GR-001-00455"));

        if (repoSolicitud.count() == 0) {
            repoUsuario.findByUsername("solicitante").ifPresent(solUser ->
                    solicitudService.crearParaUsuario(
                            new SolicitudMaterialRequestDTO(
                                    "OP-2026-088",
                                    "Insumos para ensamblaje de tablero electrico linea B",
                                    List.of(
                                            new SolicitudMaterialRequestDTO.ItemSolicitudDTO(a1.getIdArticulo(), new BigDecimal("4.00")),
                                            new SolicitudMaterialRequestDTO.ItemSolicitudDTO(a2.getIdArticulo(), new BigDecimal("2.00"))
                                    )),
                            solUser));
        }
    }

    private Articulo crearArticulo(String codigo, String descripcion, Categoria cat,
                                   UnidadMedida um, Ubicacion ub, BigDecimal stockMinimo) {
        Articulo a = new Articulo();
        a.setCodigoInterno(codigo);
        a.setDescripcion(descripcion);
        a.setCategoria(cat);
        a.setUnidadMedida(um);
        a.setUbicacion(ub);
        a.setStockMinimo(stockMinimo);
        a.setStockActual(BigDecimal.ZERO);
        return repoArticulo.save(a);
    }

    private void crearCategoria(String nombre) {
        Categoria c = new Categoria();
        c.setNombre(nombre);
        repoCategoria.save(c);
    }

    private void crearUnidad(String nombre, String abreviatura) {
        UnidadMedida um = new UnidadMedida();
        um.setNombre(nombre);
        um.setAbreviatura(abreviatura);
        repoUnidadMedida.save(um);
    }

    private void crearUbicacion(String nombre, String codigo, String tipo) {
        Ubicacion u = new Ubicacion();
        u.setNombre(nombre);
        u.setCodigo(codigo);
        u.setTipo(tipo);
        repoUbicacion.save(u);
    }

    private void crearProveedor(String razonSocial, String ruc, String contacto) {
        Proveedor p = new Proveedor();
        p.setRazonSocial(razonSocial);
        p.setRuc(ruc);
        p.setContacto(contacto);
        repoProveedor.save(p);
    }
}
