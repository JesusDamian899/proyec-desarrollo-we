package com.example.inventario.Servicios;

import com.example.inventario.DTOs.RolRequest;
import com.example.inventario.DTOs.RolResponse;
import com.example.inventario.Entidades.Permiso;
import com.example.inventario.Entidades.Rol;
import com.example.inventario.Excepciones.RecursoNoEncontradoException;
import com.example.inventario.Excepciones.ReglaNegocioException;
import com.example.inventario.Repositorios.RepositorioPermiso;
import com.example.inventario.Repositorios.RepositorioRol;
import com.example.inventario.Repositorios.RepositorioUsuario;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.TreeSet;
import java.util.stream.Collectors;

@Service
public class ImplServicioRol implements ServicioRol {

    private final RepositorioRol repositorio;
    private final RepositorioPermiso repositorioPermiso;
    private final RepositorioUsuario repositorioUsuario;

    public ImplServicioRol(RepositorioRol repositorio,
                           RepositorioPermiso repositorioPermiso,
                           RepositorioUsuario repositorioUsuario) {
        this.repositorio = repositorio;
        this.repositorioPermiso = repositorioPermiso;
        this.repositorioUsuario = repositorioUsuario;
    }

    @Override
    @Transactional(readOnly = true)
    public List<RolResponse> listar() {
        return repositorio.findAll().stream().map(this::aDto).toList();
    }

    @Override
    @Transactional(readOnly = true)
    public RolResponse buscarPorId(Long id) {
        Rol rol = repositorio.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException(
                        "El rol " + id + " no existe"));
        return aDto(rol);
    }

    @Override
    @Transactional
    public RolResponse guardar(RolRequest peticion) {
        String nombre = normalizarNombre(peticion.nombre());
        if (repositorio.existsByNombreIgnoreCase(nombre)) {
            throw new ReglaNegocioException("Ya existe un rol con el nombre '" + nombre + "'");
        }
        Rol rol = new Rol();
        rol.setNombre(nombre);
        rol.setDescripcion(peticion.descripcion() != null ? peticion.descripcion().trim() : "");
        rol.setActivo(true);
        rol.setPermisos(resolverPermisos(peticion.permisosIds()));
        return aDto(repositorio.save(rol));
    }

    @Override
    @Transactional
    public RolResponse actualizar(Long id, RolRequest peticion) {
        Rol rol = repositorio.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("El rol " + id + " no existe"));

        String nuevoNombre = normalizarNombre(peticion.nombre());
        if (!rol.getNombre().equalsIgnoreCase(nuevoNombre) && repositorio.existsByNombreIgnoreCase(nuevoNombre)) {
            throw new ReglaNegocioException("Ya existe otro rol con el nombre '" + nuevoNombre + "'");
        }
        if ("ADMINISTRADOR".equalsIgnoreCase(rol.getNombre()) && !"ADMINISTRADOR".equalsIgnoreCase(nuevoNombre)) {
            throw new ReglaNegocioException("No se puede renombrar el rol protegido ADMINISTRADOR");
        }

        rol.setNombre(nuevoNombre);
        rol.setDescripcion(peticion.descripcion() != null ? peticion.descripcion().trim() : "");
        rol.setPermisos(resolverPermisos(peticion.permisosIds()));
        return aDto(repositorio.save(rol));
    }

    @Override
    @Transactional
    public void eliminar(Long id) {
        Rol rol = repositorio.findById(id)
                .orElseThrow(() -> new RecursoNoEncontradoException("El rol " + id + " no existe"));

        if ("ADMINISTRADOR".equalsIgnoreCase(rol.getNombre())) {
            throw new ReglaNegocioException("No se puede eliminar el rol ADMINISTRADOR del sistema");
        }
        if (repositorioUsuario.existsByRoles_IdRol(id)) {
            throw new ReglaNegocioException(
                    "No se puede eliminar el rol '" + rol.getNombre() + "' porque tiene usuarios asignados");
        }
        repositorio.delete(rol);
    }

    private String normalizarNombre(String raw) {
        return raw.trim().toUpperCase().replaceAll("\\s+", "_");
    }

    private Set<Permiso> resolverPermisos(Set<Long> ids) {
        Set<Permiso> permisos = new HashSet<>();
        for (Long pid : ids) {
            Permiso permiso = repositorioPermiso.findById(pid)
                    .orElseThrow(() -> new RecursoNoEncontradoException("El permiso " + pid + " no existe"));
            permisos.add(permiso);
        }
        return permisos;
    }

    private RolResponse aDto(Rol rol) {
        return new RolResponse(
                rol.getIdRol(),
                rol.getNombre(),
                rol.getDescripcion(),
                rol.isActivo(),
                rol.getPermisos().stream()
                   .map(Permiso::getCodigo)
                   .collect(Collectors.toCollection(TreeSet::new)));
    }
}