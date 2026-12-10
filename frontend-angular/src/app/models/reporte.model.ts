export interface ResumenDashboard {
  totalArticulos: number;
  stockTotalUnidades: number;
  articulosBajoMinimo: number;
  movimientosHoy: number;
  ingresosHoy: number;
  salidasHoy: number;
  transferenciasHoy: number;
  ajustesHoy: number;
  solicitudesPendientes: number;
  lotesPorVencer: number;
}

export interface FiltroStockReporte {
  categoriaId?: number | null;
  soloBajoStock?: boolean;
}

export interface FiltroMovimientosReporte {
  inicio?: string;
  fin?: string;
  tipo?: string;
  articuloId?: number | null;
}
