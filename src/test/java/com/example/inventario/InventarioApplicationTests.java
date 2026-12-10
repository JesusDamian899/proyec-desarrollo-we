package com.example.inventario;

import com.example.inventario.DTOs.*;
import com.example.inventario.Entidades.*;
import com.example.inventario.Excepciones.ReglaNegocioException;
import com.example.inventario.Servicios.*;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.util.List;
import java.util.Set;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class InventarioApplicationTests {

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private ServicioAuth servicioAuth;

    @Autowired
    private ServicioPermiso servicioPermiso;

    @Autowired
    private ServicioRol servicioRol;

    @Autowired
    private ServicioUsuario servicioUsuario;

    @Autowired
    private CategoriaService categoriaService;

    @Autowired
    private UnidadMedidaService unidadMedidaService;

    @Autowired
    private UbicacionService ubicacionService;

    @Autowired
    private ProveedorService proveedorService;

    @Autowired
    private ArticuloService articuloService;

    @Autowired
    private AlmacenService almacenService;

    @Autowired
    private KardexService kardexService;

    @Test
    void contextLoadsAndFullFlowWorks() throws Exception {
        // 1. Verificar CargaInicial (Seguridad y Maestros)
        assertEquals(20, servicioPermiso.listar().size());
        assertEquals(5, servicioRol.listar().size());
        assertFalse(servicioUsuario.listar().isEmpty());
        assertFalse(categoriaService.listarTodas().isEmpty());
        assertFalse(unidadMedidaService.listarTodas().isEmpty());
        assertTrue(ubicacionService.listarTodas().size() >= 2);
        assertFalse(proveedorService.listarTodos().isEmpty());

        // 2. Verificar Login JWT
        LoginResponse login = servicioAuth.login(new LoginRequest("admin", "Admin2026*"));
        assertNotNull(login.token());
        assertTrue(login.roles().contains("ADMINISTRADOR"));
        assertEquals(20, login.permisos().size());
        String bearer = "Bearer " + login.token();

        // 3. Crear Articulo con stock inicial 0
        Categoria cat = categoriaService.listarTodas().get(0);
        UnidadMedida um = unidadMedidaService.listarTodas().get(0);
        List<Ubicacion> ubicaciones = ubicacionService.listarTodas();
        Ubicacion ubOrigen = ubicaciones.get(0);
        Ubicacion ubDestino = ubicaciones.get(1);

        Articulo art = new Articulo();
        art.setCodigoInterno("ART-TEST-001");
        art.setDescripcion("Contactor Trifasico 32A");
        art.setCategoria(cat);
        art.setUnidadMedida(um);
        art.setUbicacion(ubOrigen);
        art.setStockMinimo(new BigDecimal("15.00"));
        art.setStockActual(BigDecimal.ZERO);

        Articulo guardado = articuloService.guardar(art);
        assertNotNull(guardado.getIdArticulo());

        // 4. Registrar dos Ingresos en lotes distintos
        MovimientoResponseDTO ing1 = almacenService.registrarIngreso(new IngresoStockRequestDTO(
                guardado.getIdArticulo(),
                "LOTE-A",
                new BigDecimal("10.00"),
                LocalDate.now().plusDays(15),
                ubOrigen.getId(),
                null,
                "GR-001-0001"));
        assertEquals(TipoMovimiento.INGRESO, ing1.tipoMovimiento());

        MovimientoResponseDTO ing2 = almacenService.registrarIngreso(new IngresoStockRequestDTO(
                guardado.getIdArticulo(),
                "LOTE-B",
                new BigDecimal("20.00"),
                LocalDate.now().plusDays(25),
                ubOrigen.getId(),
                null,
                "GR-001-0002"));
        assertEquals(TipoMovimiento.INGRESO, ing2.tipoMovimiento());

        Articulo trasIngresos = articuloService.obtenerPorId(guardado.getIdArticulo()).orElseThrow();
        assertEquals(0, new BigDecimal("30.00").compareTo(trasIngresos.getStockActual()));

        // 5. Registrar Salida FIFO (requiere 15: debe agotar LOTE-A de 10 y tomar 5 de LOTE-B)
        List<MovimientoResponseDTO> salidas = almacenService.registrarSalidaFIFO(
                new SalidaStockRequestDTO(guardado.getIdArticulo(), new BigDecimal("15.00"), "OP-2026-01", null));
        assertEquals(2, salidas.size());
        assertEquals("LOTE-A", salidas.get(0).codigoLote());
        assertEquals(0, new BigDecimal("10.00").compareTo(salidas.get(0).cantidad()));
        assertEquals("LOTE-B", salidas.get(1).codigoLote());
        assertEquals(0, new BigDecimal("5.00").compareTo(salidas.get(1).cantidad()));

        Articulo trasSalida = articuloService.obtenerPorId(guardado.getIdArticulo()).orElseThrow();
        assertEquals(0, new BigDecimal("15.00").compareTo(trasSalida.getStockActual()));

        // Como stockActual (15) <= stockMinimo (15), debe aparecer en bajo stock
        assertTrue(articuloService.listarArticulosBajoStock().stream()
                .anyMatch(a -> a.getIdArticulo().equals(guardado.getIdArticulo())));

        // 6. Registrar Transferencia del LOTE-B restante (5 unidades de ubOrigen a ubDestino)
        Long loteBId = salidas.get(1).loteId();
        MovimientoResponseDTO trf = almacenService.registrarTransferencia(
                new TransferenciaStockRequestDTO(loteBId, ubOrigen.getId(), ubDestino.getId(),
                        new BigDecimal("5.00"), "Reubicacion de estante"));
        assertEquals(TipoMovimiento.TRANSFERENCIA, trf.tipoMovimiento());

        // 7. Verificar Lotes proximos a vencer, Documentos Cabecera-Detalle y Kardex
        assertFalse(almacenService.listarLotesProximosAVencer().isEmpty());
        assertFalse(almacenService.listarDocumentosIngreso().isEmpty());
        assertFalse(almacenService.listarDocumentosSalida().isEmpty());
        assertFalse(almacenService.listarDocumentosTransferencia().isEmpty());

        List<Kardex> historialKardex = kardexService.listarPorArticulo(guardado.getIdArticulo());
        assertEquals(4, historialKardex.size());

        // 8. Verificar serializacion JSON y autorizacion HTTP con MockMvc (open-in-view=false)
        mockMvc.perform(get("/api/kardex").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/kardex/articulo/" + guardado.getIdArticulo()).header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/articulos").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/articulos/bajo-stock").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/categorias").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/unidades-medida").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/ubicaciones").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/proveedores").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/ingresos").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/salidas").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/transferencias").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/movimientos").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/lotes").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/reportes/vencimientos").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/almacen/reportes/minimos").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/usuarios").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/roles").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
        mockMvc.perform(get("/api/permisos").header("Authorization", bearer).accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isOk());
    }

    @Test
    void businessValidationsRejectDuplicatesAndInvalidData() {
        Long rolId = servicioRol.listar().get(0).idRol();

        // Username duplicado
        assertThrows(ReglaNegocioException.class, () -> servicioUsuario.guardar(
                new UsuarioRequest("admin", "ClaveSegura2026", "Duplicado", "otro@andina.com", Set.of(rolId))));

        // Email duplicado
        assertThrows(ReglaNegocioException.class, () -> servicioUsuario.guardar(
                new UsuarioRequest("nuevo.user", "ClaveSegura2026", "Duplicado Email", "admin@electromecanicaandina.com", Set.of(rolId))));

        // Categoria duplicada
        Categoria catDup = new Categoria();
        catDup.setNombre("Materiales Electricos");
        assertThrows(ReglaNegocioException.class, () -> categoriaService.guardar(catDup));

        // Unidad duplicada
        UnidadMedida umDup = new UnidadMedida();
        umDup.setNombre("Unidad Repetida");
        umDup.setAbreviatura("UND");
        assertThrows(ReglaNegocioException.class, () -> unidadMedidaService.guardar(umDup));

        // RUC invalido (menos de 11 digitos)
        Proveedor provMalRuc = new Proveedor();
        provMalRuc.setRuc("12345");
        provMalRuc.setRazonSocial("Empresa Demo SAC");
        assertThrows(IllegalArgumentException.class, () -> proveedorService.guardar(provMalRuc));

        // Stock insuficiente en salida FIFO
        Integer artId = articuloService.listarTodos().get(0).getIdArticulo();
        assertThrows(ReglaNegocioException.class, () -> almacenService.registrarSalidaFIFO(
                new SalidaStockRequestDTO(artId, new BigDecimal("999999.00"), "OP-EXC", null)));
    }

    @Test
    void rbacEnforcesAuthorizationRules() throws Exception {
        // Sin token -> 401
        mockMvc.perform(get("/api/usuarios").accept(MediaType.APPLICATION_JSON))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.estado").value(401));

        // SOLICITANTE sin permiso para ver usuarios ni gestionar articulos/maestros -> 403
        LoginResponse solicitante = servicioAuth.login(new LoginRequest("solicitante", "Solicita2026*"));
        String bearerSolicitante = "Bearer " + solicitante.token();

        mockMvc.perform(get("/api/articulos").header("Authorization", bearerSolicitante))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/usuarios").header("Authorization", bearerSolicitante))
                .andExpect(status().isForbidden())
                .andExpect(jsonPath("$.estado").value(403));

        mockMvc.perform(post("/api/articulos")
                        .header("Authorization", bearerSolicitante)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"codigoInterno\":\"NO-PERM\",\"descripcion\":\"Test\"}"))
                .andExpect(status().isForbidden());

        mockMvc.perform(post("/api/categorias")
                        .header("Authorization", bearerSolicitante)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"nombre\":\"Sin Permiso\"}"))
                .andExpect(status().isForbidden());

        // Verificar respuesta JSON 409 Conflict al intentar duplicar correo desde API REST
        LoginResponse admin = servicioAuth.login(new LoginRequest("admin", "Admin2026*"));
        String bearerAdmin = "Bearer " + admin.token();
        Long rolId = servicioRol.listar().get(0).idRol();
        mockMvc.perform(post("/api/usuarios")
                        .header("Authorization", bearerAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"username\":\"otro.usuario\",\"password\":\"ClaveSegura2026\",\"nombreCompleto\":\"Prueba\",\"email\":\"admin@electromecanicaandina.com\",\"rolesIds\":[" + rolId + "]}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.estado").value(409));

        // Verificar SPA forwarding de rutas de Angular en Spring Boot
        mockMvc.perform(get("/articulos"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/seguridad"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/solicitudes"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/ajustes"))
                .andExpect(status().isOk());
        mockMvc.perform(get("/reportes"))
                .andExpect(status().isOk());
    }

    @Test
    void allNewFunctionalRequirementsWorkEndToEnd() throws Exception {
        LoginResponse admin = servicioAuth.login(new LoginRequest("admin", "Admin2026*"));
        String bearerAdmin = "Bearer " + admin.token();

        LoginResponse solicitante = servicioAuth.login(new LoginRequest("solicitante", "Solicita2026*"));
        String bearerSol = "Bearer " + solicitante.token();

        // RF-02: Crear, modificar y eliminar rol
        Long permisoVerId = servicioPermiso.listar().get(0).idPermiso();
        RolResponse rolCreado = servicioRol.guardar(new RolRequest(
                "SUPERVISOR_CALIDAD", "Rol temporal de prueba", Set.of(permisoVerId)));
        assertNotNull(rolCreado.idRol());
        assertEquals("SUPERVISOR_CALIDAD", rolCreado.nombre());

        RolResponse rolEditado = servicioRol.actualizar(rolCreado.idRol(), new RolRequest(
                "SUPERVISOR_CALIDAD_V2", "Descripcion actualizada", Set.of(permisoVerId)));
        assertEquals("SUPERVISOR_CALIDAD_V2", rolEditado.nombre());

        servicioRol.eliminar(rolCreado.idRol());
        assertTrue(servicioRol.listar().stream().noneMatch(r -> r.idRol().equals(rolCreado.idRol())));

        // RF-03: Crear y modificar usuario
        Long rolAlmaceneroId = servicioRol.listar().stream()
                .filter(r -> "ALMACENERO".equals(r.nombre()))
                .findFirst().orElseThrow().idRol();
        UsuarioResponse usrCreado = servicioUsuario.guardar(new UsuarioRequest(
                "operario.test", "Clave2026*", "Operario Prueba", "op.test@andina.com", Set.of(rolAlmaceneroId)));
        UsuarioResponse usrEditado = servicioUsuario.actualizar(usrCreado.idUsuario(), new UsuarioUpdateRequest(
                "Operario Prueba Editado", "op.test2@andina.com", "NuevaClave2026*", true, Set.of(rolAlmaceneroId)));
        assertEquals("Operario Prueba Editado", usrEditado.nombreCompleto());
        assertEquals("op.test2@andina.com", usrEditado.email());

        // RF-06: Busqueda de articulos por lote
        mockMvc.perform(get("/api/articulos/buscar?lote=LOT-2026-001").header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigoInterno").value("EL-00101"));

        // RF-07: Ingreso multi-articulo con proveedor, documento y fecha de recepcion
        Articulo art1 = articuloService.listarTodos().get(0);
        Ubicacion ub1 = ubicacionService.listarTodas().get(0);
        Proveedor prov1 = proveedorService.listarTodos().get(0);
        String bodyMulti = """
                {
                  "proveedorId": %d,
                  "documentoReferencia": "GR-MULTI-2026",
                  "items": [
                    {
                      "articuloId": %d,
                      "codigoLote": "LOT-MULTI-01",
                      "cantidad": 6.00,
                      "fechaVencimiento": "%s",
                      "ubicacionId": %d
                    }
                  ]
                }
                """.formatted(prov1.getIdProveedor(), art1.getIdArticulo(), LocalDate.now().plusMonths(12), ub1.getId());
        mockMvc.perform(post("/api/almacen/ingresos/multiple")
                        .header("Authorization", bearerAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(bodyMulti))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$[0].codigoLote").value("LOT-MULTI-01"));

        // RF-10: Sugerencia FIFO ordenada por fechaIngreso mas antigua primero
        mockMvc.perform(get("/api/almacen/lotes/fifo/" + art1.getIdArticulo()).header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].codigoLote").isNotEmpty());

        // RF-09: Solicitudes de Produccion (crear como solicitante -> atender FIFO y rechazar)
        String solJson = """
                {
                  "ordenProduccion": "OP-TEST-RF09",
                  "observacion": "Prueba de solicitud",
                  "items": [{ "articuloId": %d, "cantidadSolicitada": 2.00 }]
                }
                """.formatted(art1.getIdArticulo());
        String solResp = mockMvc.perform(post("/api/solicitudes")
                        .header("Authorization", bearerSol)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(solJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.estado").value("PENDIENTE"))
                .andReturn().getResponse().getContentAsString();
        int idSolAtender = Integer.parseInt(solResp.replaceAll(".*\"idSolicitud\":(\\d+).*", "$1"));

        // Atender solicitud -> ejecuta salida FIFO y cambia a ATENDIDA
        mockMvc.perform(post("/api/solicitudes/" + idSolAtender + "/atender")
                        .header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("ATENDIDA"));

        // Crear otra solicitud y rechazarla -> RECHAZADA
        String solResp2 = mockMvc.perform(post("/api/solicitudes")
                        .header("Authorization", bearerSol)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(solJson))
                .andExpect(status().isCreated())
                .andReturn().getResponse().getContentAsString();
        int idSolRechazar = Integer.parseInt(solResp2.replaceAll(".*\"idSolicitud\":(\\d+).*", "$1"));

        mockMvc.perform(post("/api/solicitudes/" + idSolRechazar + "/rechazar")
                        .header("Authorization", bearerAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivoRechazo\":\"Orden reprogramada\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.estado").value("RECHAZADA"))
                .andExpect(jsonPath("$.motivoRechazo").value("Orden reprogramada"));

        // RF-13: Indicadores del panel de control
        mockMvc.perform(get("/api/reportes/resumen").header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stockTotalUnidades").isNumber())
                .andExpect(jsonPath("$.movimientosHoy").isNumber());

        // RF-14: Exportacion real en PDF (%PDF-) y Excel (.xlsx -> PK)
        byte[] stockPdf = mockMvc.perform(get("/api/reportes/stock/pdf").header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertTrue(stockPdf.length > 100);
        assertEquals('%', (char) stockPdf[0]);
        assertEquals('P', (char) stockPdf[1]);

        byte[] stockXlsx = mockMvc.perform(get("/api/reportes/stock/excel").header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertTrue(stockXlsx.length > 100);
        assertEquals('P', (char) stockXlsx[0]);
        assertEquals('K', (char) stockXlsx[1]);

        byte[] movsPdf = mockMvc.perform(get("/api/reportes/movimientos/pdf?inicio=2025-01-01&fin=2027-12-31")
                        .header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertEquals('%', (char) movsPdf[0]);

        byte[] movsXlsx = mockMvc.perform(get("/api/reportes/movimientos/excel?inicio=2025-01-01&fin=2027-12-31")
                        .header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertEquals('P', (char) movsXlsx[0]);

        // RF-15: Conteo de inventario fisico, calculo de diferencia y documento de ajuste PDF
        BigDecimal stockAntes = articuloService.obtenerPorId(art1.getIdArticulo()).orElseThrow().getStockActual();
        BigDecimal conteoFisico = stockAntes.add(new BigDecimal("3.00"));
        String ajusteJson = """
                {
                  "motivo": "Conteo ciclico mensual",
                  "observaciones": "Sobrante verificado en estante A1",
                  "items": [{ "articuloId": %d, "stockFisico": %s }]
                }
                """.formatted(art1.getIdArticulo(), conteoFisico.toPlainString());

        String ajusteResp = mockMvc.perform(post("/api/ajustes")
                        .header("Authorization", bearerAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(ajusteJson))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.codigoDocumento").isNotEmpty())
                .andExpect(jsonPath("$.detalles[0].diferencia").value(3.0))
                .andReturn().getResponse().getContentAsString();
        int idAjuste = Integer.parseInt(ajusteResp.replaceAll(".*\"idAjuste\":(\\d+).*", "$1"));

        BigDecimal stockDespues = articuloService.obtenerPorId(art1.getIdArticulo()).orElseThrow().getStockActual();
        assertEquals(0, conteoFisico.compareTo(stockDespues));

        byte[] ajustePdf = mockMvc.perform(get("/api/ajustes/" + idAjuste + "/pdf").header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsByteArray();
        assertEquals('%', (char) ajustePdf[0]);
    }

    @Test
    void strictQaSecurityEdgeCasesAndDatabaseIntegrity() throws Exception {
        LoginResponse admin = servicioAuth.login(new LoginRequest("admin", "Admin2026*"));
        String bearerAdmin = "Bearer " + admin.token();

        LoginResponse solicitante = servicioAuth.login(new LoginRequest("solicitante", "Solicita2026*"));
        String bearerSol = "Bearer " + solicitante.token();

        LoginResponse costos = servicioAuth.login(new LoginRequest("costos", "Costos2026*"));
        String bearerCostos = "Bearer " + costos.token();

        LoginResponse almacenero = servicioAuth.login(new LoginRequest("almacenero", "Almacen2026*"));
        String bearerAlmacen = "Bearer " + almacenero.token();

        // 1. Proteccion contra desactivacion de cuenta principal admin -> 409 Conflict
        assertThrows(ReglaNegocioException.class, () -> servicioUsuario.cambiarEstado(admin.idUsuario(), false));

        // 2. Matriz RBAC estricta (RF-02, RF-09, RF-15):
        // SOLICITANTE no puede atender/rechazar solicitudes ni acceder a ajustes, roles ni reportes
        mockMvc.perform(get("/api/ajustes").header("Authorization", bearerSol))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reportes/stock").header("Authorization", bearerSol))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/reportes/stock/pdf").header("Authorization", bearerSol))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/solicitudes/1/atender").header("Authorization", bearerSol))
                .andExpect(status().isForbidden());
        mockMvc.perform(get("/api/roles").header("Authorization", bearerSol))
                .andExpect(status().isForbidden());

        // ALMACENERO no puede acceder a /api/ajustes (exclusivo de STOCK_AJUSTAR: ADMIN / JEFE_ALMACEN)
        // ni crear solicitudes de produccion (exclusivo de SOLICITUD_CREAR: PRODUCCION / ADMIN)
        mockMvc.perform(get("/api/ajustes").header("Authorization", bearerAlmacen))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/solicitudes")
                        .header("Authorization", bearerAlmacen)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"ordenProduccion\":\"OP-NO\",\"items\":[{\"articuloId\":1,\"cantidadSolicitada\":1}]}"))
                .andExpect(status().isForbidden());

        // COSTOS solo lectura: prohibido escribir ingresos, salidas, solicitudes o ajustes
        mockMvc.perform(get("/api/ajustes").header("Authorization", bearerCostos))
                .andExpect(status().isForbidden());
        mockMvc.perform(post("/api/almacen/ingresos")
                        .header("Authorization", bearerCostos)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"articuloId\":1,\"codigoLote\":\"NO\",\"cantidad\":1,\"fechaVencimiento\":\"2027-01-01\",\"ubicacionId\":1}"))
                .andExpect(status().isForbidden());

        // 3. Validacion RF-04: Articulo sin ubicacion o con stock negativo -> 400 Bad Request
        Categoria cat = categoriaService.listarTodas().get(0);
        UnidadMedida um = unidadMedidaService.listarTodas().get(0);
        Ubicacion ub = ubicacionService.listarTodas().get(0);

        Articulo sinUbic = new Articulo();
        sinUbic.setCodigoInterno("ERR-SIN-UBIC");
        sinUbic.setDescripcion("Sin ubicacion");
        sinUbic.setCategoria(cat);
        sinUbic.setUnidadMedida(um);
        sinUbic.setStockMinimo(BigDecimal.ONE);
        sinUbic.setStockActual(BigDecimal.ZERO);
        assertThrows(IllegalArgumentException.class, () -> articuloService.guardar(sinUbic));

        Articulo stockNeg = new Articulo();
        stockNeg.setCodigoInterno("ERR-NEG");
        stockNeg.setDescripcion("Stock negativo");
        stockNeg.setCategoria(cat);
        stockNeg.setUnidadMedida(um);
        stockNeg.setUbicacion(ub);
        stockNeg.setStockMinimo(new BigDecimal("-5.00"));
        stockNeg.setStockActual(BigDecimal.ZERO);
        assertThrows(IllegalArgumentException.class, () -> articuloService.guardar(stockNeg));

        // 4. Integridad BD: Fecha de recepcion personalizada (RF-07) sincronizada en Kardex y Reporte por fechas (RF-14)
        Articulo artIntegridad = new Articulo();
        artIntegridad.setCodigoInterno("QA-INT-001");
        artIntegridad.setDescripcion("Articulo Integridad BD");
        artIntegridad.setCategoria(cat);
        artIntegridad.setUnidadMedida(um);
        artIntegridad.setUbicacion(ub);
        artIntegridad.setStockMinimo(new BigDecimal("5.00"));
        artIntegridad.setStockActual(BigDecimal.ZERO);
        artIntegridad = articuloService.guardar(artIntegridad);

        java.time.LocalDateTime fechaCustom = java.time.LocalDateTime.of(2026, 6, 15, 10, 30);
        almacenService.registrarIngreso(new IngresoStockRequestDTO(
                artIntegridad.getIdArticulo(), "LOT-QA-JUN", new BigDecimal("20.00"),
                LocalDate.now().plusMonths(12), ub.getId(), null, "GR-QA-JUN", fechaCustom));

        mockMvc.perform(get("/api/reportes/movimientos?inicio=2026-06-15&fin=2026-06-15&articuloId=" + artIntegridad.getIdArticulo())
                        .header("Authorization", bearerAdmin))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].referenciaDocumento").value("GR-QA-JUN"));

        // 5. Integridad BD completa: suma de lotes == articulo.stockActual tras Ingreso, Salida FIFO, Transferencia y Ajuste
        almacenService.registrarSalidaFIFO(new SalidaStockRequestDTO(
                artIntegridad.getIdArticulo(), new BigDecimal("7.00"), "OP-QA-INT", null));

        // Ajuste negativo (13 -> 10)
        mockMvc.perform(post("/api/ajustes")
                        .header("Authorization", bearerAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"Conteo QA\",\"items\":[{\"articuloId\":" + artIntegridad.getIdArticulo() + ",\"stockFisico\":10.00}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.detalles[0].diferencia").value(-3.0));

        // Ajuste positivo (10 -> 14)
        mockMvc.perform(post("/api/ajustes")
                        .header("Authorization", bearerAdmin)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"motivo\":\"Hallazgo QA\",\"items\":[{\"articuloId\":" + artIntegridad.getIdArticulo() + ",\"stockFisico\":14.00}]}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.detalles[0].diferencia").value(4.0));

        Articulo artFinal = articuloService.obtenerPorId(artIntegridad.getIdArticulo()).orElseThrow();
        BigDecimal sumaLotes = almacenService.sugerirLotesFIFO(artIntegridad.getIdArticulo()).stream()
                .map(LoteResponseDTO::cantidad)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        assertEquals(0, new BigDecimal("14.00").compareTo(artFinal.getStockActual()));
        assertEquals(0, artFinal.getStockActual().compareTo(sumaLotes),
                "La suma de saldos en lotes debe coincidir exactamente con Articulo.stockActual");

        // Verificar que ultimo registro de Kardex tenga saldoResultante == 14.00
        List<Kardex> kdxFinal = kardexService.listarPorArticulo(artIntegridad.getIdArticulo());
        assertEquals(0, new BigDecimal("14.00").compareTo(kdxFinal.get(0).getSaldoResultante()));
    }
}
