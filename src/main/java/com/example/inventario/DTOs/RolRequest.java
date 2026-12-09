package com.example.inventario.DTOs;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record RolRequest(
        @NotBlank(message = "El nombre del rol es obligatorio")
        @Size(min = 3, max = 40, message = "El nombre del rol debe tener entre 3 y 40 caracteres")
        String nombre,

        @Size(max = 150, message = "La descripcion no puede superar 150 caracteres")
        String descripcion,

        @NotEmpty(message = "Debe asignar al menos un permiso al rol")
        Set<Long> permisosIds
) {}
