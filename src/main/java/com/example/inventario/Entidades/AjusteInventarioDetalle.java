package com.example.inventario.Entidades;

import com.fasterxml.jackson.annotation.JsonIgnore;
import jakarta.persistence.*;
import java.math.BigDecimal;

@Entity
@Table(name = "ajuste_inventario_detalle")
public class AjusteInventarioDetalle {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_detalle_ajuste")
    private Integer idDetalleAjuste;

    @JsonIgnore
    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_ajuste", nullable = false)
    private AjusteInventario ajuste;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_articulo", nullable = false)
    private Articulo articulo;

    @Column(name = "stock_teorico", nullable = false, precision = 10, scale = 2)
    private BigDecimal stockTeorico;

    @Column(name = "stock_fisico", nullable = false, precision = 10, scale = 2)
    private BigDecimal stockFisico;

    @Column(name = "diferencia", nullable = false, precision = 10, scale = 2)
    private BigDecimal diferencia;

    public AjusteInventarioDetalle() {}

    public Integer getIdDetalleAjuste() { return idDetalleAjuste; }
    public void setIdDetalleAjuste(Integer idDetalleAjuste) { this.idDetalleAjuste = idDetalleAjuste; }

    public AjusteInventario getAjuste() { return ajuste; }
    public void setAjuste(AjusteInventario ajuste) { this.ajuste = ajuste; }

    public Articulo getArticulo() { return articulo; }
    public void setArticulo(Articulo articulo) { this.articulo = articulo; }

    public BigDecimal getStockTeorico() { return stockTeorico; }
    public void setStockTeorico(BigDecimal stockTeorico) { this.stockTeorico = stockTeorico; }

    public BigDecimal getStockFisico() { return stockFisico; }
    public void setStockFisico(BigDecimal stockFisico) { this.stockFisico = stockFisico; }

    public BigDecimal getDiferencia() { return diferencia; }
    public void setDiferencia(BigDecimal diferencia) { this.diferencia = diferencia; }
}
