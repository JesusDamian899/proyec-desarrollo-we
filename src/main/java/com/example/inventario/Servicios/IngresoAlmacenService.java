package com.example.inventario.Servicios;

import com.example.inventario.DTOs.IngresoLoteMultipleRequestDTO;
import com.example.inventario.DTOs.IngresoStockRequestDTO;
import com.example.inventario.DTOs.MovimientoResponseDTO;
import com.example.inventario.Entidades.*;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Repositorios.*;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;

/**
 * Servicio dedicado a recepciones e ingresos de materiales (RF-07 y RF-08).
 */
@Service
public class IngresoAlmacenService {

    private final ArticuloRepository articuloRepository;
    private final UbicacionRepository ubicacionRepository;
    private final LoteRepository loteRepository;
    private final MovimientoInventarioRepository movimientoRepository;
    private final IngresoCabeceraRepository ingresoCabeceraRepository;
    private final ProveedorRepository proveedorRepository;
    private final MovimientoKardexHelper helper;

    public IngresoAlmacenService(ArticuloRepository articuloRepository,
                                 UbicacionRepository ubicacionRepository,
                                 LoteRepository loteRepository,
                                 MovimientoInventarioRepository movimientoRepository,
                                 IngresoCabeceraRepository ingresoCabeceraRepository,
                                 ProveedorRepository proveedorRepository,
                                 MovimientoKardexHelper helper) {
        this.articuloRepository = articuloRepository;
        this.ubicacionRepository = ubicacionRepository;
        this.loteRepository = loteRepository;
        this.movimientoRepository = movimientoRepository;
        this.ingresoCabeceraRepository = ingresoCabeceraRepository;
        this.proveedorRepository = proveedorRepository;
        this.helper = helper;
    }

    @Transactional
    public MovimientoResponseDTO registrarIngreso(IngresoStockRequestDTO solicitud) {
        Articulo articulo = articuloRepository.findById(solicitud.articuloId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Articulo no encontrado"));
        Ubicacion ubicacion = ubicacionRepository.findById(solicitud.ubicacionId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Ubicacion no encontrada"));

        Proveedor proveedor = solicitud.proveedorId() != null
                ? proveedorRepository.findById(solicitud.proveedorId())
                        .orElseThrow(() -> new RecursoNoEncontradoException("Proveedor no encontrado"))
                : proveedorRepository.findAll().stream().findFirst().orElse(null);

        LocalDateTime fechaRecepcion = solicitud.fechaRecepcion() != null
                ? solicitud.fechaRecepcion()
                : LocalDateTime.now();

        String codigoLote = solicitud.codigoLote().trim();
        Lote lote = obtenerOActualizarLote(articulo, ubicacion, codigoLote,
                solicitud.cantidad(), solicitud.fechaVencimiento(), fechaRecepcion.toLocalDate());

        helper.actualizarStockActual(articulo, solicitud.cantidad());

        MovimientoInventario movimiento = helper.crearMovimiento(
                TipoMovimiento.INGRESO, articulo, lote, solicitud.cantidad(), null, ubicacion);
        movimiento.setFechaMovimiento(fechaRecepcion);
        movimiento = movimientoRepository.save(movimiento);

        String docRef = (solicitud.documentoReferencia() != null && !solicitud.documentoReferencia().isBlank())
                ? solicitud.documentoReferencia().trim()
                : "ING-" + codigoLote;

        Usuario usuarioActual = helper.obtenerUsuarioActual();
        if (usuarioActual != null) {
            IngresoCabecera cabecera = crearCabecera(proveedor, docRef, fechaRecepcion, usuarioActual);
            agregarDetalle(cabecera, articulo, solicitud.cantidad(), codigoLote, solicitud.fechaVencimiento());
            ingresoCabeceraRepository.save(cabecera);

            helper.registrarEnKardex(articulo, "INGRESO", docRef, solicitud.cantidad(),
                    articulo.getStockActual(), usuarioActual, fechaRecepcion);
        }

        return MovimientoResponseDTO.desde(movimiento);
    }

    @Transactional
    public List<MovimientoResponseDTO> registrarIngresoMultiple(IngresoLoteMultipleRequestDTO solicitud) {
        Proveedor proveedor = proveedorRepository.findById(solicitud.proveedorId())
                .orElseThrow(() -> new RecursoNoEncontradoException("Proveedor no encontrado"));
        LocalDateTime fechaRecepcion = solicitud.fechaRecepcion() != null
                ? solicitud.fechaRecepcion()
                : LocalDateTime.now();
        String docRef = solicitud.documentoReferencia().trim();

        Usuario usuarioActual = helper.obtenerUsuarioActual();
        IngresoCabecera cabecera = usuarioActual != null
                ? crearCabecera(proveedor, docRef, fechaRecepcion, usuarioActual)
                : null;

        List<MovimientoResponseDTO> resultado = new ArrayList<>();
        for (IngresoLoteMultipleRequestDTO.ItemIngresoDTO item : solicitud.items()) {
            Articulo articulo = articuloRepository.findById(item.articuloId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Articulo no encontrado: " + item.articuloId()));
            Ubicacion ubicacion = ubicacionRepository.findById(item.ubicacionId())
                    .orElseThrow(() -> new RecursoNoEncontradoException("Ubicacion no encontrada: " + item.ubicacionId()));

            String codigoLote = item.codigoLote().trim();
            Lote lote = obtenerOActualizarLote(articulo, ubicacion, codigoLote,
                    item.cantidad(), item.fechaVencimiento(), fechaRecepcion.toLocalDate());

            helper.actualizarStockActual(articulo, item.cantidad());

            MovimientoInventario mov = helper.crearMovimiento(
                    TipoMovimiento.INGRESO, articulo, lote, item.cantidad(), null, ubicacion);
            mov.setFechaMovimiento(fechaRecepcion);
            resultado.add(MovimientoResponseDTO.desde(movimientoRepository.save(mov)));

            if (cabecera != null) {
                agregarDetalle(cabecera, articulo, item.cantidad(), codigoLote, item.fechaVencimiento());
                helper.registrarEnKardex(articulo, "INGRESO", docRef + " (" + codigoLote + ")",
                        item.cantidad(), articulo.getStockActual(), usuarioActual, fechaRecepcion);
            }
        }

        if (cabecera != null) {
            ingresoCabeceraRepository.save(cabecera);
        }

        return resultado;
    }

    @Transactional(readOnly = true)
    public List<IngresoCabecera> listarDocumentosIngreso() {
        return ingresoCabeceraRepository.findAllByOrderByFechaRecepcionDesc();
    }

    private Lote obtenerOActualizarLote(Articulo articulo, Ubicacion ubicacion, String codigoLote,
                                        BigDecimal cantidad, LocalDate fechaVencimiento, LocalDate fechaIngreso) {
        Lote lote = loteRepository.findByArticulo_IdArticuloAndCodigoLoteAndUbicacion_Id(
                        articulo.getIdArticulo(), codigoLote, ubicacion.getId())
                .orElseGet(Lote::new);
        if (lote.getId() == null) {
            lote.setArticulo(articulo);
            lote.setCodigoLote(codigoLote);
            lote.setCantidad(BigDecimal.ZERO);
            lote.setFechaIngreso(fechaIngreso);
        }
        lote.setUbicacion(ubicacion);
        lote.setFechaVencimiento(fechaVencimiento);
        lote.setCantidad(lote.getCantidad().add(cantidad));
        lote.setEstado(EstadoLote.DISPONIBLE);
        return loteRepository.save(lote);
    }

    private IngresoCabecera crearCabecera(Proveedor proveedor, String docRef,
                                          LocalDateTime fechaRecepcion, Usuario usuario) {
        IngresoCabecera cabecera = new IngresoCabecera();
        cabecera.setProveedor(proveedor);
        cabecera.setDocumentoReferencia(docRef);
        cabecera.setFechaRecepcion(fechaRecepcion);
        cabecera.setUsuario(usuario);
        cabecera.setEstado("COMPLETADO");
        return cabecera;
    }

    private void agregarDetalle(IngresoCabecera cabecera, Articulo articulo, BigDecimal cantidad,
                                String codigoLote, LocalDate fechaVencimiento) {
        IngresoDetalle detalle = new IngresoDetalle();
        detalle.setIngresoCabecera(cabecera);
        detalle.setArticulo(articulo);
        detalle.setCantidadRecibida(cantidad);
        detalle.setNumeroLote(codigoLote);
        detalle.setFechaVencimiento(fechaVencimiento.atStartOfDay());
        cabecera.getDetalles().add(detalle);
    }
}
