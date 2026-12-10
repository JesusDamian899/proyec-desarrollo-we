package com.example.inventario.Config;

import org.springframework.boot.CommandLineRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;

@Configuration
public class CargaInicial {

    @Bean
    CommandLineRunner inicializar(CargaInicialSeguridad cargaSeguridad,
                                  CargaInicialInventario cargaInventario) {
        return args -> {
            cargaSeguridad.ejecutar();
            cargaInventario.ejecutar();
        };
    }
}
