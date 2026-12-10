package com.example.inventario.Servicios;

import com.example.inventario.Entidades.*;
import com.example.inventario.Repositorios.ArticuloRepository;
import com.example.inventario.Repositorios.KardexRepository;
import com.example.inventario.Seguridad.UsuarioActualHelper;
import org.springframework.stereotype.Component;

import java.math.BigDecimal;
import java.time.LocalDateTime;

/**
 * Utilidad interna compartida por los servicios de almacén para sincronizar stock, movimientos y Kardex.
 */
@Component
public class MovimientoKardexHelper {

    private final ArticuloRepository articuloRepository;
    private final KardexRepository kardexRepository;
    private final UsuarioActualHelper usuarioActualHelper;

    public MovimientoKardexHelper(ArticuloRepository articuloRepository,
                                  KardexRepository kardexRepository,
                                  UsuarioActualHelper usuarioActualHelper) {
        this.articuloRepository = articuloRepository;
        this.kardexRepository = kardexRepository;
        this.usuarioActualHelper = usuarioActualHelper;
    }

    public MovimientoInventario crearMovimiento(TipoMovimiento tipo, Articulo articulo,
                                                Lote lote, BigDecimal cantidad,
                                                Ubicacion origen, Ubicacion destino) {
        MovimientoInventario movimiento = new MovimientoInventario();
        movimiento.setTipoMovimiento(tipo);
        movimiento.setArticulo(articulo);
        movimiento.setLote(lote);
        movimiento.setCantidad(cantidad);
        movimiento.setUbicacionOrigen(origen);
        movimiento.setUbicacionDestino(destino);
        movimiento.setFechaMovimiento(LocalDateTime.now());
        return movimiento;
    }

    public void actualizarStockActual(Articulo articulo, BigDecimal variacion) {
        BigDecimal stockActual = articulo.getStockActual() == null
                ? BigDecimal.ZERO
                : articulo.getStockActual();
        articulo.setStockActual(stockActual.add(variacion));
        articuloRepository.save(articulo);
    }

    public void registrarEnKardex(Articulo articulo, String tipoMovimiento, String referencia,
                                  BigDecimal cantidad, BigDecimal saldoResultante, Usuario usuario) {
        registrarEnKardex(articulo, tipoMovimiento, referencia, cantidad, saldoResultante, usuario, LocalDateTime.now());
    }

    public void registrarEnKardex(Articulo articulo, String tipoMovimiento, String referencia,
                                  BigDecimal cantidad, BigDecimal saldoResultante, Usuario usuario,
                                  LocalDateTime fechaMovimiento) {
        String refSegura = (referencia == null || referencia.isBlank())
                ? "MOV-ALMACEN"
                : (referencia.length() > 50 ? referencia.substring(0, 50) : referencia);
        Kardex kardex = new Kardex();
        kardex.setArticulo(articulo);
        kardex.setFechaMovimiento(fechaMovimiento != null ? fechaMovimiento : LocalDateTime.now());
        kardex.setTipoMovimiento(tipoMovimiento);
        kardex.setReferenciaDocumento(refSegura);
        kardex.setCantidad(cantidad);
        kardex.setSaldoResultante(saldoResultante);
        kardex.setUsuario(usuario);
        kardexRepository.save(kardex);
    }

    public Usuario obtenerUsuarioActual() {
        return usuarioActualHelper.obtenerUsuarioActual();
    }
}
