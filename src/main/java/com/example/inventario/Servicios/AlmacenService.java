package com.example.inventario.Servicios;

import com.example.inventario.DTOs.*;
import com.example.inventario.Entidades.*;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Repositorios.ArticuloRepository;
import com.example.inventario.Repositorios.LoteRepository;
import com.example.inventario.Repositorios.MovimientoInventarioRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDate;
import java.util.List;

/**
 * Fachada de operaciones de almacén: delega ingresos, salidas FIFO y transferencias a sus servicios dedicados.
 */
@Service
public class AlmacenService {

    private static final long DIAS_PROXIMO_VENCIMIENTO = 30;

    private final IngresoAlmacenService ingresoService;
    private final SalidaAlmacenService salidaService;
    private final TransferenciaAlmacenService transferenciaService;
    private final ArticuloRepository articuloRepository;
    private final LoteRepository loteRepository;
    private final MovimientoInventarioRepository movimientoRepository;

    public AlmacenService(IngresoAlmacenService ingresoService,
                          SalidaAlmacenService salidaService,
                          TransferenciaAlmacenService transferenciaService,
                          ArticuloRepository articuloRepository,
                          LoteRepository loteRepository,
                          MovimientoInventarioRepository movimientoRepository) {
        this.ingresoService = ingresoService;
        this.salidaService = salidaService;
        this.transferenciaService = transferenciaService;
        this.articuloRepository = articuloRepository;
        this.loteRepository = loteRepository;
        this.movimientoRepository = movimientoRepository;
    }

    public MovimientoResponseDTO registrarIngreso(IngresoStockRequestDTO solicitud) {
        return ingresoService.registrarIngreso(solicitud);
    }

    public List<MovimientoResponseDTO> registrarIngresoMultiple(IngresoLoteMultipleRequestDTO solicitud) {
        return ingresoService.registrarIngresoMultiple(solicitud);
    }

    public List<MovimientoResponseDTO> registrarSalidaFIFO(SalidaStockRequestDTO solicitud) {
        return salidaService.registrarSalidaFIFO(solicitud);
    }

    public MovimientoResponseDTO registrarTransferencia(TransferenciaStockRequestDTO solicitud) {
        return transferenciaService.registrarTransferencia(solicitud);
    }

    @Transactional(readOnly = true)
    public List<LoteResponseDTO> listarTodosLosLotes() {
        return loteRepository.findAllByOrderByFechaVencimientoAsc()
                .stream()
                .map(LoteResponseDTO::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LoteResponseDTO> listarLotesProximosAVencer() {
        LocalDate hoy = LocalDate.now();
        return loteRepository.buscarProximosAVencer(hoy, hoy.plusDays(DIAS_PROXIMO_VENCIMIENTO))
                .stream()
                .map(LoteResponseDTO::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<LoteResponseDTO> listarLotesPorArticulo(Integer articuloId) {
        if (!articuloRepository.existsById(articuloId)) {
            throw new RecursoNoEncontradoException("Articulo no encontrado");
        }
        return loteRepository.findByArticulo_IdArticuloOrderByFechaVencimientoAsc(articuloId)
                .stream()
                .map(LoteResponseDTO::desde)
                .toList();
    }

    public List<LoteResponseDTO> sugerirLotesFIFO(Integer articuloId) {
        return salidaService.sugerirLotesFIFO(articuloId);
    }

    @Transactional(readOnly = true)
    public List<MovimientoResponseDTO> listarMovimientos() {
        return movimientoRepository.findAllByOrderByFechaMovimientoDesc()
                .stream()
                .map(MovimientoResponseDTO::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<MovimientoResponseDTO> listarMovimientosPorTipo(TipoMovimiento tipo) {
        return movimientoRepository.findByTipoMovimientoOrderByFechaMovimientoDesc(tipo)
                .stream()
                .map(MovimientoResponseDTO::desde)
                .toList();
    }

    public List<IngresoCabecera> listarDocumentosIngreso() {
        return ingresoService.listarDocumentosIngreso();
    }

    public List<SalidaProduccionCabecera> listarDocumentosSalida() {
        return salidaService.listarDocumentosSalida();
    }

    public List<TransferenciaCabecera> listarDocumentosTransferencia() {
        return transferenciaService.listarDocumentosTransferencia();
    }
}
