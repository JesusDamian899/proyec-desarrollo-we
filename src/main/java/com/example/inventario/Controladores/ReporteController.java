package com.example.inventario.Controladores;

import com.example.inventario.DTOs.ResumenDashboardDTO;
import com.example.inventario.Entidades.Kardex;
import com.example.inventario.Servicios.ReporteService;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/reportes")
@CrossOrigin(origins = "*")
public class ReporteController {

    private static final MediaType MEDIA_XLSX = MediaType.parseMediaType(
            "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet");

    private final ReporteService reporteService;

    public ReporteController(ReporteService reporteService) {
        this.reporteService = reporteService;
    }

    @GetMapping("/resumen")
    public ResumenDashboardDTO resumenDashboard() {
        return reporteService.obtenerResumenDashboard();
    }

    @GetMapping("/movimientos")
    public List<Kardex> listarMovimientosFiltrados(
            @RequestParam(value = "inicio", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(value = "fin", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin,
            @RequestParam(value = "tipo", required = false) String tipo,
            @RequestParam(value = "articuloId", required = false) Integer articuloId) {
        return reporteService.filtrarMovimientos(inicio, fin, tipo, articuloId);
    }

    @GetMapping("/stock/pdf")
    public ResponseEntity<byte[]> descargarStockPdf(
            @RequestParam(value = "categoriaId", required = false) Integer categoriaId,
            @RequestParam(value = "soloBajoStock", defaultValue = "false") boolean soloBajoStock) {
        byte[] pdf = reporteService.generarStockPdf(categoriaId, soloBajoStock);
        String filename = "reporte_stock_" + LocalDate.now() + ".pdf";
        return archivo(pdf, MediaType.APPLICATION_PDF, filename);
    }

    @GetMapping("/stock/excel")
    public ResponseEntity<byte[]> descargarStockExcel(
            @RequestParam(value = "categoriaId", required = false) Integer categoriaId,
            @RequestParam(value = "soloBajoStock", defaultValue = "false") boolean soloBajoStock) {
        byte[] xlsx = reporteService.generarStockExcel(categoriaId, soloBajoStock);
        String filename = "reporte_stock_" + LocalDate.now() + ".xlsx";
        return archivo(xlsx, MEDIA_XLSX, filename);
    }

    @GetMapping("/movimientos/pdf")
    public ResponseEntity<byte[]> descargarMovimientosPdf(
            @RequestParam(value = "inicio", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(value = "fin", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin,
            @RequestParam(value = "tipo", required = false) String tipo,
            @RequestParam(value = "articuloId", required = false) Integer articuloId) {
        byte[] pdf = reporteService.generarMovimientosPdf(inicio, fin, tipo, articuloId);
        String filename = "reporte_movimientos_" + LocalDate.now() + ".pdf";
        return archivo(pdf, MediaType.APPLICATION_PDF, filename);
    }

    @GetMapping("/movimientos/excel")
    public ResponseEntity<byte[]> descargarMovimientosExcel(
            @RequestParam(value = "inicio", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate inicio,
            @RequestParam(value = "fin", required = false) @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate fin,
            @RequestParam(value = "tipo", required = false) String tipo,
            @RequestParam(value = "articuloId", required = false) Integer articuloId) {
        byte[] xlsx = reporteService.generarMovimientosExcel(inicio, fin, tipo, articuloId);
        String filename = "reporte_movimientos_" + LocalDate.now() + ".xlsx";
        return archivo(xlsx, MEDIA_XLSX, filename);
    }

    private ResponseEntity<byte[]> archivo(byte[] bytes, MediaType type, String filename) {
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(type);
        headers.setContentDisposition(ContentDisposition.attachment().filename(filename).build());
        return ResponseEntity.ok().headers(headers).body(bytes);
    }
}
