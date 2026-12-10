package com.example.inventario.Controladores;

import com.example.inventario.DTOs.UsuarioRequest;
import com.example.inventario.DTOs.UsuarioResponse;
import com.example.inventario.DTOs.UsuarioUpdateRequest;
import com.example.inventario.Servicios.ServicioUsuario;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/usuarios")
public class UsuarioController {

    private final ServicioUsuario servicioUsuario;

    public UsuarioController(ServicioUsuario servicioUsuario) {
        this.servicioUsuario = servicioUsuario;
    }

    @GetMapping
    public List<UsuarioResponse> listar() {
        return servicioUsuario.listar();
    }

    @GetMapping("/{id}")
    public UsuarioResponse buscarPorId(@PathVariable Long id) {
        return servicioUsuario.buscarPorId(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public UsuarioResponse crear(@Valid @RequestBody UsuarioRequest peticion) {
        return servicioUsuario.guardar(peticion);
    }

    @PutMapping("/{id}")
    public UsuarioResponse actualizar(@PathVariable Long id,
                                      @Valid @RequestBody UsuarioUpdateRequest peticion) {
        return servicioUsuario.actualizar(id, peticion);
    }

    @PatchMapping("/{id}/estado")
    public UsuarioResponse cambiarEstado(@PathVariable Long id,
                                         @RequestParam("activo") boolean activo) {
        return servicioUsuario.cambiarEstado(id, activo);
    }

    @DeleteMapping("/{id}")
    public UsuarioResponse desactivar(@PathVariable Long id) {
        return servicioUsuario.cambiarEstado(id, false);
    }
}
