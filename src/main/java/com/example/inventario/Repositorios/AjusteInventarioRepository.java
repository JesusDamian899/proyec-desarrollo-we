package com.example.inventario.Repositorios;

import com.example.inventario.Entidades.AjusteInventario;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;

public interface AjusteInventarioRepository extends JpaRepository<AjusteInventario, Integer> {

    @EntityGraph(attributePaths = {
            "usuarioResponsable",
            "detalles",
            "detalles.articulo",
            "detalles.articulo.unidadMedida"
    })
    List<AjusteInventario> findAllByOrderByFechaAjusteDesc();

    @Override
    @EntityGraph(attributePaths = {
            "usuarioResponsable",
            "detalles",
            "detalles.articulo",
            "detalles.articulo.unidadMedida"
    })
    Optional<AjusteInventario> findById(Integer id);

    boolean existsByCodigoDocumento(String codigoDocumento);
}
