package com.example.inventario.Servicios;

import com.example.inventario.DTOs.SalidaStockRequestDTO;
import com.example.inventario.DTOs.SolicitudMaterialRequestDTO;
import com.example.inventario.DTOs.SolicitudMaterialResponseDTO;
import com.example.inventario.Entidades.Articulo;
import com.example.inventario.Entidades.SolicitudMaterial;
import com.example.inventario.Entidades.SolicitudMaterialDetalle;
import com.example.inventario.Entidades.Usuario;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Excepciones.ReglaNegocioException;
import com.example.inventario.Repositorios.ArticuloRepository;
import com.example.inventario.Repositorios.SolicitudMaterialRepository;
import com.example.inventario.Seguridad.UsuarioActualHelper;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@Service
public class SolicitudMaterialService {

    private final SolicitudMaterialRepository solicitudRepository;
    private final ArticuloRepository articuloRepository;
    private final AlmacenService almacenService;
    private final UsuarioActualHelper usuarioActualHelper;

    public SolicitudMaterialService(SolicitudMaterialRepository solicitudRepository,
                                    ArticuloRepository articuloRepository,
                                    AlmacenService almacenService,
                                    UsuarioActualHelper usuarioActualHelper) {
        this.solicitudRepository = solicitudRepository;
        this.articuloRepository = articuloRepository;
        this.almacenService = almacenService;
        this.usuarioActualHelper = usuarioActualHelper;
    }

    @Transactional(readOnly = true)
    public List<SolicitudMaterialResponseDTO> listarTodas() {
        return solicitudRepository.findAllByOrderByFechaSolicitudDesc().stream()
                .map(SolicitudMaterialResponseDTO::desde)
                .toList();
    }

    @Transactional(readOnly = true)
    public List<SolicitudMaterialResponseDTO> listarPropias() {
        Usuario actual = usuarioActualHelper.obtenerUsuarioActual();
        if (actual == null) {
            return List.of();
        }
        return solicitudRepository.findByUsuarioSolicitante_IdUsuarioOrderByFechaSolicitudDesc(actual.getIdUsuario())
                .stream()
                .map(SolicitudMaterialResponseDTO::desde)
                .toList();
    }

    @Transactional
    public SolicitudMaterialResponseDTO crear(SolicitudMaterialRequestDTO dto) {
        Usuario solicitante = usuarioActualHelper.obtenerUsuarioActual();
        if (solicitante == null) {
            throw new ReglaNegocioException("No se pudo identificar al usuario solicitante");
        }
        return crearParaUsuario(dto, solicitante);
    }

    @Transactional
    public SolicitudMaterialResponseDTO crearParaUsuario(SolicitudMaterialRequestDTO dto, Usuario solicitante) {
        SolicitudMaterial solicitud = new SolicitudMaterial();
        solicitud.setOrdenProduccion(dto.ordenProduccion().trim().toUpperCase());
        solicitud.setObservacion(dto.observacion() != null ? dto.observacion().trim() : null);
        solicitud.setFechaSolicitud(LocalDateTime.now());
        solicitud.setEstado("PENDIENTE");
        solicitud.setUsuarioSolicitante(solicitante);

        // Agrupar cantidades si se repite el mismo articulo en la solicitud
        Map<Integer, BigDecimal> acumulado = new LinkedHashMap<>();
        for (SolicitudMaterialRequestDTO.ItemSolicitudDTO item : dto.items()) {
            acumulado.merge(item.articuloId(), item.cantidadSolicitada(), BigDecimal::add);
        }

        for (Map.Entry<Integer, BigDecimal> entry : acumulado.entrySet()) {
            Articulo articulo = articuloRepository.findById(entry.getKey())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Articulo no encontrado: " + entry.getKey()));
            SolicitudMaterialDetalle det = new SolicitudMaterialDetalle();
            det.setSolicitud(solicitud);
            det.setArticulo(articulo);
            det.setCantidadSolicitada(entry.getValue());
            solicitud.getDetalles().add(det);
        }

        return SolicitudMaterialResponseDTO.desde(solicitudRepository.save(solicitud));
    }

    @Transactional
    public SolicitudMaterialResponseDTO atender(Integer idSolicitud) {
        SolicitudMaterial solicitud = solicitudRepository.findById(idSolicitud)
                .orElseThrow(() -> new RecursoNoEncontradoException("Solicitud no encontrada: " + idSolicitud));

        if (!"PENDIENTE".equalsIgnoreCase(solicitud.getEstado())) {
            throw new ReglaNegocioException("Solo se pueden atender solicitudes en estado PENDIENTE");
        }

        // Verificar disponibilidad de todos los articulos antes de despachar
        for (SolicitudMaterialDetalle det : solicitud.getDetalles()) {
            Articulo art = articuloRepository.findById(det.getArticulo().getIdArticulo())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Articulo no encontrado"));
            BigDecimal disponible = art.getStockActual() != null ? art.getStockActual() : BigDecimal.ZERO;
            if (disponible.compareTo(det.getCantidadSolicitada()) < 0) {
                throw new ReglaNegocioException(
                        "Stock insuficiente para " + art.getCodigoInterno()
                                + " (disponible: " + disponible + ", solicitado: " + det.getCantidadSolicitada() + ")");
            }
        }

        Long solicitanteId = solicitud.getUsuarioSolicitante() != null
                ? solicitud.getUsuarioSolicitante().getIdUsuario()
                : null;

        // Ejecutar salidas FIFO automaticas por cada articulo de la solicitud
        for (SolicitudMaterialDetalle det : solicitud.getDetalles()) {
            almacenService.registrarSalidaFIFO(new SalidaStockRequestDTO(
                    det.getArticulo().getIdArticulo(),
                    det.getCantidadSolicitada(),
                    solicitud.getOrdenProduccion(),
                    solicitanteId));
        }

        solicitud.setEstado("ATENDIDA");
        solicitud.setUsuarioAtiende(usuarioActualHelper.obtenerUsuarioActual());
        solicitud.setFechaRespuesta(LocalDateTime.now());

        SolicitudMaterial guardada = solicitudRepository.save(solicitud);
        return SolicitudMaterialResponseDTO.desde(solicitudRepository.findById(guardada.getIdSolicitud()).orElse(guardada));
    }

    @Transactional
    public SolicitudMaterialResponseDTO rechazar(Integer idSolicitud, String motivoRechazo) {
        SolicitudMaterial solicitud = solicitudRepository.findById(idSolicitud)
                .orElseThrow(() -> new RecursoNoEncontradoException("Solicitud no encontrada: " + idSolicitud));

        if (!"PENDIENTE".equalsIgnoreCase(solicitud.getEstado())) {
            throw new ReglaNegocioException("Solo se pueden rechazar solicitudes en estado PENDIENTE");
        }
        if (motivoRechazo == null || motivoRechazo.isBlank()) {
            throw new IllegalArgumentException("El motivo de rechazo es obligatorio");
        }

        solicitud.setEstado("RECHAZADA");
        solicitud.setMotivoRechazo(motivoRechazo.trim());
        solicitud.setUsuarioAtiende(usuarioActualHelper.obtenerUsuarioActual());
        solicitud.setFechaRespuesta(LocalDateTime.now());

        return SolicitudMaterialResponseDTO.desde(solicitudRepository.save(solicitud));
    }
}
