package com.example.inventario.DTOs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.util.List;

public record SolicitudMaterialRequestDTO(
        @NotBlank(message = "La orden de produccion es obligatoria")
        @Size(max = 50) String ordenProduccion,

        @Size(max = 255) String observacion,

        @NotEmpty(message = "Debe solicitar al menos un articulo")
        List<@Valid ItemSolicitudDTO> items
) {
    public record ItemSolicitudDTO(
            @NotNull @Positive Integer articuloId,
            @NotNull @Positive BigDecimal cantidadSolicitada
    ) {}
}
