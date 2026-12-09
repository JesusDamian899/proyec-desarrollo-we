package com.example.inventario.Repositorios;

import com.example.inventario.Entidades.SolicitudMaterial;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface SolicitudMaterialRepository extends JpaRepository<SolicitudMaterial, Integer> {

    @EntityGraph(attributePaths = {
            "usuarioSolicitante",
            "usuarioAtiende",
            "detalles",
            "detalles.articulo",
            "detalles.articulo.unidadMedida"
    })
    List<SolicitudMaterial> findAllByOrderByFechaSolicitudDesc();

    @EntityGraph(attributePaths = {
            "usuarioSolicitante",
            "usuarioAtiende",
            "detalles",
            "detalles.articulo",
            "detalles.articulo.unidadMedida"
    })
    List<SolicitudMaterial> findByUsuarioSolicitante_IdUsuarioOrderByFechaSolicitudDesc(Long idUsuario);

    @Override
    @EntityGraph(attributePaths = {
            "usuarioSolicitante",
            "usuarioAtiende",
            "detalles",
            "detalles.articulo",
            "detalles.articulo.unidadMedida"
    })
    Optional<SolicitudMaterial> findById(Integer id);

    long countByEstadoIgnoreCase(String estado);
}
