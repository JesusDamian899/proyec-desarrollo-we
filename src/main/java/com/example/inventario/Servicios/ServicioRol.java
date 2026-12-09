package com.example.inventario.Servicios;

import com.example.inventario.DTOs.RolRequest;
import com.example.inventario.DTOs.RolResponse;

import java.util.List;

public interface ServicioRol {
    List<RolResponse> listar();
    RolResponse buscarPorId(Long id);
    RolResponse guardar(RolRequest peticion);
    RolResponse actualizar(Long id, RolRequest peticion);
    void eliminar(Long id);
}
