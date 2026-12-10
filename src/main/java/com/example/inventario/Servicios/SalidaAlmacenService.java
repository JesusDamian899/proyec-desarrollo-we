package com.example.inventario.Servicios;

import com.example.inventario.DTOs.LoteResponseDTO;
import com.example.inventario.DTOs.MovimientoResponseDTO;
import com.example.inventario.DTOs.SalidaStockRequestDTO;
import com.example.inventario.Entidades.*;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Excepciones.ReglaNegocioException;
import com.example.inventario.Repositorios.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Servicio dedicado a despachos de producción bajo criterio FIFO (RF-10).
 */
@Service
public class SalidaAlmacenService {

    private final ArticuloRepository articuloRepository;
    private final LoteRepository loteRepository;
    private final MovimientoInventarioRepository movimientoRepository;
    private final IngresoDetalleRepository ingresoDetalleRepository;
    private final SalidaProduccionCabeceraRepository salidaProduccionCabeceraRepository;
    private final RepositorioUsuario repositorioUsuario;
    private final MovimientoKardexHelper helper;

    public SalidaAlmacenService(ArticuloRepository articuloRepository,
                                LoteRepository loteRepository,
                                MovimientoInventarioRepository movimientoRepository,
                                IngresoDetalleRepository ingresoDetalleRepository,
                                SalidaProduccionCabeceraRepository salidaProduccionCabeceraRepository,
                                RepositorioUsuario repositorioUsuario,
                                MovimientoKardexHelper helper) {
        this.articuloRepository = articuloRepository;
        this.loteRepository = loteRepository;
        this.movimientoRepository = movimientoRepository;
        this.ingresoDetalleRepository = ingresoDetalleRepository;
        this.salidaProduccionCabeceraRepository = salidaProduccionCabeceraRepository;
        this.repositorioUsuario = repositorioUsuario;
        this.helper = helper;
    }

    @Transactional
    public List<MovimientoResponseDTO> registrarSalidaFIFO(SalidaStockRequestDTO solicitud) {
        Articulo articulo = articuloRepository.findById(solicitud.articuloId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Articulo no encontrado"));
        List<Lote> lotes = new ArrayList<>(loteRepository.buscarDisponiblesPorArticuloFIFO(solicitud.articuloId()));
        BigDecimal disponible = lotes.stream()
                .map(Lote::getCantidad)
                .reduce(BigDecimal.ZERO, BigDecimal::add);

        // Si el artículo tenía stockActual inicial mayor a la suma de lotes registrados, sincronizar un lote base
        BigDecimal stockArticulo = articulo.getStockActual() == null ? BigDecimal.ZERO : articulo.getStockActual();
        if (disponible.compareTo(solicitud.cantidadRequerida()) < 0 && stockArticulo.compareTo(disponible) > 0) {
            BigDecimal diferencia = stockArticulo.subtract(disponible);
            Lote loteBase = new Lote();
            loteBase.setArticulo(articulo);
            loteBase.setCodigoLote("LOTE-BASE-" + articulo.getCodigoInterno());
            loteBase.setUbicacion(articulo.getUbicacion());
            loteBase.setCantidad(diferencia);
            loteBase.setFechaIngreso(LocalDate.now());
            loteBase.setFechaVencimiento(LocalDate.now().plusYears(1));
            loteBase.setEstado(EstadoLote.DISPONIBLE);
            loteBase = loteRepository.save(loteBase);
            lotes.add(loteBase);
            disponible = disponible.add(diferencia);
        }

        if (disponible.compareTo(solicitud.cantidadRequerida()) < 0) {
            throw new ReglaNegocioException("Stock insuficiente para el articulo solicitado");
        }

        Usuario usuarioDespacha = helper.obtenerUsuarioActual();
        Usuario usuarioSolicitante = solicitud.usuarioSolicitanteId() != null
                ? repositorioUsuario.findById(solicitud.usuarioSolicitanteId())
                        .orElseThrow(() -> new RecursoNoEncontradoException("Usuario solicitante no encontrado"))
                : usuarioDespacha;

        String ordenProd = (solicitud.ordenProduccion() != null && !solicitud.ordenProduccion().isBlank())
                ? solicitud.ordenProduccion().trim()
                : "OP-" + articulo.getCodigoInterno() + "-" + (System.currentTimeMillis() % 100000);

        SalidaProduccionCabecera salidaCabecera = null;
        if (usuarioDespacha != null) {
            salidaCabecera = new SalidaProduccionCabecera();
            salidaCabecera.setOrdenProduccion(ordenProd);
            salidaCabecera.setFechaSalida(LocalDateTime.now());
            salidaCabecera.setUsuarioDespacha(usuarioDespacha);
            salidaCabecera.setUsuarioSolicitante(usuarioSolicitante);
            salidaCabecera.setEstado("COMPLETADO");
        }

        BigDecimal pendiente = solicitud.cantidadRequerida();
        List<MovimientoResponseDTO> movimientos = new ArrayList<>();
        for (Lote lote : lotes) {
            if (pendiente.signum() == 0) break;
            BigDecimal descontar = lote.getCantidad().min(pendiente);
            Ubicacion origen = lote.getUbicacion();
            lote.setCantidad(lote.getCantidad().subtract(descontar));
            if (lote.getCantidad().signum() == 0) {
                lote.setEstado(EstadoLote.AGOTADO);
            }
            loteRepository.save(lote);

            MovimientoInventario movimiento = helper.crearMovimiento(
                    TipoMovimiento.SALIDA, articulo, lote, descontar, origen, null);
            movimientos.add(MovimientoResponseDTO.desde(movimientoRepository.save(movimiento)));

            if (salidaCabecera != null) {
                SalidaProduccionDetalle detalleSalida = new SalidaProduccionDetalle();
                detalleSalida.setSalidaCabecera(salidaCabecera);
                detalleSalida.setArticulo(articulo);
                detalleSalida.setCantidadEntregada(descontar);
                IngresoDetalle loteIngreso = ingresoDetalleRepository
                        .findFirstByArticulo_IdArticuloAndNumeroLoteOrderByIngresoCabecera_FechaRecepcionAsc(
                                articulo.getIdArticulo(), lote.getCodigoLote())
                        .orElse(null);
                detalleSalida.setLoteIngreso(loteIngreso);
                salidaCabecera.getDetalles().add(detalleSalida);
            }

            pendiente = pendiente.subtract(descontar);
        }

        helper.actualizarStockActual(articulo, solicitud.cantidadRequerida().negate());

        if (salidaCabecera != null) {
            salidaProduccionCabeceraRepository.save(salidaCabecera);
            helper.registrarEnKardex(articulo, "SALIDA", ordenProd, solicitud.cantidadRequerida(),
                    articulo.getStockActual(), usuarioDespacha);
        }

        return movimientos;
    }

    @Transactional(readOnly = true)
    public List<LoteResponseDTO> sugerirLotesFIFO(Integer articuloId) {
        if (!articuloRepository.existsById(articuloId)) {
            throw new RecursoNoEncontradoException("Articulo no encontrado");
        }
        return loteRepository.buscarSugerenciaFIFO(articuloId)
                .stream()
                .map(LoteResponseDTO::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SalidaProduccionCabecera> listarDocumentosSalida() {
        return salidaProduccionCabeceraRepository.findAllByOrderByFechaSalidaDesc();
    }
}
