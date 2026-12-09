package com.example.inventario.DTOs;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.Size;

import java.util.Set;

public record UsuarioUpdateRequest(
        @NotBlank(message = "El nombre completo es obligatorio")
        @Size(max = 100)
        String nombreCompleto,

        @Email(message = "Formato de correo invalido")
        String email,

        String password,

        Boolean activo,

        @NotEmpty(message = "Debe asignar al menos un rol")
        Set<Long> rolesIds
) {}
