package com.example.inventario.DTOs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record AjusteInventarioRequestDTO(
        @NotBlank(message = "El motivo del ajuste es obligatorio")
        @Size(max = 150) String motivo,

        @Size(max = 300) String observaciones,

        @NotEmpty(message = "Debe registrar el conteo fisico de al menos un articulo")
        List<@Valid ItemConteoDTO> items
) {
    public record ItemConteoDTO(
            @NotNull @Positive Integer articuloId,
            @NotNull @DecimalMin(value = "0.00", message = "El stock fisico no puede ser negativo") BigDecimal stockFisico
    ) {}
}
