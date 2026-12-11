/* ============================================================================
   SISTEMA DE GESTION DE INVENTARIO Y ALMACEN - ELECTROMECANICA ANDINA S.A.C.
   SCRIPT DE BASE DE DATOS SQL SERVER (DDL EXACTO JPA/HIBERNATE + DATOS SEMILLA)
   Base de Datos: bd_almacen
   ============================================================================ */

IF NOT EXISTS (SELECT name FROM sys.databases WHERE name = N'bd_almacen')
BEGIN
    CREATE DATABASE bd_almacen;
END
GO

USE bd_almacen;
GO

/* ============================================================================
   0. LIMPIEZA TOTAL DE TABLAS PREVIAS (EVITA CONFLICTOS DE ESQUEMA CON HIBERNATE)
   ============================================================================ */

-- Eliminar posibles tablas con nombres en plural de versiones anteriores
IF OBJECT_ID('dbo.movimientos_inventario', 'U') IS NOT NULL DROP TABLE dbo.movimientos_inventario;
IF OBJECT_ID('dbo.transferencias_detalle', 'U') IS NOT NULL DROP TABLE dbo.transferencias_detalle;
IF OBJECT_ID('dbo.transferencias_cabecera', 'U') IS NOT NULL DROP TABLE dbo.transferencias_cabecera;
IF OBJECT_ID('dbo.salidas_produccion_detalle', 'U') IS NOT NULL DROP TABLE dbo.salidas_produccion_detalle;
IF OBJECT_ID('dbo.salidas_produccion_cabecera', 'U') IS NOT NULL DROP TABLE dbo.salidas_produccion_cabecera;
IF OBJECT_ID('dbo.ingresos_detalle', 'U') IS NOT NULL DROP TABLE dbo.ingresos_detalle;
IF OBJECT_ID('dbo.ingresos_cabecera', 'U') IS NOT NULL DROP TABLE dbo.ingresos_cabecera;
IF OBJECT_ID('dbo.lotes', 'U') IS NOT NULL DROP TABLE dbo.lotes;

-- Eliminar tablas transaccionales e intermedias actuales en orden de dependencias (FK)
IF OBJECT_ID('dbo.ajuste_inventario_detalle', 'U') IS NOT NULL DROP TABLE dbo.ajuste_inventario_detalle;
IF OBJECT_ID('dbo.ajuste_inventario', 'U') IS NOT NULL DROP TABLE dbo.ajuste_inventario;
IF OBJECT_ID('dbo.solicitud_material_detalle', 'U') IS NOT NULL DROP TABLE dbo.solicitud_material_detalle;
IF OBJECT_ID('dbo.solicitud_material', 'U') IS NOT NULL DROP TABLE dbo.solicitud_material;
IF OBJECT_ID('dbo.usuario_rol', 'U') IS NOT NULL DROP TABLE dbo.usuario_rol;
IF OBJECT_ID('dbo.rol_permiso', 'U') IS NOT NULL DROP TABLE dbo.rol_permiso;
IF OBJECT_ID('dbo.kardex', 'U') IS NOT NULL DROP TABLE dbo.kardex;
IF OBJECT_ID('dbo.movimiento_inventario', 'U') IS NOT NULL DROP TABLE dbo.movimiento_inventario;
IF OBJECT_ID('dbo.transferencia_detalle', 'U') IS NOT NULL DROP TABLE dbo.transferencia_detalle;
IF OBJECT_ID('dbo.transferencia_cabecera', 'U') IS NOT NULL DROP TABLE dbo.transferencia_cabecera;
IF OBJECT_ID('dbo.salida_produccion_detalle', 'U') IS NOT NULL DROP TABLE dbo.salida_produccion_detalle;
IF OBJECT_ID('dbo.salida_produccion_cabecera', 'U') IS NOT NULL DROP TABLE dbo.salida_produccion_cabecera;
IF OBJECT_ID('dbo.ingreso_detalle', 'U') IS NOT NULL DROP TABLE dbo.ingreso_detalle;
IF OBJECT_ID('dbo.ingreso_cabecera', 'U') IS NOT NULL DROP TABLE dbo.ingreso_cabecera;
IF OBJECT_ID('dbo.lote', 'U') IS NOT NULL DROP TABLE dbo.lote;
IF OBJECT_ID('dbo.articulo', 'U') IS NOT NULL DROP TABLE dbo.articulo;
IF OBJECT_ID('dbo.articulos', 'U') IS NOT NULL DROP TABLE dbo.articulos;
IF OBJECT_ID('dbo.proveedor', 'U') IS NOT NULL DROP TABLE dbo.proveedor;
IF OBJECT_ID('dbo.proveedores', 'U') IS NOT NULL DROP TABLE dbo.proveedores;
IF OBJECT_ID('dbo.ubicacion', 'U') IS NOT NULL DROP TABLE dbo.ubicacion;
IF OBJECT_ID('dbo.ubicaciones', 'U') IS NOT NULL DROP TABLE dbo.ubicaciones;
IF OBJECT_ID('dbo.unidad_medida', 'U') IS NOT NULL DROP TABLE dbo.unidad_medida;
IF OBJECT_ID('dbo.unidades_medida', 'U') IS NOT NULL DROP TABLE dbo.unidades_medida;
IF OBJECT_ID('dbo.categoria', 'U') IS NOT NULL DROP TABLE dbo.categoria;
IF OBJECT_ID('dbo.categorias', 'U') IS NOT NULL DROP TABLE dbo.categorias;
IF OBJECT_ID('dbo.usuario', 'U') IS NOT NULL DROP TABLE dbo.usuario;
IF OBJECT_ID('dbo.rol', 'U') IS NOT NULL DROP TABLE dbo.rol;
IF OBJECT_ID('dbo.permiso', 'U') IS NOT NULL DROP TABLE dbo.permiso;
GO

/* ============================================================================
   1. TABLAS DE SEGURIDAD Y CONTROL DE ACCESO
   ============================================================================ */

CREATE TABLE dbo.permiso (
    id_permiso BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    codigo VARCHAR(60) NOT NULL UNIQUE,
    nombre VARCHAR(100) NOT NULL,
    modulo VARCHAR(40) NOT NULL,
    ruta VARCHAR(120) NULL,
    tipo VARCHAR(20) NOT NULL,
    mostrar_en_menu BIT NOT NULL DEFAULT 1,
    orden INT NOT NULL DEFAULT 0
);

CREATE TABLE dbo.rol (
    id_rol BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    nombre VARCHAR(40) NOT NULL UNIQUE,
    descripcion VARCHAR(150) NULL,
    activo BIT NOT NULL DEFAULT 1
);

CREATE TABLE dbo.rol_permiso (
    id_rol BIGINT NOT NULL,
    id_permiso BIGINT NOT NULL,
    PRIMARY KEY (id_rol, id_permiso),
    CONSTRAINT FK_rol_permiso_rol FOREIGN KEY (id_rol) REFERENCES dbo.rol(id_rol),
    CONSTRAINT FK_rol_permiso_permiso FOREIGN KEY (id_permiso) REFERENCES dbo.permiso(id_permiso)
);

CREATE TABLE dbo.usuario (
    id_usuario BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    username VARCHAR(50) NOT NULL UNIQUE,
    password_hash VARCHAR(100) NOT NULL,
    nombre_completo VARCHAR(100) NOT NULL,
    email VARCHAR(100) NULL,
    activo BIT NOT NULL DEFAULT 1,
    fecha_creacion DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    ultimo_acceso DATETIME2(7) NULL
);

CREATE TABLE dbo.usuario_rol (
    id_usuario BIGINT NOT NULL,
    id_rol BIGINT NOT NULL,
    PRIMARY KEY (id_usuario, id_rol),
    CONSTRAINT FK_usuario_rol_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuario(id_usuario),
    CONSTRAINT FK_usuario_rol_rol FOREIGN KEY (id_rol) REFERENCES dbo.rol(id_rol)
);

/* ============================================================================
   2. TABLAS BASICAS / CATALOGOS MAESTROS
   ============================================================================ */

CREATE TABLE dbo.categoria (
    id_categoria INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE dbo.unidad_medida (
    id_unidad_medida INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    nombre VARCHAR(50) NOT NULL,
    abreviatura VARCHAR(10) NOT NULL UNIQUE
);

CREATE TABLE dbo.ubicacion (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    nombre VARCHAR(100) NOT NULL,
    codigo VARCHAR(50) NOT NULL UNIQUE,
    tipo VARCHAR(50) NOT NULL
);

CREATE TABLE dbo.proveedor (
    id_proveedor INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    razon_social VARCHAR(150) NOT NULL,
    ruc VARCHAR(11) NOT NULL UNIQUE,
    contacto VARCHAR(100) NULL
);

CREATE TABLE dbo.articulo (
    id_articulo INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    codigo_interno VARCHAR(50) NOT NULL UNIQUE,
    descripcion VARCHAR(255) NOT NULL,
    id_categoria INT NOT NULL,
    id_unidad_medida INT NOT NULL,
    id_ubicacion BIGINT NOT NULL,
    stock_minimo NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    stock_actual NUMERIC(10,2) NOT NULL DEFAULT 0.00,
    CONSTRAINT FK_articulo_categoria FOREIGN KEY (id_categoria) REFERENCES dbo.categoria(id_categoria),
    CONSTRAINT FK_articulo_unidad FOREIGN KEY (id_unidad_medida) REFERENCES dbo.unidad_medida(id_unidad_medida),
    CONSTRAINT FK_articulo_ubicacion FOREIGN KEY (id_ubicacion) REFERENCES dbo.ubicacion(id)
);

/* ============================================================================
   3. TABLAS TRANSACCIONALES DE ALMACEN Y KARDEX
   ============================================================================ */

CREATE TABLE dbo.lote (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    codigo_lote VARCHAR(80) NOT NULL,
    articulo_id INT NOT NULL,
    ubicacion_id BIGINT NOT NULL,
    cantidad NUMERIC(19,3) NOT NULL DEFAULT 0.000,
    fecha_ingreso DATE NOT NULL,
    fecha_vencimiento DATE NOT NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'DISPONIBLE',
    CONSTRAINT uk_lote_articulo_codigo_ubicacion UNIQUE (articulo_id, codigo_lote, ubicacion_id),
    CONSTRAINT FK_lote_articulo FOREIGN KEY (articulo_id) REFERENCES dbo.articulo(id_articulo),
    CONSTRAINT FK_lote_ubicacion FOREIGN KEY (ubicacion_id) REFERENCES dbo.ubicacion(id)
);

CREATE TABLE dbo.ingreso_cabecera (
    id_ingreso INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    fecha_recepcion DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    documento_referencia VARCHAR(50) NOT NULL,
    estado VARCHAR(20) NULL DEFAULT 'COMPLETADO',
    id_proveedor INT NULL,
    id_usuario BIGINT NOT NULL,
    CONSTRAINT FK_ingreso_proveedor FOREIGN KEY (id_proveedor) REFERENCES dbo.proveedor(id_proveedor),
    CONSTRAINT FK_ingreso_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuario(id_usuario)
);

CREATE TABLE dbo.ingreso_detalle (
    id_detalle_ingreso INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_ingreso INT NOT NULL,
    id_articulo INT NOT NULL,
    cantidad_recibida NUMERIC(10,2) NOT NULL,
    numero_lote VARCHAR(50) NOT NULL,
    fecha_vencimiento DATETIME2(7) NULL,
    CONSTRAINT FK_ingreso_det_cab FOREIGN KEY (id_ingreso) REFERENCES dbo.ingreso_cabecera(id_ingreso),
    CONSTRAINT FK_ingreso_det_art FOREIGN KEY (id_articulo) REFERENCES dbo.articulo(id_articulo)
);

CREATE TABLE dbo.salida_produccion_cabecera (
    id_salida INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    fecha_salida DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    orden_produccion VARCHAR(50) NOT NULL,
    estado VARCHAR(20) NULL DEFAULT 'COMPLETADO',
    id_solicitante BIGINT NOT NULL,
    id_usuario BIGINT NOT NULL,
    CONSTRAINT FK_salida_solicitante FOREIGN KEY (id_solicitante) REFERENCES dbo.usuario(id_usuario),
    CONSTRAINT FK_salida_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuario(id_usuario)
);

CREATE TABLE dbo.salida_produccion_detalle (
    id_detalle_salida INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_salida INT NOT NULL,
    id_articulo INT NOT NULL,
    id_detalle_ingreso INT NULL,
    cantidad_entregada NUMERIC(10,2) NOT NULL,
    CONSTRAINT FK_salida_det_cab FOREIGN KEY (id_salida) REFERENCES dbo.salida_produccion_cabecera(id_salida),
    CONSTRAINT FK_salida_det_art FOREIGN KEY (id_articulo) REFERENCES dbo.articulo(id_articulo),
    CONSTRAINT FK_salida_det_ing FOREIGN KEY (id_detalle_ingreso) REFERENCES dbo.ingreso_detalle(id_detalle_ingreso)
);

CREATE TABLE dbo.transferencia_cabecera (
    id_transferencia INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    fecha_transferencia DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    motivo VARCHAR(255) NULL,
    id_usuario BIGINT NOT NULL,
    CONSTRAINT FK_transferencia_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuario(id_usuario)
);

CREATE TABLE dbo.transferencia_detalle (
    id_detalle_transferencia INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_transferencia INT NOT NULL,
    id_articulo INT NOT NULL,
    cantidad_movida NUMERIC(10,2) NOT NULL,
    id_ubicacion_origen BIGINT NOT NULL,
    id_ubicacion_destino BIGINT NOT NULL,
    CONSTRAINT FK_transf_det_cab FOREIGN KEY (id_transferencia) REFERENCES dbo.transferencia_cabecera(id_transferencia),
    CONSTRAINT FK_transf_det_art FOREIGN KEY (id_articulo) REFERENCES dbo.articulo(id_articulo),
    CONSTRAINT FK_transf_det_orig FOREIGN KEY (id_ubicacion_origen) REFERENCES dbo.ubicacion(id),
    CONSTRAINT FK_transf_det_dest FOREIGN KEY (id_ubicacion_destino) REFERENCES dbo.ubicacion(id)
);

CREATE TABLE dbo.movimiento_inventario (
    id BIGINT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    tipo_movimiento VARCHAR(20) NOT NULL,
    cantidad NUMERIC(19,3) NOT NULL,
    fecha_movimiento DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    articulo_id INT NOT NULL,
    lote_id BIGINT NOT NULL,
    ubicacion_origen_id BIGINT NULL,
    ubicacion_destino_id BIGINT NULL,
    CONSTRAINT FK_mov_articulo FOREIGN KEY (articulo_id) REFERENCES dbo.articulo(id_articulo),
    CONSTRAINT FK_mov_lote FOREIGN KEY (lote_id) REFERENCES dbo.lote(id),
    CONSTRAINT FK_mov_orig FOREIGN KEY (ubicacion_origen_id) REFERENCES dbo.ubicacion(id),
    CONSTRAINT FK_mov_dest FOREIGN KEY (ubicacion_destino_id) REFERENCES dbo.ubicacion(id)
);

CREATE TABLE dbo.kardex (
    id_kardex INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    fecha_movimiento DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    tipo_movimiento VARCHAR(20) NOT NULL,
    referencia_documento VARCHAR(50) NOT NULL,
    id_articulo INT NOT NULL,
    cantidad NUMERIC(10,2) NOT NULL,
    saldo_resultante NUMERIC(10,2) NOT NULL,
    id_usuario BIGINT NOT NULL,
    CONSTRAINT FK_kardex_articulo FOREIGN KEY (id_articulo) REFERENCES dbo.articulo(id_articulo),
    CONSTRAINT FK_kardex_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuario(id_usuario)
);

CREATE TABLE dbo.solicitud_material (
    id_solicitud INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    orden_produccion VARCHAR(50) NOT NULL,
    fecha_solicitud DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    estado VARCHAR(20) NOT NULL DEFAULT 'PENDIENTE',
    observacion VARCHAR(255) NULL,
    motivo_rechazo VARCHAR(255) NULL,
    fecha_respuesta DATETIME2(7) NULL,
    id_solicitante BIGINT NOT NULL,
    id_usuario_atiende BIGINT NULL,
    CONSTRAINT FK_solicitud_solicitante FOREIGN KEY (id_solicitante) REFERENCES dbo.usuario(id_usuario),
    CONSTRAINT FK_solicitud_atiende FOREIGN KEY (id_usuario_atiende) REFERENCES dbo.usuario(id_usuario)
);

CREATE TABLE dbo.solicitud_material_detalle (
    id_detalle_solicitud INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_solicitud INT NOT NULL,
    id_articulo INT NOT NULL,
    cantidad_solicitada NUMERIC(10,2) NOT NULL,
    CONSTRAINT FK_sol_det_cab FOREIGN KEY (id_solicitud) REFERENCES dbo.solicitud_material(id_solicitud),
    CONSTRAINT FK_sol_det_art FOREIGN KEY (id_articulo) REFERENCES dbo.articulo(id_articulo)
);

CREATE TABLE dbo.ajuste_inventario (
    id_ajuste INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    codigo_documento VARCHAR(40) NOT NULL UNIQUE,
    fecha_ajuste DATETIME2(7) NOT NULL DEFAULT SYSDATETIME(),
    motivo VARCHAR(150) NOT NULL,
    observaciones VARCHAR(300) NULL,
    estado VARCHAR(20) NOT NULL DEFAULT 'APLICADO',
    id_usuario BIGINT NOT NULL,
    CONSTRAINT FK_ajuste_usuario FOREIGN KEY (id_usuario) REFERENCES dbo.usuario(id_usuario)
);

CREATE TABLE dbo.ajuste_inventario_detalle (
    id_detalle_ajuste INT IDENTITY(1,1) NOT NULL PRIMARY KEY,
    id_ajuste INT NOT NULL,
    id_articulo INT NOT NULL,
    stock_teorico NUMERIC(10,2) NOT NULL,
    stock_fisico NUMERIC(10,2) NOT NULL,
    diferencia NUMERIC(10,2) NOT NULL,
    CONSTRAINT FK_ajuste_det_cab FOREIGN KEY (id_ajuste) REFERENCES dbo.ajuste_inventario(id_ajuste),
    CONSTRAINT FK_ajuste_det_art FOREIGN KEY (id_articulo) REFERENCES dbo.articulo(id_articulo)
);
GO

/* ============================================================================
   4. INSERCION DE REGISTROS EN LAS TABLAS (DATOS SEMILLA COMPLETOS)
   Nota: Al iniciar Spring Boot, CargaInicial.java sincroniza automaticamente
   las contraseñas BCrypt ('Admin2026*') de los 5 usuarios corporativos.
   ============================================================================ */

-- 4.1 PERMISOS (20 permisos RBAC)
INSERT INTO dbo.permiso (codigo, nombre, modulo, ruta, tipo, mostrar_en_menu, orden) VALUES
('ARTICULO_VER', 'Consultar stock', 'Inventario', '/api/articulos', 'VER', 1, 11),
('ARTICULO_GESTIONAR', 'Crear y editar articulos', 'Inventario', NULL, 'EDITAR', 0, 12),
('STOCK_AJUSTAR', 'Ajuste de inventario', 'Inventario', '/api/ajustes', 'CREAR', 1, 13),
('INGRESO_VER', 'Ver recepciones', 'Recepciones', '/api/ingresos', 'VER', 1, 21),
('INGRESO_CREAR', 'Registrar recepcion', 'Recepciones', NULL, 'CREAR', 0, 22),
('SOLICITUD_CREAR', 'Solicitar materiales', 'Despachos', '/api/solicitudes', 'CREAR', 1, 31),
('SOLICITUD_VER_PROPIAS', 'Mis solicitudes', 'Despachos', '/api/solicitudes/mias', 'VER', 1, 32),
('SALIDA_VER', 'Ver despachos', 'Despachos', '/api/salidas', 'VER', 1, 33),
('SALIDA_APROBAR', 'Aprobar salida', 'Despachos', NULL, 'APROBAR', 0, 34),
('SALIDA_ATENDER', 'Despachar materiales', 'Despachos', NULL, 'CREAR', 0, 35),
('TRANSFER_VER', 'Ver transferencias', 'Transferencias', '/api/transferencias', 'VER', 1, 41),
('TRANSFER_CREAR', 'Registrar transferencia', 'Transferencias', NULL, 'CREAR', 0, 42),
('KARDEX_VER', 'Consultar Kardex', 'Kardex y reportes', '/api/kardex', 'VER', 1, 51),
('REPORTE_STOCK_MINIMO', 'Articulos bajo minimo', 'Kardex y reportes', '/api/reportes/minimos', 'VER', 1, 52),
('REPORTE_VALORIZADO', 'Inventario valorizado', 'Kardex y reportes', '/api/reportes/valorizado', 'VER', 1, 53),
('REPORTE_VENCIMIENTOS', 'Lotes por vencer', 'Kardex y reportes', '/api/reportes/vencimientos', 'VER', 1, 54),
('MAESTRO_GESTIONAR', 'Categorias, unidades y ubicaciones', 'Maestros', '/api/maestros', 'VER', 1, 61),
('PROVEEDOR_GESTIONAR', 'Proveedores', 'Maestros', '/api/proveedores', 'VER', 1, 62),
('USUARIO_GESTIONAR', 'Usuarios', 'Seguridad', '/api/usuarios', 'VER', 1, 71),
('ROL_GESTIONAR', 'Roles y permisos', 'Seguridad', '/api/roles', 'VER', 1, 72);

-- 4.2 ROLES (5 roles del negocio)
INSERT INTO dbo.rol (nombre, descripcion, activo) VALUES
('ADMINISTRADOR', 'Acceso total y gestion de usuarios', 1),
('JEFE_ALMACEN', 'Supervisa, aprueba salidas, ajusta inventario y gestiona usuarios/roles', 1),
('ALMACENERO', 'Ejecuta movimientos fisicos de almacen', 1),
('SOLICITANTE', 'Solicita materiales para produccion', 1),
('COSTOS', 'Consulta Kardex y reportes valorizados', 1);

-- Asignar todos los permisos al ADMINISTRADOR (id_rol = 1)
INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT 1, id_permiso FROM dbo.permiso;

-- Asignar permisos a JEFE_ALMACEN (id_rol = 2)
INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT 2, id_permiso FROM dbo.permiso WHERE codigo IN (
    'ARTICULO_VER','ARTICULO_GESTIONAR','STOCK_AJUSTAR','INGRESO_VER','INGRESO_CREAR',
    'SALIDA_VER','SALIDA_APROBAR','SALIDA_ATENDER','TRANSFER_VER','TRANSFER_CREAR',
    'KARDEX_VER','REPORTE_STOCK_MINIMO','REPORTE_VALORIZADO','REPORTE_VENCIMIENTOS',
    'MAESTRO_GESTIONAR','PROVEEDOR_GESTIONAR','USUARIO_GESTIONAR','ROL_GESTIONAR'
);

-- Asignar permisos a ALMACENERO (id_rol = 3)
INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT 3, id_permiso FROM dbo.permiso WHERE codigo IN (
    'ARTICULO_VER','INGRESO_VER','INGRESO_CREAR','SALIDA_VER','SALIDA_ATENDER',
    'TRANSFER_VER','TRANSFER_CREAR','KARDEX_VER','REPORTE_STOCK_MINIMO','REPORTE_VENCIMIENTOS'
);

-- Asignar permisos a SOLICITANTE (id_rol = 4)
INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT 4, id_permiso FROM dbo.permiso WHERE codigo IN (
    'ARTICULO_VER','SOLICITUD_CREAR','SOLICITUD_VER_PROPIAS'
);

-- Asignar permisos a COSTOS (id_rol = 5)
INSERT INTO dbo.rol_permiso (id_rol, id_permiso)
SELECT 5, id_permiso FROM dbo.permiso WHERE codigo IN (
    'ARTICULO_VER','INGRESO_VER','SALIDA_VER','TRANSFER_VER',
    'KARDEX_VER','REPORTE_STOCK_MINIMO','REPORTE_VALORIZADO','REPORTE_VENCIMIENTOS'
);

-- 4.3 USUARIOS (Contraseña: Admin2026*)
INSERT INTO dbo.usuario (username, password_hash, nombre_completo, email, activo) VALUES
('admin', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1T5pW3vJ8sL9mN2pQ4rS6tU8vW2', 'Administrador del Sistema', 'admin@electromecanicaandina.com', 1),
('jefe.almacen', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1T5pW3vJ8sL9mN2pQ4rS6tU8vW2', 'Carlos Mendoza (Jefe de Almacen)', 'cmendoza@electromecanicaandina.com', 1),
('almacenero', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1T5pW3vJ8sL9mN2pQ4rS6tU8vW2', 'Luis Paredes (Operador Almacen)', 'lparedes@electromecanicaandina.com', 1),
('solicitante', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1T5pW3vJ8sL9mN2pQ4rS6tU8vW2', 'Ana Torres (Supervisora Produccion)', 'atorres@electromecanicaandina.com', 1),
('costos', '$2a$10$7EqJtq98hPqEX7fNZaFWoOHi6M1T5pW3vJ8sL9mN2pQ4rS6tU8vW2', 'Jorge Ramirez (Analista de Costos)', 'jramirez@electromecanicaandina.com', 1);

INSERT INTO dbo.usuario_rol (id_usuario, id_rol) VALUES
(1, 1), (2, 2), (3, 3), (4, 4), (5, 5);

-- 4.4 CATEGORIAS
INSERT INTO dbo.categoria (nombre) VALUES
('Materiales Electricos'),
('Componentes Mecanicos'),
('Herramientas e Insumos'),
('Equipos de Proteccion (EPP)');

-- 4.5 UNIDADES DE MEDIDA
INSERT INTO dbo.unidad_medida (nombre, abreviatura) VALUES
('Unidad', 'UND'),
('Metro', 'M'),
('Kilogramo', 'KG'),
('Litro', 'LT'),
('Rollo', 'RLL');

-- 4.6 UBICACIONES
INSERT INTO dbo.ubicacion (nombre, codigo, tipo) VALUES
('Almacen Principal - Estante A1', 'ALM-A1', 'ESTANTERIA'),
('Almacen Principal - Estante B1', 'ALM-B1', 'ESTANTERIA'),
('Zona de Recepcion', 'REC-01', 'RECEPCION'),
('Planta de Produccion', 'PROD-01', 'PRODUCCION');

-- 4.7 PROVEEDORES
INSERT INTO dbo.proveedor (razon_social, ruc, contacto) VALUES
('Suministros Industriales Andinos SAC', '20512345678', 'ventas@suministrosandinos.pe'),
('Importadora Electromecanica Peru SAA', '20609876543', 'contacto@imep.com.pe'),
('Ferreyros Industrial Corp SAC', '20100028698', 'atencion@ferreyrosind.pe');

-- 4.8 ARTICULOS
INSERT INTO dbo.articulo (codigo_interno, descripcion, id_categoria, id_unidad_medida, id_ubicacion, stock_minimo, stock_actual) VALUES
('EL-00101', 'Interruptor Termomagnetico Trifasico 63A', 1, 1, 1, 10.00, 25.00),
('EL-00102', 'Cable THW-90 12 AWG Indeco (Rollo 100m)', 1, 5, 1, 8.00, 14.00),
('MC-00201', 'Rodamiento Rigido de Bolas SKF 6205-2RSH', 2, 1, 2, 20.00, 12.00),
('IN-00301', 'Lubricante Dielectrico Industrial WD-40', 3, 4, 2, 15.00, 30.00),
('EP-00401', 'Guantes Dielectricos Clase 00 Certificados', 4, 1, 1, 12.00, 8.00);

-- 4.9 LOTES (estado = DISPONIBLE para coincidir con enum EstadoLote)
-- Nota: suma de lotes por articulo coincide exactamente con articulo.stock_actual (25, 14, 12, 30, 8 = 89 uds)
INSERT INTO dbo.lote (codigo_lote, articulo_id, ubicacion_id, cantidad, fecha_ingreso, fecha_vencimiento, estado) VALUES
('LOT-2026-001', 1, 1, 20.000, CAST(DATEADD(DAY, -3, GETDATE()) AS DATE), '2027-06-15', 'DISPONIBLE'),
('LOT-2026-002', 2, 1, 14.000, CAST(DATEADD(DAY, -3, GETDATE()) AS DATE), '2028-01-20', 'DISPONIBLE'),
('LOT-2026-003', 3, 2, 12.000, CAST(DATEADD(DAY, -3, GETDATE()) AS DATE), CAST(DATEADD(DAY, 20, GETDATE()) AS DATE), 'DISPONIBLE'),
('LOT-2026-004', 4, 2, 30.000, CAST(DATEADD(DAY, -3, GETDATE()) AS DATE), CAST(DATEADD(DAY, 15, GETDATE()) AS DATE), 'DISPONIBLE'),
('LOT-2026-005', 5, 1,  8.000, CAST(DATEADD(DAY, -3, GETDATE()) AS DATE), '2027-05-10', 'DISPONIBLE'),
('LOT-2026-001', 1, 2,  5.000, CAST(DATEADD(DAY, -3, GETDATE()) AS DATE), '2027-06-15', 'DISPONIBLE');

-- 4.10 INGRESOS DE MATERIALES (RF-07 / RF-08: cabecera y detalle)
INSERT INTO dbo.ingreso_cabecera (fecha_recepcion, documento_referencia, estado, id_proveedor, id_usuario) VALUES
(DATEADD(DAY, -3, SYSDATETIME()), 'GR-001-00451', 'COMPLETADO', 1, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'GR-001-00452', 'COMPLETADO', 2, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'GR-001-00453', 'COMPLETADO', 1, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'GR-001-00454', 'COMPLETADO', 3, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'GR-001-00455', 'COMPLETADO', 2, 1);

INSERT INTO dbo.ingreso_detalle (id_ingreso, id_articulo, cantidad_recibida, numero_lote, fecha_vencimiento) VALUES
(1, 1, 30.00, 'LOT-2026-001', '2027-06-15T00:00:00'),
(2, 2, 14.00, 'LOT-2026-002', '2028-01-20T00:00:00'),
(3, 3, 12.00, 'LOT-2026-003', DATEADD(DAY, 20, SYSDATETIME())),
(4, 4, 32.00, 'LOT-2026-004', DATEADD(DAY, 15, SYSDATETIME())),
(5, 5,  8.00, 'LOT-2026-005', '2027-05-10T00:00:00');

-- 4.11 SOLICITUDES DE MATERIALES DE PRODUCCION (RF-09: 1 ATENDIDA + 1 PENDIENTE)
INSERT INTO dbo.solicitud_material (orden_produccion, fecha_solicitud, estado, observacion, motivo_rechazo, fecha_respuesta, id_solicitante, id_usuario_atiende) VALUES
('OP-2026-080', DATEADD(DAY, -2, SYSDATETIME()), 'ATENDIDA', 'Insumos para tablero electrico linea A', NULL, DATEADD(HOUR, 1, DATEADD(DAY, -2, SYSDATETIME())), 4, 3),
('OP-2026-088', DATEADD(HOUR, -1, SYSDATETIME()), 'PENDIENTE', 'Insumos para ensamblaje de tablero electrico linea B', NULL, NULL, 4, NULL);

INSERT INTO dbo.solicitud_material_detalle (id_solicitud, id_articulo, cantidad_solicitada) VALUES
(1, 1, 5.00),
(2, 1, 4.00),
(2, 2, 2.00);

-- 4.12 SALIDAS A PRODUCCION FIFO (RF-10: corresponde a OP-2026-080)
INSERT INTO dbo.salida_produccion_cabecera (fecha_salida, orden_produccion, estado, id_solicitante, id_usuario) VALUES
(DATEADD(HOUR, 1, DATEADD(DAY, -2, SYSDATETIME())), 'OP-2026-080', 'COMPLETADO', 4, 3);

INSERT INTO dbo.salida_produccion_detalle (id_salida, id_articulo, id_detalle_ingreso, cantidad_entregada) VALUES
(1, 1, 1, 5.00);

-- 4.13 TRANSFERENCIAS INTERNAS ENTRE UBICACIONES (RF-11: 5 uds de EL-00101 de ALM-A1 a ALM-B1)
INSERT INTO dbo.transferencia_cabecera (fecha_transferencia, motivo, id_usuario) VALUES
(DATEADD(DAY, -1, SYSDATETIME()), 'Reubicacion de stock operativo a estante B1', 3);

INSERT INTO dbo.transferencia_detalle (id_transferencia, id_articulo, cantidad_movida, id_ubicacion_origen, id_ubicacion_destino) VALUES
(1, 1, 5.00, 1, 2);

-- 4.14 INVENTARIO FISICO Y AJUSTES (RF-15: conteo fisico de IN-00301 de 32 -> 30)
INSERT INTO dbo.ajuste_inventario (codigo_documento, fecha_ajuste, motivo, observaciones, estado, id_usuario) VALUES
('AJ-2026-0001', DATEADD(HOUR, -12, SYSDATETIME()), 'Conteo fisico ciclico de inventario', 'Merma de 2 litros verificada en Estante B1', 'APLICADO', 2);

INSERT INTO dbo.ajuste_inventario_detalle (id_ajuste, id_articulo, stock_teorico, stock_fisico, diferencia) VALUES
(1, 4, 32.00, 30.00, -2.00);

-- 4.15 MOVIMIENTOS DE INVENTARIO Y KARDEX CRONOLOGICO (RF-12: trazabilidad completa)
INSERT INTO dbo.movimiento_inventario (tipo_movimiento, cantidad, fecha_movimiento, articulo_id, lote_id, ubicacion_origen_id, ubicacion_destino_id) VALUES
('INGRESO',       30.000, DATEADD(DAY, -3, SYSDATETIME()), 1, 1, NULL, 1),
('INGRESO',       14.000, DATEADD(DAY, -3, SYSDATETIME()), 2, 2, NULL, 1),
('INGRESO',       12.000, DATEADD(DAY, -3, SYSDATETIME()), 3, 3, NULL, 2),
('INGRESO',       32.000, DATEADD(DAY, -3, SYSDATETIME()), 4, 4, NULL, 2),
('INGRESO',        8.000, DATEADD(DAY, -3, SYSDATETIME()), 5, 5, NULL, 1),
('SALIDA',         5.000, DATEADD(HOUR, 1, DATEADD(DAY, -2, SYSDATETIME())), 1, 1, 1, NULL),
('TRANSFERENCIA',  5.000, DATEADD(DAY, -1, SYSDATETIME()), 1, 1, 1, 2),
('AJUSTE',         2.000, DATEADD(HOUR, -12, SYSDATETIME()), 4, 4, 2, NULL);

INSERT INTO dbo.kardex (fecha_movimiento, tipo_movimiento, referencia_documento, id_articulo, cantidad, saldo_resultante, id_usuario) VALUES
(DATEADD(DAY, -3, SYSDATETIME()), 'INGRESO',       'GR-001-00451 (LOT-2026-001)', 1, 30.00, 30.00, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'INGRESO',       'GR-001-00452 (LOT-2026-002)', 2, 14.00, 14.00, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'INGRESO',       'GR-001-00453 (LOT-2026-003)', 3, 12.00, 12.00, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'INGRESO',       'GR-001-00454 (LOT-2026-004)', 4, 32.00, 32.00, 1),
(DATEADD(DAY, -3, SYSDATETIME()), 'INGRESO',       'GR-001-00455 (LOT-2026-005)', 5,  8.00,  8.00, 1),
(DATEADD(HOUR, 1, DATEADD(DAY, -2, SYSDATETIME())), 'SALIDA', 'OP-2026-080', 1, 5.00, 25.00, 3),
(DATEADD(DAY, -1, SYSDATETIME()), 'TRANSFERENCIA', 'TRF-LOT-2026-001', 1, 5.00, 25.00, 3),
(DATEADD(HOUR, -12, SYSDATETIME()), 'AJUSTE_SALIDA', 'AJ-2026-0001 - Conteo fisico ciclico', 4, 2.00, 30.00, 2);
GO
