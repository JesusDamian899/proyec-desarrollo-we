package com.example.inventario.DTOs;

import java.math.BigDecimal;

public record ResumenDashboardDTO(
        long totalArticulos,
        BigDecimal stockTotalUnidades,
        long articulosBajoMinimo,
        long movimientosHoy,
        long ingresosHoy,
        long salidasHoy,
        long transferenciasHoy,
        long ajustesHoy,
        long solicitudesPendientes,
        long lotesPorVencer
) {}
