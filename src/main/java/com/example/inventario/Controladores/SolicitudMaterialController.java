package com.example.inventario.Controladores;

import com.example.inventario.DTOs.RechazoSolicitudDTO;
import com.example.inventario.DTOs.SolicitudMaterialRequestDTO;
import com.example.inventario.DTOs.SolicitudMaterialResponseDTO;
import com.example.inventario.Servicios.SolicitudMaterialService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/solicitudes")
@CrossOrigin(origins = "*")
public class SolicitudMaterialController {

    private final SolicitudMaterialService solicitudService;

    public SolicitudMaterialController(SolicitudMaterialService solicitudService) {
        this.solicitudService = solicitudService;
    }

    @GetMapping
    public List<SolicitudMaterialResponseDTO> listar(Authentication auth) {
        boolean puedeVerTodas = auth != null && auth.getAuthorities().stream()
                .anyMatch(a -> {
                    String perm = a.getAuthority();
                    return "SALIDA_VER".equals(perm)
                            || "SALIDA_ATENDER".equals(perm)
                            || "SALIDA_APROBAR".equals(perm)
                            || "ROLE_ADMINISTRADOR".equals(perm);
                });
        return puedeVerTodas ? solicitudService.listarTodas() : solicitudService.listarPropias();
    }

    @GetMapping("/mias")
    public List<SolicitudMaterialResponseDTO> listarMias() {
        return solicitudService.listarPropias();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public SolicitudMaterialResponseDTO crear(@Valid @RequestBody SolicitudMaterialRequestDTO dto) {
        return solicitudService.crear(dto);
    }

    @PostMapping("/{id}/atender")
    public SolicitudMaterialResponseDTO atender(@PathVariable Integer id) {
        return solicitudService.atender(id);
    }

    @PostMapping("/{id}/rechazar")
    public SolicitudMaterialResponseDTO rechazar(@PathVariable Integer id,
                                                 @Valid @RequestBody RechazoSolicitudDTO dto) {
        return solicitudService.rechazar(id, dto.motivoRechazo());
    }
}
