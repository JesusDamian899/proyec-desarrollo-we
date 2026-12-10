package com.example.inventario.Controladores;

import com.example.inventario.DTOs.RolRequest;
import com.example.inventario.DTOs.RolResponse;
import com.example.inventario.Servicios.ServicioRol;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/roles")
public class RolController {

    private final ServicioRol servicioRol;

    public RolController(ServicioRol servicioRol) {
        this.servicioRol = servicioRol;
    }

    @GetMapping
    public List<RolResponse> listar() {
        return servicioRol.listar();
    }

    @GetMapping("/{id}")
    public RolResponse buscarPorId(@PathVariable Long id) {
        return servicioRol.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public RolResponse crear(@Valid @RequestBody RolRequest peticion) {
        return servicioRol.guardar(peticion);
    }

    @PutMapping("/{id}")
    public RolResponse actualizar(@PathVariable Long id,
                                  @Valid @RequestBody RolRequest peticion) {
        return servicioRol.actualizar(id, peticion);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void eliminar(@PathVariable Long id) {
        servicioRol.eliminar(id);
    }
}
