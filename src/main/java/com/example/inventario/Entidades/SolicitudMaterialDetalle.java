package com.example.inventario.Entidades;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "solicitud_material_detalle")
public class SolicitudMaterialDetalle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_detalle_solicitud")
    private Integer idDetalleSolicitud;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_solicitud", nullable = false)
    private SolicitudMaterial solicitud;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_articulo", nullable = false)
    private Articulo articulo;

    @Column(name = "cantidad_solicitada", nullable = false, precision = 10, scale = 2)
    private BigDecimal cantidadSolicitada;

    public SolicitudMaterialDetalle() {}

    public Integer getIdDetalleSolicitud() { return idDetalleSolicitud; }
    public void setIdDetalleSolicitud(Integer idDetalleSolicitud) { this.idDetalleSolicitud = idDetalleSolicitud; }

    public SolicitudMaterial getSolicitud() { return solicitud; }
    public void setSolicitud(SolicitudMaterial solicitud) { this.solicitud = solicitud; }

    public Articulo getArticulo() { return articulo; }
    public void setArticulo(Articulo articulo) { this.articulo = articulo; }

    public BigDecimal getCantidadSolicitada() { return cantidadSolicitada; }
    public void setCantidadSolicitada(BigDecimal cantidadSolicitada) { this.cantidadSolicitada = cantidadSolicitada; }
}
