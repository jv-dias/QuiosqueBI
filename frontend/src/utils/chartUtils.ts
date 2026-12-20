export type TipoGraficoECharts = 'bar' | 'line' | 'pie';

export function mapChartType(tipoApi?: string | null): TipoGraficoECharts {
  switch (tipoApi?.toLowerCase().trim()) {
    case 'barras':
      return 'bar';
    case 'linha':
      return 'line';
    case 'pizza':
      return 'pie';
    default:
      return 'bar';
  }
}
