package com.example.inventario.Servicios;

import com.example.inventario.DTOs.MovimientoResponseDTO;
import com.example.inventario.DTOs.TransferenciaStockRequestDTO;
import com.example.inventario.Entidades.*;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Excepciones.ReglaNegocioException;
import com.example.inventario.Repositorios.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;

/**
 * Servicio dedicado a transferencias internas entre ubicaciones físicas (RF-11).
 */
@Service
public class TransferenciaAlmacenService {

    private final ArticuloRepository articuloRepository;
    private final UbicacionRepository ubicacionRepository;
    private final LoteRepository loteRepository;
    private final MovimientoInventarioRepository movimientoRepository;
    private final TransferenciaCabeceraRepository transferenciaCabeceraRepository;
    private final MovimientoKardexHelper helper;

    public TransferenciaAlmacenService(ArticuloRepository articuloRepository,
                                       UbicacionRepository ubicacionRepository,
                                       LoteRepository loteRepository,
                                       MovimientoInventarioRepository movimientoRepository,
                                       TransferenciaCabeceraRepository transferenciaCabeceraRepository,
                                       MovimientoKardexHelper helper) {
        this.articuloRepository = articuloRepository;
        this.ubicacionRepository = ubicacionRepository;
        this.loteRepository = loteRepository;
        this.movimientoRepository = movimientoRepository;
        this.transferenciaCabeceraRepository = transferenciaCabeceraRepository;
        this.helper = helper;
    }

    @Transactional
    public MovimientoResponseDTO registrarTransferencia(TransferenciaStockRequestDTO solicitud) {
        if (solicitud.ubicacionOrigenId().equals(solicitud.ubicacionDestinoId())) {
            throw new ReglaNegocioException("La ubicacion de origen y destino deben ser diferentes");
        }

        Lote lote = loteRepository.findById(solicitud.loteId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Lote no encontrado"));
        Ubicacion origen = ubicacionRepository.findById(solicitud.ubicacionOrigenId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Ubicacion de origen no encontrada"));
        Ubicacion destino = ubicacionRepository.findById(solicitud.ubicacionDestinoId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Ubicacion de destino no encontrada"));

        if (!lote.getUbicacion().getId().equals(origen.getId())) {
            throw new ReglaNegocioException("El lote no se encuentra en la ubicacion de origen");
        }
        if (lote.getCantidad().compareTo(solicitud.cantidad()) < 0) {
            throw new ReglaNegocioException("La cantidad del lote es insuficiente");
        }

        lote.setCantidad(lote.getCantidad().subtract(solicitud.cantidad()));
        lote.setEstado(lote.getCantidad().signum() == 0 ? EstadoLote.AGOTADO : EstadoLote.DISPONIBLE);
        loteRepository.save(lote);

        Lote loteDestino = loteRepository.findByArticulo_IdArticuloAndCodigoLoteAndUbicacion_Id(
                lote.getArticulo().getIdArticulo(), lote.getCodigoLote(), destino.getId()).orElse(null);
        if (loteDestino != null) {
            loteDestino.setCantidad(loteDestino.getCantidad().add(solicitud.cantidad()));
            loteDestino.setEstado(EstadoLote.DISPONIBLE);
            loteRepository.save(loteDestino);
        } else {
            Lote nuevoLote = new Lote();
            nuevoLote.setCodigoLote(lote.getCodigoLote());
            nuevoLote.setArticulo(lote.getArticulo());
            nuevoLote.setUbicacion(destino);
            nuevoLote.setCantidad(solicitud.cantidad());
            nuevoLote.setFechaVencimiento(lote.getFechaVencimiento());
            nuevoLote.setFechaIngreso(lote.getFechaIngreso());
            nuevoLote.setEstado(EstadoLote.DISPONIBLE);
            loteRepository.save(nuevoLote);
        }

        // Reflejar la reubicación física en el artículo si ya no queda stock en su ubicación principal
        Articulo artTransferido = lote.getArticulo();
        if (artTransferido.getUbicacion() != null && artTransferido.getUbicacion().getId().equals(origen.getId())) {
            boolean quedaStockEnOrigen = loteRepository.buscarSugerenciaFIFO(artTransferido.getIdArticulo())
                    .stream()
                    .anyMatch(l -> l.getUbicacion() != null && l.getUbicacion().getId().equals(origen.getId()));
            if (!quedaStockEnOrigen) {
                artTransferido.setUbicacion(destino);
                articuloRepository.save(artTransferido);
            }
        }

        MovimientoInventario movimiento = helper.crearMovimiento(
                TipoMovimiento.TRANSFERENCIA, lote.getArticulo(), lote,
                solicitud.cantidad(), origen, destino);
        movimiento = movimientoRepository.save(movimiento);

        String motivoTexto = (solicitud.motivo() != null && !solicitud.motivo().isBlank())
                ? solicitud.motivo().trim()
                : "Transferencia de " + origen.getCodigo() + " a " + destino.getCodigo();

        Usuario usuarioActual = helper.obtenerUsuarioActual();
        if (usuarioActual != null) {
            TransferenciaCabecera transferenciaCabecera = new TransferenciaCabecera();
            transferenciaCabecera.setFechaTransferencia(LocalDateTime.now());
            transferenciaCabecera.setUsuario(usuarioActual);
            transferenciaCabecera.setMotivo(motivoTexto);

            TransferenciaDetalle detalle = new TransferenciaDetalle();
            detalle.setTransferenciaCabecera(transferenciaCabecera);
            detalle.setArticulo(lote.getArticulo());
            detalle.setUbicacionOrigen(origen);
            detalle.setUbicacionDestino(destino);
            detalle.setCantidadMovida(solicitud.cantidad());
            transferenciaCabecera.getDetalles().add(detalle);
            transferenciaCabeceraRepository.save(transferenciaCabecera);

            helper.registrarEnKardex(lote.getArticulo(), "TRANSFERENCIA", "TRF-" + lote.getCodigoLote(),
                    solicitud.cantidad(), lote.getArticulo().getStockActual(), usuarioActual);
        }

        return MovimientoResponseDTO.desde(movimiento);
    }

    @Transactional(readOnly = true)
    public List<TransferenciaCabecera> listarDocumentosTransferencia() {
        return transferenciaCabeceraRepository.findAllByOrderByFechaTransferenciaDesc();
    }
}
