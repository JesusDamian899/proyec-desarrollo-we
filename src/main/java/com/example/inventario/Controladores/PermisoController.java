package com.example.inventario.Controladores;

import com.example.inventario.DTOs.PermisoResponse;
import com.example.inventario.Servicios.ServicioPermiso;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/permisos")
public class PermisoController {

    private final ServicioPermiso servicioPermiso;

    public PermisoController(ServicioPermiso servicioPermiso) {
        this.servicioPermiso = servicioPermiso;
    }

    @GetMapping
    public List<PermisoResponse> listar() {
        return servicioPermiso.listar();
    }

    @GetMapping("/{id}")
    public PermisoResponse buscarPorId(@PathVariable Long id) {
        return servicioPermiso.buscarPorId(id);
    }
}
