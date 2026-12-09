package com.example.inventario.DTOs;

import com.example.inventario.Entidades.SolicitudMaterial;
import com.example.inventario.Entidades.SolicitudMaterialDetalle;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public record SolicitudMaterialResponseDTO(
        Integer idSolicitud,
        String ordenProduccion,
        LocalDateTime fechaSolicitud,
        String estado,
        String observacion,
        String motivoRechazo,
        LocalDateTime fechaRespuesta,
        Long solicitanteId,
        String solicitanteUsername,
        String solicitanteNombre,
        String atiendeUsername,
        String atiendeNombre,
        List<DetalleDTO> detalles
) {
    public record DetalleDTO(
            Integer idDetalleSolicitud,
            Integer articuloId,
            String articuloCodigo,
            String articuloDescripcion,
            String unidadAbreviatura,
            BigDecimal stockActual,
            BigDecimal cantidadSolicitada
    ) {
        public static DetalleDTO desde(SolicitudMaterialDetalle d) {
            return new DetalleDTO(
                    d.getIdDetalleSolicitud(),
                    d.getArticulo().getIdArticulo(),
                    d.getArticulo().getCodigoInterno(),
                    d.getArticulo().getDescripcion(),
                    d.getArticulo().getUnidadMedida() != null ? d.getArticulo().getUnidadMedida().getAbreviatura() : "",
                    d.getArticulo().getStockActual(),
                    d.getCantidadSolicitada()
            );
        }
    }

    public static SolicitudMaterialResponseDTO desde(SolicitudMaterial s) {
        return new SolicitudMaterialResponseDTO(
                s.getIdSolicitud(),
                s.getOrdenProduccion(),
                s.getFechaSolicitud(),
                s.getEstado(),
                s.getObservacion(),
                s.getMotivoRechazo(),
                s.getFechaRespuesta(),
                s.getUsuarioSolicitante() != null ? s.getUsuarioSolicitante().getIdUsuario() : null,
                s.getUsuarioSolicitante() != null ? s.getUsuarioSolicitante().getUsername() : "",
                s.getUsuarioSolicitante() != null ? s.getUsuarioSolicitante().getNombreCompleto() : "",
                s.getUsuarioAtiende() != null ? s.getUsuarioAtiende().getUsername() : null,
                s.getUsuarioAtiende() != null ? s.getUsuarioAtiende().getNombreCompleto() : null,
                s.getDetalles().stream().map(DetalleDTO::desde).toList()
        );
    }
}
