export type TipoGraficoECharts = 'bar' | 'line' | 'pie' | 'boxplot' | 'histograma' | 'pareto';

export interface ItemDadoGrafico {
  categoria: string | number;
  valor: number;
}

export interface ItemBoxPlot {
  categoria: string;
  n: number;
  bigodeInferior: number;
  q1: number;
  mediana: number;
  q3: number;
  bigodeSuperior: number;
  media: number;
  desvioPadrao: number;
  iqr: number;
  minimoAbsoluto: number;
  maximoAbsoluto: number;
  outliersModerados: number[];
  outliersExtremos: number[];
}

export interface MetadadosBoxPlot {
  totalObservacoes: number;
  totalGrupos: number;
  totalOutliersModerados: number;
  totalOutliersExtremos: number;
  metodoQuantil: string;
  metodoBigodes: string;
}

export interface BinHistograma {
  limiteInferior: number;
  limiteSuperior: number;
  rotulo: string;
  frequencia: number;
  percentual: number;
}

export interface MetadadosHistograma {
  n: number;
  media: number;
  mediana: number;
  desvioPadrao: number;
  iqr: number;
  minimo: number;
  maximo: number;
  quantidadeBins: number;
  larguraBin: number;
  regraUtilizada: string;
}

export interface ItemPareto {
  categoria: string;
  valor: number;
  percentualIndividual: number;
  percentualAcumulado: number;
  ehVital80: boolean;
}

export interface MetadadosPareto {
  totalGeral: number;
  totalCategorias: number;
  quantidadeVitais80: number;
  percentualCategoriasVitais: number;
  valorVitais80: number;
  percentualValorVitais80: number;
  quantidadeRestantes: number;
  valorRestantes: number;
  percentualValorRestantes: number;
  indiceCorte80: number;
}

export type DadoGraficoQualquer = ItemDadoGrafico | ItemBoxPlot | BinHistograma | ItemPareto;
export type MetadadosGrafico = MetadadosBoxPlot | MetadadosHistograma | MetadadosPareto;

export interface ResultadoGrafico {
  titulo: string;
  tipoGrafico: string;
  dados: DadoGraficoQualquer[];
  metadados?: MetadadosGrafico | null;
}

const REGEX_DATA_ISO_COM_HORA = /^(\d{4}-\d{2}-\d{2})T/;

export function mapChartType(tipoApi?: string | null): TipoGraficoECharts {
  switch (tipoApi?.toLowerCase().trim()) {
    case 'barras':
      return 'bar';
    case 'linha':
      return 'line';
    case 'pizza':
      return 'pie';
    case 'boxplot':
      return 'boxplot';
    case 'histograma':
      return 'histograma';
    case 'pareto':
      return 'pareto';
    default:
      return 'bar';
  }
}

export function ehGraficoLarguraTotal(tipoApi?: string | null): boolean {
  const tipo = mapChartType(tipoApi);
  return tipo === 'line' || tipo === 'boxplot' || tipo === 'histograma' || tipo === 'pareto';
}

/**
 * Remove a porção de horário apenas de carimbos ISO-8601 estritos (YYYY-MM-DDT...),
 * preservando categorias textuais que contenham a letra "T" (ex.: "Tijuca", "Transporte").
 */
export function sanitizarDataIsoCategoria(valor: unknown): string | number {
  if (typeof valor === 'number' && Number.isFinite(valor)) {
    return valor;
  }
  if (valor === null || valor === undefined) {
    return '';
  }
  const texto = String(valor);
  const correspondenciaIso = texto.match(REGEX_DATA_ISO_COM_HORA);
  if (correspondenciaIso) {
    return correspondenciaIso[1];
  }
  return texto;
}

function ehObjetoRegistro(valor: unknown): valor is Record<string, unknown> {
  return typeof valor === 'object' && valor !== null && !Array.isArray(valor);
}

function lerProp(obj: Record<string, unknown>, camel: string, pascal: string): unknown {
  if (camel in obj && obj[camel] !== undefined) {
    return obj[camel];
  }
  if (pascal in obj && obj[pascal] !== undefined) {
    return obj[pascal];
  }
  return undefined;
}

function lerNumero(obj: Record<string, unknown>, camel: string, pascal: string, padrao = 0): number {
  const bruto = lerProp(obj, camel, pascal);
  const num = Number(bruto);
  return Number.isFinite(num) ? num : padrao;
}

function lerTexto(obj: Record<string, unknown>, camel: string, pascal: string, padrao = ''): string {
  const bruto = lerProp(obj, camel, pascal);
  if (bruto === null || bruto === undefined) return padrao;
  return String(bruto);
}

function lerBooleano(obj: Record<string, unknown>, camel: string, pascal: string, padrao = false): boolean {
  const bruto = lerProp(obj, camel, pascal);
  if (typeof bruto === 'boolean') return bruto;
  return padrao;
}

function lerListaNumerica(obj: Record<string, unknown>, camel: string, pascal: string): number[] {
  const bruto = lerProp(obj, camel, pascal);
  if (!Array.isArray(bruto)) return [];
  return bruto
    .map((item) => Number(item))
    .filter((num) => Number.isFinite(num));
}

function normalizarItemSimples(bruto: unknown): ItemDadoGrafico {
  if (!ehObjetoRegistro(bruto)) {
    return { categoria: '', valor: 0 };
  }
  return {
    categoria: sanitizarDataIsoCategoria(lerProp(bruto, 'categoria', 'Categoria')),
    valor: lerNumero(bruto, 'valor', 'Valor', 0)
  };
}

function normalizarItemBoxPlot(bruto: unknown): ItemBoxPlot | null {
  if (!ehObjetoRegistro(bruto)) return null;
  return {
    categoria: String(sanitizarDataIsoCategoria(lerProp(bruto, 'categoria', 'Categoria'))),
    n: lerNumero(bruto, 'n', 'N', 0),
    bigodeInferior: lerNumero(bruto, 'bigodeInferior', 'BigodeInferior', 0),
    q1: lerNumero(bruto, 'q1', 'Q1', 0),
    mediana: lerNumero(bruto, 'mediana', 'Mediana', 0),
    q3: lerNumero(bruto, 'q3', 'Q3', 0),
    bigodeSuperior: lerNumero(bruto, 'bigodeSuperior', 'BigodeSuperior', 0),
    media: lerNumero(bruto, 'media', 'Media', 0),
    desvioPadrao: lerNumero(bruto, 'desvioPadrao', 'DesvioPadrao', 0),
    iqr: lerNumero(bruto, 'iqr', 'Iqr', 0),
    minimoAbsoluto: lerNumero(bruto, 'minimoAbsoluto', 'MinimoAbsoluto', 0),
    maximoAbsoluto: lerNumero(bruto, 'maximoAbsoluto', 'MaximoAbsoluto', 0),
    outliersModerados: lerListaNumerica(bruto, 'outliersModerados', 'OutliersModerados'),
    outliersExtremos: lerListaNumerica(bruto, 'outliersExtremos', 'OutliersExtremos')
  };
}

function normalizarMetadadosBoxPlot(bruto: unknown): MetadadosBoxPlot | null {
  if (!ehObjetoRegistro(bruto)) return null;
  return {
    totalObservacoes: lerNumero(bruto, 'totalObservacoes', 'TotalObservacoes', 0),
    totalGrupos: lerNumero(bruto, 'totalGrupos', 'TotalGrupos', 0),
    totalOutliersModerados: lerNumero(bruto, 'totalOutliersModerados', 'TotalOutliersModerados', 0),
    totalOutliersExtremos: lerNumero(bruto, 'totalOutliersExtremos', 'TotalOutliersExtremos', 0),
    metodoQuantil: lerTexto(bruto, 'metodoQuantil', 'MetodoQuantil', 'Tipo 7'),
    metodoBigodes: lerTexto(bruto, 'metodoBigodes', 'MetodoBigodes', 'Adjacentes (1,5·IQR / 3,0·IQR)')
  };
}

function normalizarBinHistograma(bruto: unknown): BinHistograma | null {
  if (!ehObjetoRegistro(bruto)) return null;
  return {
    limiteInferior: lerNumero(bruto, 'limiteInferior', 'LimiteInferior', 0),
    limiteSuperior: lerNumero(bruto, 'limiteSuperior', 'LimiteSuperior', 0),
    rotulo: lerTexto(bruto, 'rotulo', 'Rotulo', ''),
    frequencia: lerNumero(bruto, 'frequencia', 'Frequencia', 0),
    percentual: lerNumero(bruto, 'percentual', 'Percentual', 0)
  };
}

function normalizarMetadadosHistograma(bruto: unknown): MetadadosHistograma | null {
  if (!ehObjetoRegistro(bruto)) return null;
  return {
    n: lerNumero(bruto, 'n', 'N', 0),
    media: lerNumero(bruto, 'media', 'Media', 0),
    mediana: lerNumero(bruto, 'mediana', 'Mediana', 0),
    desvioPadrao: lerNumero(bruto, 'desvioPadrao', 'DesvioPadrao', 0),
    iqr: lerNumero(bruto, 'iqr', 'Iqr', 0),
    minimo: lerNumero(bruto, 'minimo', 'Minimo', 0),
    maximo: lerNumero(bruto, 'maximo', 'Maximo', 0),
    quantidadeBins: lerNumero(bruto, 'quantidadeBins', 'QuantidadeBins', 0),
    larguraBin: lerNumero(bruto, 'larguraBin', 'LarguraBin', 0),
    regraUtilizada: lerTexto(bruto, 'regraUtilizada', 'RegraUtilizada', 'Freedman-Diaconis')
  };
}

function normalizarItemPareto(bruto: unknown): ItemPareto | null {
  if (!ehObjetoRegistro(bruto)) return null;
  return {
    categoria: String(sanitizarDataIsoCategoria(lerProp(bruto, 'categoria', 'Categoria'))),
    valor: lerNumero(bruto, 'valor', 'Valor', 0),
    percentualIndividual: lerNumero(bruto, 'percentualIndividual', 'PercentualIndividual', 0),
    percentualAcumulado: lerNumero(bruto, 'percentualAcumulado', 'PercentualAcumulado', 0),
    ehVital80: lerBooleano(bruto, 'ehVital80', 'EhVital80', false)
  };
}

function normalizarMetadadosPareto(bruto: unknown): MetadadosPareto | null {
  if (!ehObjetoRegistro(bruto)) return null;
  return {
    totalGeral: lerNumero(bruto, 'totalGeral', 'TotalGeral', 0),
    totalCategorias: lerNumero(bruto, 'totalCategorias', 'TotalCategorias', 0),
    quantidadeVitais80: lerNumero(bruto, 'quantidadeVitais80', 'QuantidadeVitais80', 0),
    percentualCategoriasVitais: lerNumero(bruto, 'percentualCategoriasVitais', 'PercentualCategoriasVitais', 0),
    valorVitais80: lerNumero(bruto, 'valorVitais80', 'ValorVitais80', 0),
    percentualValorVitais80: lerNumero(bruto, 'percentualValorVitais80', 'PercentualValorVitais80', 0),
    quantidadeRestantes: lerNumero(bruto, 'quantidadeRestantes', 'QuantidadeRestantes', 0),
    valorRestantes: lerNumero(bruto, 'valorRestantes', 'ValorRestantes', 0),
    percentualValorRestantes: lerNumero(bruto, 'percentualValorRestantes', 'PercentualValorRestantes', 0),
    indiceCorte80: lerNumero(bruto, 'indiceCorte80', 'IndiceCorte80', 0)
  };
}

/**
 * Normaliza um objeto de gráfico vindo em camelCase (resposta da API) ou PascalCase (JSON salvo no histórico),
 * preservando retrocompatibilidade integral com análises legadas.
 */
export function normalizarResultadoGrafico(bruto: unknown): ResultadoGrafico {
  if (!ehObjetoRegistro(bruto)) {
    return {
      titulo: 'Gráfico de Análise',
      tipoGrafico: 'barras',
      dados: [],
      metadados: null
    };
  }

  const titulo = lerTexto(bruto, 'titulo', 'Titulo', 'Gráfico de Análise');
  const tipoGrafico = lerTexto(bruto, 'tipoGrafico', 'TipoGrafico', 'barras');
  const tipoECharts = mapChartType(tipoGrafico);
  const dadosBrutos = lerProp(bruto, 'dados', 'Dados');
  const listaBruta = Array.isArray(dadosBrutos) ? dadosBrutos : [];
  const metadadosBrutos = lerProp(bruto, 'metadados', 'Metadados');

  if (tipoECharts === 'boxplot') {
    const itens = listaBruta
      .map(normalizarItemBoxPlot)
      .filter((item): item is ItemBoxPlot => item !== null);
    return {
      titulo,
      tipoGrafico,
      dados: itens,
      metadados: normalizarMetadadosBoxPlot(metadadosBrutos)
    };
  }

  if (tipoECharts === 'histograma') {
    const bins = listaBruta
      .map(normalizarBinHistograma)
      .filter((bin): bin is BinHistograma => bin !== null);
    return {
      titulo,
      tipoGrafico,
      dados: bins,
      metadados: normalizarMetadadosHistograma(metadadosBrutos)
    };
  }

  if (tipoECharts === 'pareto') {
    const itens = listaBruta
      .map(normalizarItemPareto)
      .filter((item): item is ItemPareto => item !== null);
    return {
      titulo,
      tipoGrafico,
      dados: itens,
      metadados: normalizarMetadadosPareto(metadadosBrutos)
    };
  }

  return {
    titulo,
    tipoGrafico,
    dados: listaBruta.map(normalizarItemSimples),
    metadados: null
  };
}

export function normalizarListaResultados(bruto: unknown): ResultadoGrafico[] {
  if (!Array.isArray(bruto)) {
    return [];
  }
  return bruto.map(normalizarResultadoGrafico);
}
