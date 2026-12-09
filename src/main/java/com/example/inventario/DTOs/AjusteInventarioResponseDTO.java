package com.example.inventario.DTOs;

import com.example.inventario.Entidades.AjusteInventario;
import com.example.inventario.Entidades.AjusteInventarioDetalle;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record AjusteInventarioResponseDTO(
        Integer idAjuste,
        String codigoDocumento,
        LocalDateTime fechaAjuste,
        String motivo,
        String observaciones,
        String estado,
        String responsableUsername,
        String responsableNombre,
        List<DetalleDTO> detalles
) {
    public record DetalleDTO(
            Integer idDetalleAjuste,
            Integer articuloId,
            String articuloCodigo,
            String articuloDescripcion,
            String unidadAbreviatura,
            BigDecimal stockTeorico,
            BigDecimal stockFisico,
            BigDecimal diferencia
    ) {
        public static DetalleDTO desde(AjusteInventarioDetalle d) {
            return new DetalleDTO(
                    d.getIdDetalleAjuste(),
                    d.getArticulo().getIdArticulo(),
                    d.getArticulo().getCodigoInterno(),
                    d.getArticulo().getDescripcion(),
                    d.getArticulo().getUnidadMedida() != null ? d.getArticulo().getUnidadMedida().getAbreviatura() : "",
                    d.getStockTeorico(),
                    d.getStockFisico(),
                    d.getDiferencia()
            );
        }
    }

    public static AjusteInventarioResponseDTO desde(AjusteInventario a) {
        return new AjusteInventarioResponseDTO(
                a.getIdAjuste(),
                a.getCodigoDocumento(),
                a.getFechaAjuste(),
                a.getMotivo(),
                a.getObservaciones(),
                a.getEstado(),
                a.getUsuarioResponsable() != null ? a.getUsuarioResponsable().getUsername() : "",
                a.getUsuarioResponsable() != null ? a.getUsuarioResponsable().getNombreCompleto() : "",
                a.getDetalles().stream().map(DetalleDTO::desde).toList()
        );
    }
}
