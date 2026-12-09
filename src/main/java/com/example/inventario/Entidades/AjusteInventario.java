package com.example.inventario.Entidades;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

@Entity
@Table(name = "ajuste_inventario")
public class AjusteInventario {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_ajuste")
    private Integer idAjuste;

    @Column(name = "codigo_documento", nullable = false, unique = true, length = 40)
    private String codigoDocumento;

    @Column(name = "fecha_ajuste", nullable = false)
    private LocalDateTime fechaAjuste = LocalDateTime.now();

    @Column(name = "motivo", nullable = false, length = 150)
    private String motivo;

    @Column(name = "observaciones", length = 300)
    private String observaciones;

    @Column(name = "estado", nullable = false, length = 20)
    private String estado = "APLICADO";

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuarioResponsable;

    @OneToMany(mappedBy = "ajuste", cascade = CascadeType.ALL, orphanRemoval = true)
    private List<AjusteInventarioDetalle> detalles = new ArrayList<>();

    public AjusteInventario() {}

    public Integer getIdAjuste() { return idAjuste; }
    public void setIdAjuste(Integer idAjuste) { this.idAjuste = idAjuste; }

    public String getCodigoDocumento() { return codigoDocumento; }
    public void setCodigoDocumento(String codigoDocumento) { this.codigoDocumento = codigoDocumento; }

    public LocalDateTime getFechaAjuste() { return fechaAjuste; }
    public void setFechaAjuste(LocalDateTime fechaAjuste) { this.fechaAjuste = fechaAjuste; }

    public String getMotivo() { return motivo; }
    public void setMotivo(String motivo) { this.motivo = motivo; }

    public String getObservaciones() { return observaciones; }
    public void setObservaciones(String observaciones) { this.observaciones = observaciones; }

    public String getEstado() { return estado; }
    public void setEstado(String estado) { this.estado = estado; }

    public Usuario getUsuarioResponsable() { return usuarioResponsable; }
    public void setUsuarioResponsable(Usuario usuarioResponsable) { this.usuarioResponsable = usuarioResponsable; }

    public List<AjusteInventarioDetalle> getDetalles() { return detalles; }
    public void setDetalles(List<AjusteInventarioDetalle> detalles) { this.detalles = detalles; }
}
