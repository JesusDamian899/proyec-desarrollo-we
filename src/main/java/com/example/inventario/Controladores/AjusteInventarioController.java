package com.example.inventario.Controladores;

import com.example.inventario.DTOs.AjusteInventarioRequestDTO;
import com.example.inventario.DTOs.AjusteInventarioResponseDTO;
import com.example.inventario.Entidades.AjusteInventario;
import com.example.inventario.Servicios.AjusteInventarioService;
import com.example.inventario.Servicios.ReporteService;
import jakarta.validation.Valid;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/ajustes")
@CrossOrigin(origins = "*")
public class AjusteInventarioController {

    private final AjusteInventarioService ajusteService;
    private final ReporteService reporteService;

    public AjusteInventarioController(AjusteInventarioService ajusteService,
                                      ReporteService reporteService) {
        this.ajusteService = ajusteService;
        this.reporteService = reporteService;
    }

    @GetMapping
    public List<AjusteInventarioResponseDTO> listar() {
        return ajusteService.listarTodos();
    }

    @GetMapping("/{id}")
    public AjusteInventarioResponseDTO buscarPorId(@PathVariable Integer id) {
        return ajusteService.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AjusteInventarioResponseDTO registrar(@Valid @RequestBody AjusteInventarioRequestDTO dto) {
        return ajusteService.registrarAjuste(dto);
    }

    @GetMapping("/{id}/pdf")
    public ResponseEntity<byte[]> descargarDocumentoPdf(@PathVariable Integer id) {
        AjusteInventario ajuste = ajusteService.obtenerEntidadPorId(id);
        byte[] pdf = reporteService.generarAjustePdf(ajuste);
        HttpHeaders headers = new HttpHeaders();
        headers.setContentType(MediaType.APPLICATION_PDF);
        headers.setContentDisposition(
                ContentDisposition.attachment().filename(ajuste.getCodigoDocumento() + ".pdf").build());
        return ResponseEntity.ok().headers(headers).body(pdf);
    }
}
