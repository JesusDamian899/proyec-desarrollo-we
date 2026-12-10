package com.example.inventario.Servicios;

import com.example.inventario.DTOs.ResumenDashboardDTO;
import com.example.inventario.Entidades.AjusteInventario;
import com.example.inventario.Entidades.AjusteInventarioDetalle;
import com.example.inventario.Entidades.Articulo;
import com.example.inventario.Entidades.Kardex;
import com.example.inventario.Repositorios.ArticuloRepository;
import com.example.inventario.Repositorios.KardexRepository;
import com.example.inventario.Repositorios.LoteRepository;
import com.example.inventario.Repositorios.SolicitudMaterialRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;

@Service
public class ReporteService {

    private static final DateTimeFormatter FMT_FECHA_HORA = DateTimeFormatter.ofPattern("dd/MM/yyyy HH:mm");
    private static final DateTimeFormatter FMT_FECHA = DateTimeFormatter.ofPattern("dd/MM/yyyy");

    private final ArticuloRepository articuloRepository;
    private final KardexRepository kardexRepository;
    private final LoteRepository loteRepository;
    private final SolicitudMaterialRepository solicitudRepository;

    public ReporteService(ArticuloRepository articuloRepository,
                          KardexRepository kardexRepository,
                          LoteRepository loteRepository,
                          SolicitudMaterialRepository solicitudRepository) {
        this.articuloRepository = articuloRepository;
        this.kardexRepository = kardexRepository;
        this.loteRepository = loteRepository;
        this.solicitudRepository = solicitudRepository;
    }

    @Transactional(readOnly = true)
    public ResumenDashboardDTO obtenerResumenDashboard() {
        List<Articulo> articulos = articuloRepository.findAll();
        BigDecimal stockTotal = articulos.stream()
                .map(a -> a.getStockActual() != null ? a.getStockActual() : BigDecimal.ZERO)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        long bajoMinimo = articulos.stream()
                .filter(a -> {
                    BigDecimal actual = a.getStockActual() != null ? a.getStockActual() : BigDecimal.ZERO;
                    BigDecimal min = a.getStockMinimo() != null ? a.getStockMinimo() : BigDecimal.ZERO;
                    return actual.compareTo(min) <= 0;
                })
                .count();

        LocalDate hoy = LocalDate.now();
        List<Kardex> movsHoy = kardexRepository.findByFechaMovimientoBetweenOrderByFechaMovimientoDescIdKardexDesc(
                hoy.atStartOfDay(), hoy.atTime(LocalTime.MAX));

        long ingresosHoy = movsHoy.stream().filter(k -> "INGRESO".equalsIgnoreCase(k.getTipoMovimiento())).count();
        long salidasHoy = movsHoy.stream().filter(k -> "SALIDA".equalsIgnoreCase(k.getTipoMovimiento())).count();
        long transferenciasHoy = movsHoy.stream().filter(k -> "TRANSFERENCIA".equalsIgnoreCase(k.getTipoMovimiento())).count();
        long ajustesHoy = movsHoy.stream()
                .filter(k -> k.getTipoMovimiento() != null && k.getTipoMovimiento().toUpperCase().startsWith("AJUSTE"))
                .count();

        long solicitudesPendientes = solicitudRepository.countByEstadoIgnoreCase("PENDIENTE");
        long lotesPorVencer = loteRepository.buscarProximosAVencer(hoy, hoy.plusDays(30)).size();

        return new ResumenDashboardDTO(
                articulos.size(), stockTotal, bajoMinimo, movsHoy.size(),
                ingresosHoy, salidasHoy, transferenciasHoy, ajustesHoy,
                solicitudesPendientes, lotesPorVencer
        );
    }

    @Transactional(readOnly = true)
    public List<Articulo> filtrarStock(Integer categoriaId, boolean soloBajoStock) {
        return articuloRepository.findAll().stream()
                .filter(a -> categoriaId == null
                        || (a.getCategoria() != null && categoriaId.equals(a.getCategoria().getIdCategoria())))
                .filter(a -> !soloBajoStock || (a.getStockActual() != null && a.getStockMinimo() != null
                        && a.getStockActual().compareTo(a.getStockMinimo()) <= 0))
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Kardex> filtrarMovimientos(LocalDate fechaInicio, LocalDate fechaFin, String tipo, Integer articuloId) {
        List<Kardex> base;
        if (fechaInicio != null && fechaFin != null) {
            base = kardexRepository.findByFechaMovimientoBetweenOrderByFechaMovimientoDescIdKardexDesc(
                    fechaInicio.atStartOfDay(), fechaFin.atTime(LocalTime.MAX));
        } else if (fechaInicio != null) {
            base = kardexRepository.findByFechaMovimientoBetweenOrderByFechaMovimientoDescIdKardexDesc(
                    fechaInicio.atStartOfDay(), LocalDateTime.now().plusDays(1));
        } else if (fechaFin != null) {
            base = kardexRepository.findByFechaMovimientoBetweenOrderByFechaMovimientoDescIdKardexDesc(
                    LocalDate.of(2000, 1, 1).atStartOfDay(), fechaFin.atTime(LocalTime.MAX));
        } else {
            base = kardexRepository.findAllByOrderByFechaMovimientoDescIdKardexDesc();
        }

        return base.stream()
                .filter(k -> tipo == null || tipo.isBlank() || "TODOS".equalsIgnoreCase(tipo)
                        || (k.getTipoMovimiento() != null && k.getTipoMovimiento().toUpperCase().contains(tipo.trim().toUpperCase())))
                .filter(k -> articuloId == null
                        || (k.getArticulo() != null && articuloId.equals(k.getArticulo().getIdArticulo())))
                .toList();
    }

    @Transactional(readOnly = true)
    public byte[] generarStockExcel(Integer categoriaId, boolean soloBajoStock) {
        List<Articulo> articulos = filtrarStock(categoriaId, soloBajoStock);
        List<String> headers = List.of(
                "Código", "Descripción", "Categoría", "Unidad", "Ubicación",
                "Stock Actual", "Stock Mínimo", "Estado");

        List<List<Object>> rows = new ArrayList<>();
        for (Articulo a : articulos) {
            boolean bajo = a.getStockActual().compareTo(a.getStockMinimo()) <= 0;
            rows.add(List.of(
                    a.getCodigoInterno(),
                    a.getDescripcion(),
                    a.getCategoria() != null ? a.getCategoria().getNombre() : "-",
                    a.getUnidadMedida() != null ? a.getUnidadMedida().getAbreviatura() : "-",
                    a.getUbicacion() != null ? a.getUbicacion().getCodigo() : "SIN UBIC.",
                    a.getStockActual(),
                    a.getStockMinimo(),
                    bajo ? "BAJO STOCK / REPOSICION" : "OPTIMO"
            ));
        }

        String sub = "Emitido: " + LocalDateTime.now().format(FMT_FECHA_HORA)
                + " | Total artículos: " + articulos.size()
                + (soloBajoStock ? " | Filtro: Solo bajo mínimo" : "");

        return ExcelWorkbookBuilder.buildSingleSheet(
                "Stock Actual",
                "ElectroMecánica Andina S.A.C. — Reporte de Stock Actual",
                sub, headers, rows);
    }

    @Transactional(readOnly = true)
    public byte[] generarStockPdf(Integer categoriaId, boolean soloBajoStock) {
        List<Articulo> articulos = filtrarStock(categoriaId, soloBajoStock);
        BigDecimal totalUnidades = articulos.stream()
                .map(Articulo::getStockActual)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        List<String> headers = List.of("Código", "Descripción", "Categoría", "Ubic.", "Stock", "Mín.", "Estado");
        float[] widths = {1.3f, 3.2f, 1.8f, 1.1f, 1.2f, 1.0f, 1.5f};

        List<List<String>> rows = new ArrayList<>();
        for (Articulo a : articulos) {
            boolean bajo = a.getStockActual().compareTo(a.getStockMinimo()) <= 0;
            String um = a.getUnidadMedida() != null ? " " + a.getUnidadMedida().getAbreviatura() : "";
            rows.add(List.of(
                    a.getCodigoInterno(),
                    a.getDescripcion(),
                    a.getCategoria() != null ? a.getCategoria().getNombre() : "-",
                    a.getUbicacion() != null ? a.getUbicacion().getCodigo() : "-",
                    a.getStockActual() + um,
                    a.getStockMinimo().toString(),
                    bajo ? "BAJO STOCK" : "ÓPTIMO"
            ));
        }

        String sub = "Fecha de emisión: " + LocalDateTime.now().format(FMT_FECHA_HORA)
                + "   |   Artículos: " + articulos.size()
                + "   |   Stock Total: " + totalUnidades + " unidades"
                + (soloBajoStock ? "   |   Solo bajo mínimo" : "");

        return PdfReportBuilder.buildTablePdf(
                "ElectroMecánica Andina S.A.C. — Reporte de Stock Actual",
                sub, headers, widths, rows);
    }

    @Transactional(readOnly = true)
    public byte[] generarMovimientosExcel(LocalDate inicio, LocalDate fin, String tipo, Integer articuloId) {
        List<Kardex> movs = filtrarMovimientos(inicio, fin, tipo, articuloId);
        List<String> headers = List.of(
                "ID", "Fecha y Hora", "Tipo Movimiento", "Documento / Referencia",
                "Código Artículo", "Descripción", "Cantidad", "Saldo Resultante", "Responsable");

        List<List<Object>> rows = new ArrayList<>();
        for (Kardex k : movs) {
            rows.add(List.of(
                    k.getIdKardex(),
                    k.getFechaMovimiento() != null ? k.getFechaMovimiento().format(FMT_FECHA_HORA) : "-",
                    k.getTipoMovimiento(),
                    k.getReferenciaDocumento() != null ? k.getReferenciaDocumento() : "-",
                    k.getArticulo() != null ? k.getArticulo().getCodigoInterno() : "-",
                    k.getArticulo() != null ? k.getArticulo().getDescripcion() : "-",
                    k.getCantidad(),
                    k.getSaldoResultante(),
                    k.getUsuario() != null ? k.getUsuario().getUsername() : "-"
            ));
        }

        String sub = "Emitido: " + LocalDateTime.now().format(FMT_FECHA_HORA)
                + " | Periodo: " + construirTextoRango(inicio, fin)
                + " | Registros: " + movs.size();

        return ExcelWorkbookBuilder.buildSingleSheet(
                "Movimientos Kardex",
                "ElectroMecánica Andina S.A.C. — Reporte de Movimientos de Inventario",
                sub, headers, rows);
    }

    @Transactional(readOnly = true)
    public byte[] generarMovimientosPdf(LocalDate inicio, LocalDate fin, String tipo, Integer articuloId) {
        List<Kardex> movs = filtrarMovimientos(inicio, fin, tipo, articuloId);
        List<String> headers = List.of("Fecha / Hora", "Tipo", "Referencia", "Artículo", "Cantidad", "Saldo", "Usuario");
        float[] widths = {1.6f, 1.3f, 2.0f, 3.0f, 1.0f, 1.0f, 1.2f};

        List<List<String>> rows = new ArrayList<>();
        for (Kardex k : movs) {
            String artText = k.getArticulo() != null
                    ? k.getArticulo().getCodigoInterno() + " - " + k.getArticulo().getDescripcion()
                    : "-";
            rows.add(List.of(
                    k.getFechaMovimiento() != null ? k.getFechaMovimiento().format(FMT_FECHA_HORA) : "-",
                    k.getTipoMovimiento(),
                    k.getReferenciaDocumento() != null ? k.getReferenciaDocumento() : "-",
                    artText,
                    k.getCantidad().toString(),
                    k.getSaldoResultante().toString(),
                    k.getUsuario() != null ? k.getUsuario().getUsername() : "-"
            ));
        }

        String sub = "Emitido: " + LocalDateTime.now().format(FMT_FECHA_HORA)
                + "   |   Periodo: " + construirTextoRango(inicio, fin)
                + "   |   Total movimientos: " + movs.size();

        return PdfReportBuilder.buildTablePdf(
                "ElectroMecánica Andina S.A.C. — Reporte de Movimientos de Inventario",
                sub, headers, widths, rows);
    }

    public byte[] generarAjustePdf(AjusteInventario ajuste) {
        List<String> headers = List.of("Código", "Descripción", "Unidad", "Stock Teórico", "Conteo Físico", "Diferencia");
        float[] widths = {1.4f, 3.4f, 1.0f, 1.4f, 1.4f, 1.4f};

        List<List<String>> rows = new ArrayList<>();
        for (AjusteInventarioDetalle d : ajuste.getDetalles()) {
            String sign = d.getDiferencia().signum() > 0 ? "+" : "";
            rows.add(List.of(
                    d.getArticulo().getCodigoInterno(),
                    d.getArticulo().getDescripcion(),
                    d.getArticulo().getUnidadMedida() != null ? d.getArticulo().getUnidadMedida().getAbreviatura() : "-",
                    d.getStockTeorico().toString(),
                    d.getStockFisico().toString(),
                    sign + d.getDiferencia().toString()
            ));
        }

        String resp = ajuste.getUsuarioResponsable() != null
                ? ajuste.getUsuarioResponsable().getNombreCompleto() + " (@" + ajuste.getUsuarioResponsable().getUsername() + ")"
                : "-";
        String sub = "Documento: " + ajuste.getCodigoDocumento()
                + "   |   Fecha: " + ajuste.getFechaAjuste().format(FMT_FECHA_HORA)
                + "\nMotivo: " + ajuste.getMotivo()
                + "   |   Responsable: " + resp
                + (ajuste.getObservaciones() != null && !ajuste.getObservaciones().isBlank()
                ? "\nObservaciones: " + ajuste.getObservaciones() : "");

        return PdfReportBuilder.buildTablePdf(
                "ElectroMecánica Andina S.A.C. — Documento de Ajuste de Inventario Físico",
                sub, headers, widths, rows);
    }

    private String construirTextoRango(LocalDate inicio, LocalDate fin) {
        if (inicio != null && fin != null) return inicio.format(FMT_FECHA) + " al " + fin.format(FMT_FECHA);
        if (inicio != null) return "Desde " + inicio.format(FMT_FECHA);
        if (fin != null) return "Hasta " + fin.format(FMT_FECHA);
        return "Histórico completo";
    }
}
