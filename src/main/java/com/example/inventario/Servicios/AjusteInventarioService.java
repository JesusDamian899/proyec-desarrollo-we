package com.example.inventario.Servicios;

import com.example.inventario.DTOs.AjusteInventarioRequestDTO;
import com.example.inventario.DTOs.AjusteInventarioResponseDTO;
import com.example.inventario.Entidades.*;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Excepciones.ReglaNegocioException;
import com.example.inventario.Repositorios.*;
import com.example.inventario.Seguridad.UsuarioActualHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.Year;
import java.util.List;

@Service
public class AjusteInventarioService {

    private final AjusteInventarioRepository ajusteRepository;
    private final ArticuloRepository articuloRepository;
    private final LoteRepository loteRepository;
    private final MovimientoInventarioRepository movimientoRepository;
    private final KardexRepository kardexRepository;
    private final UbicacionRepository ubicacionRepository;
    private final UsuarioActualHelper usuarioActualHelper;

    public AjusteInventarioService(AjusteInventarioRepository ajusteRepository,
                                   ArticuloRepository articuloRepository,
                                   LoteRepository loteRepository,
                                   MovimientoInventarioRepository movimientoRepository,
                                   KardexRepository kardexRepository,
                                   UbicacionRepository ubicacionRepository,
                                   UsuarioActualHelper usuarioActualHelper) {
        this.ajusteRepository = ajusteRepository;
        this.articuloRepository = articuloRepository;
        this.loteRepository = loteRepository;
        this.movimientoRepository = movimientoRepository;
        this.kardexRepository = kardexRepository;
        this.ubicacionRepository = ubicacionRepository;
        this.usuarioActualHelper = usuarioActualHelper;
    }

    @Transactional(readOnly = true)
    public List<AjusteInventarioResponseDTO> listarTodos() {
        return ajusteRepository.findAllByOrderByFechaAjusteDesc().stream()
                .map(AjusteInventarioResponseDTO::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public AjusteInventario obtenerEntidadPorId(Integer id) {
        return ajusteRepository.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("Documento de ajuste no encontrado: " + id));
    }

    @Transactional(readOnly = true)
    public AjusteInventarioResponseDTO buscarPorId(Integer id) {
        return AjusteInventarioResponseDTO.desde(obtenerEntidadPorId(id));
    }

    @Transactional
    public AjusteInventarioResponseDTO registrarAjuste(AjusteInventarioRequestDTO dto) {
        Usuario responsable = usuarioActualHelper.obtenerUsuarioActual();
        if (responsable == null) {
            throw new ReglaNegocioException("No se pudo identificar al usuario responsable del ajuste");
        }

        long correlativo = ajusteRepository.count() + 1;
        String codigoDoc = String.format("AJ-%d-%04d", Year.now().getValue(), correlativo);
        while (ajusteRepository.existsByCodigoDocumento(codigoDoc)) {
            correlativo++;
            codigoDoc = String.format("AJ-%d-%04d", Year.now().getValue(), correlativo);
        }

        AjusteInventario ajuste = new AjusteInventario();
        ajuste.setCodigoDocumento(codigoDoc);
        ajuste.setFechaAjuste(LocalDateTime.now());
        ajuste.setMotivo(dto.motivo().trim());
        ajuste.setObservaciones(dto.observaciones() != null ? dto.observaciones().trim() : null);
        ajuste.setEstado("APLICADO");
        ajuste.setUsuarioResponsable(responsable);

        for (AjusteInventarioRequestDTO.ItemConteoDTO item : dto.items()) {
            Articulo articulo = articuloRepository.findById(item.articuloId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Articulo no encontrado: " + item.articuloId()));

            BigDecimal teorico = articulo.getStockActual() != null ? articulo.getStockActual() : BigDecimal.ZERO;
            BigDecimal fisico = item.stockFisico();
            BigDecimal diferencia = fisico.subtract(teorico);

            AjusteInventarioDetalle det = new AjusteInventarioDetalle();
            det.setAjuste(ajuste);
            det.setArticulo(articulo);
            det.setStockTeorico(teorico);
            det.setStockFisico(fisico);
            det.setDiferencia(diferencia);
            ajuste.getDetalles().add(det);

            if (diferencia.compareTo(BigDecimal.ZERO) != 0) {
                articulo.setStockActual(fisico);
                articuloRepository.save(articulo);

                Lote loteAfectado = sincronizarLotesPorAjuste(articulo, diferencia, codigoDoc);

                if (loteAfectado != null) {
                    MovimientoInventario mov = new MovimientoInventario();
                    mov.setTipoMovimiento(TipoMovimiento.AJUSTE);
                    mov.setArticulo(articulo);
                    mov.setLote(loteAfectado);
                    mov.setCantidad(diferencia.abs());
                    if (diferencia.signum() > 0) {
                        mov.setUbicacionDestino(loteAfectado.getUbicacion());
                    } else {
                        mov.setUbicacionOrigen(loteAfectado.getUbicacion());
                    }
                    mov.setFechaMovimiento(LocalDateTime.now());
                    movimientoRepository.save(mov);
                }

                Kardex kardex = new Kardex();
                kardex.setArticulo(articulo);
                kardex.setFechaMovimiento(LocalDateTime.now());
                kardex.setTipoMovimiento(diferencia.signum() > 0 ? "AJUSTE_INGRESO" : "AJUSTE_SALIDA");
                String ref = codigoDoc + " - " + dto.motivo().trim();
                kardex.setReferenciaDocumento(ref.length() > 50 ? ref.substring(0, 50) : ref);
                kardex.setCantidad(diferencia.abs());
                kardex.setSaldoResultante(fisico);
                kardex.setUsuario(responsable);
                kardexRepository.save(kardex);
            }
        }

        AjusteInventario guardado = ajusteRepository.save(ajuste);
        return AjusteInventarioResponseDTO.desde(ajusteRepository.findById(guardado.getIdAjuste()).orElse(guardado));
    }

    private Lote sincronizarLotesPorAjuste(Articulo articulo, BigDecimal diferencia, String codigoDoc) {
        if (diferencia.signum() > 0) {
            Ubicacion ub = articulo.getUbicacion() != null
                    ? articulo.getUbicacion()
                    : ubicacionRepository.findAll().stream().findFirst().orElse(null);
            if (ub == null) return null;

            String codigoLote = "LOTE-" + codigoDoc + "-" + articulo.getIdArticulo();
            Lote lote = loteRepository.findByArticulo_IdArticuloAndCodigoLoteAndUbicacion_Id(
                            articulo.getIdArticulo(), codigoLote, ub.getId())
                    .orElseGet(Lote::new);
            if (lote.getId() == null) {
                lote.setArticulo(articulo);
                lote.setCodigoLote(codigoLote);
                lote.setUbicacion(ub);
                lote.setCantidad(BigDecimal.ZERO);
                lote.setFechaIngreso(LocalDate.now());
                lote.setFechaVencimiento(LocalDate.now().plusYears(1));
            }
            lote.setCantidad(lote.getCantidad().add(diferencia));
            lote.setEstado(EstadoLote.DISPONIBLE);
            return loteRepository.save(lote);
        } else {
            BigDecimal porDescontar = diferencia.abs();
            List<Lote> lotes = loteRepository.buscarDisponiblesPorArticuloFIFO(articulo.getIdArticulo());
            Lote ultimo = null;
            for (Lote lote : lotes) {
                if (porDescontar.signum() <= 0) break;
                BigDecimal desc = lote.getCantidad().min(porDescontar);
                lote.setCantidad(lote.getCantidad().subtract(desc));
                if (lote.getCantidad().signum() == 0) {
                    lote.setEstado(EstadoLote.AGOTADO);
                }
                ultimo = loteRepository.save(lote);
                porDescontar = porDescontar.subtract(desc);
            }
            return ultimo;
        }
    }
}
