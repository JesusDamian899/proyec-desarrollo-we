package com.example.inventario.DTOs;

import jakarta.validation.Valid;
import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;

public record IngresoLoteMultipleRequestDTO(
        @NotNull(message = "El proveedor es obligatorio")
        @Positive Integer proveedorId,

        @NotBlank(message = "El documento de referencia es obligatorio")
        @Size(max = 50) String documentoReferencia,

        LocalDateTime fechaRecepcion,

        @NotEmpty(message = "Debe incluir al menos un articulo en el ingreso")
        List<@Valid ItemIngresoDTO> items
) {
    public record ItemIngresoDTO(
            @NotNull(message = "El articulo es obligatorio") @Positive Integer articuloId,
            @NotBlank(message = "El numero de lote es obligatorio") @Size(max = 50, message = "El lote no puede superar 50 caracteres") String codigoLote,
            @NotNull(message = "La cantidad es obligatoria") @Positive(message = "La cantidad debe ser mayor a 0") BigDecimal cantidad,
            @NotNull(message = "La fecha de vencimiento es obligatoria") @FutureOrPresent(message = "La fecha de vencimiento debe ser hoy o futura") LocalDate fechaVencimiento,
            @NotNull(message = "La ubicacion es obligatoria") @Positive Long ubicacionId
    ) {}
}
