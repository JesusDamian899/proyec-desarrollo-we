package com.example.inventario.DTOs;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

public record RechazoSolicitudDTO(
        @NotBlank(message = "El motivo de rechazo es obligatorio")
        @Size(max = 255) String motivoRechazo
) {}
