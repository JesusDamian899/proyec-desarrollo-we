package com.example.inventario.DTOs;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;

public record IngresoStockRequestDTO(
        @NotNull(message = "El articulo es obligatorio") @Positive Integer articuloId,
        @NotBlank(message = "El numero de lote es obligatorio") @Size(max = 50, message = "El lote no puede superar 50 caracteres") String codigoLote,
        @NotNull(message = "La cantidad es obligatoria") @Positive(message = "La cantidad debe ser mayor a 0") BigDecimal cantidad,
        @NotNull(message = "La fecha de vencimiento es obligatoria") @FutureOrPresent(message = "La fecha de vencimiento debe ser hoy o futura") LocalDate fechaVencimiento,
        @NotNull(message = "La ubicacion destino es obligatoria") @Positive Long ubicacionId,
        Integer proveedorId,
        @Size(max = 50) String documentoReferencia,
        LocalDateTime fechaRecepcion) {

    public IngresoStockRequestDTO(
            Integer articuloId,
            String codigoLote,
            BigDecimal cantidad,
            LocalDate fechaVencimiento,
            Long ubicacionId,
            Integer proveedorId,
            String documentoReferencia) {
        this(articuloId, codigoLote, cantidad, fechaVencimiento, ubicacionId, proveedorId, documentoReferencia, null);
    }

    public IngresoStockRequestDTO(
            Integer articuloId,
            String codigoLote,
            BigDecimal cantidad,
            LocalDate fechaVencimiento,
            Long ubicacionId) {
        this(articuloId, codigoLote, cantidad, fechaVencimiento, ubicacionId, null, null, null);
    }
}

