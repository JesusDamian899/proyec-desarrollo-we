package com.example.inventario.Config;

import org.springframework.stereotype.Controller;
import org.springframework.web.bind.annotation.GetMapping;

@Controller
public class SpaController {

    @GetMapping({
        "/login", "/resumen", "/articulos", "/catalogos", "/proveedores",
        "/seguridad", "/almacen", "/solicitudes", "/ajustes", "/reportes"
    })
    public String forwardAngularRoutes() {
        return "forward:/index.html";
    }
}
