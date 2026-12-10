package com.example.inventario.Repositorios;

import com.example.inventario.Entidades.Kardex;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import java.time.LocalDateTime;
import java.util.List;

public interface KardexRepository extends JpaRepository<Kardex, Integer> {

    @EntityGraph(attributePaths = {"articulo", "articulo.categoria", "articulo.unidadMedida", "articulo.ubicacion", "usuario"})
    List<Kardex> findByArticulo_IdArticuloOrderByFechaMovimientoDescIdKardexDesc(Integer idArticulo);

    @EntityGraph(attributePaths = {"articulo", "articulo.categoria", "articulo.unidadMedida", "articulo.ubicacion", "usuario"})
    List<Kardex> findAllByOrderByFechaMovimientoDescIdKardexDesc();

    @EntityGraph(attributePaths = {"articulo", "articulo.categoria", "articulo.unidadMedida", "articulo.ubicacion", "usuario"})
    List<Kardex> findByTipoMovimientoIgnoreCaseOrderByFechaMovimientoDescIdKardexDesc(String tipoMovimiento);

    @EntityGraph(attributePaths = {"articulo", "articulo.categoria", "articulo.unidadMedida", "articulo.ubicacion", "usuario"})
    List<Kardex> findByFechaMovimientoBetweenOrderByFechaMovimientoDescIdKardexDesc(LocalDateTime inicio, LocalDateTime fin);
}