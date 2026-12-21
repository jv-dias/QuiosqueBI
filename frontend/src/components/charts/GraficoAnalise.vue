<script setup lang="ts">
import { ref, computed, watch, onMounted, onUnmounted } from 'vue';
import type { EChartsOption, SeriesOption } from 'echarts';
import type { CallbackDataParams } from 'echarts/types/dist/shared';
import type {
  BinHistograma,
  DadoGraficoQualquer,
  ItemBoxPlot,
  ItemDadoGrafico,
  ItemPareto,
  MetadadosBoxPlot,
  MetadadosGrafico,
  MetadadosHistograma,
  MetadadosPareto,
  TipoGraficoECharts
} from '@/utils/chartUtils';

export type { ItemDadoGrafico };

interface EventoCliqueGrafico {
  seriesIndex?: number;
  seriesName?: string;
  dataIndex?: number;
  name?: string;
}

const props = defineProps<{
  tipo: TipoGraficoECharts;
  titulo?: string;
  dados: DadoGraficoQualquer[];
  metadados?: MetadadosGrafico | null;
}>();

const tituloExibicao = computed(() => props.titulo ?? 'Gráfico de Análise');
const nivelPareto = ref<1 | 2>(1);

watch(
  () => [props.tipo, props.dados],
  () => {
    nivelPareto.value = 1;
  }
);

const isMobile = ref(false);
const updateScreenSize = () => {
  if (typeof window !== 'undefined') {
    isMobile.value = window.innerWidth < 640;
  }
};

onMounted(() => {
  updateScreenSize();
  window.addEventListener('resize', updateScreenSize);
});

onUnmounted(() => {
  window.removeEventListener('resize', updateScreenSize);
});

function ehItemBoxPlot(item: DadoGraficoQualquer): item is ItemBoxPlot {
  return 'mediana' in item && 'q1' in item && 'q3' in item;
}

function ehBinHistograma(item: DadoGraficoQualquer): item is BinHistograma {
  return 'frequencia' in item && 'limiteInferior' in item && 'limiteSuperior' in item;
}

function ehItemPareto(item: DadoGraficoQualquer): item is ItemPareto {
  return 'ehVital80' in item && 'percentualAcumulado' in item;
}

function ehItemSimples(item: DadoGraficoQualquer): item is ItemDadoGrafico {
  return 'categoria' in item && 'valor' in item && !('ehVital80' in item);
}

function ehMetadadosBoxPlot(meta: MetadadosGrafico | null | undefined): meta is MetadadosBoxPlot {
  return Boolean(meta && 'totalGrupos' in meta && 'metodoQuantil' in meta);
}

function ehMetadadosHistograma(meta: MetadadosGrafico | null | undefined): meta is MetadadosHistograma {
  return Boolean(meta && 'regraUtilizada' in meta && 'quantidadeBins' in meta);
}

function ehMetadadosPareto(meta: MetadadosGrafico | null | undefined): meta is MetadadosPareto {
  return Boolean(meta && 'quantidadeVitais80' in meta && 'totalGeral' in meta);
}

function escaparHtml(texto: string): string {
  return texto
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function formatarCategoria(val: string | number | null | undefined, truncar = true): string {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();

  const isoDateMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoDateMatch) {
    const [, ano, mes, dia] = isoDateMatch;
    return `${dia}/${mes}/${ano}`;
  }

  if (truncar && str.length > 16) {
    return str.slice(0, 14) + '…';
  }

  return str;
}

function formatarNumeroPtBr(valor: number, compacto = false): string {
  if (!Number.isFinite(valor)) return '0';
  if (compacto) {
    const abs = Math.abs(valor);
    if (abs >= 1_000_000) {
      return (valor / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'M';
    }
    if (abs >= 1_000) {
      return (valor / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k';
    }
  }
  return valor.toLocaleString('pt-BR', { maximumFractionDigits: 2 });
}

function formatarPercentualPtBr(valor: number): string {
  return `${valor.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 2 })}%`;
}

function corSegura(color: CallbackDataParams['color']): string {
  return typeof color === 'string' && /^[#a-zA-Z0-9(),.\s%-]+$/.test(color)
    ? color
    : '#2563eb';
}

function encontrarIndiceBin(bins: BinHistograma[], valor: number): number {
  if (bins.length === 0) return 0;
  for (let i = 0; i < bins.length; i++) {
    const bin = bins[i];
    const ehUltimo = i === bins.length - 1;
    if (valor >= bin.limiteInferior && (ehUltimo ? valor <= bin.limiteSuperior : valor < bin.limiteSuperior)) {
      return i;
    }
  }
  return valor < bins[0].limiteInferior ? 0 : bins.length - 1;
}

const dadosBoxPlot = computed<ItemBoxPlot[]>(() =>
  props.tipo === 'boxplot' ? props.dados.filter(ehItemBoxPlot) : []
);

const dadosHistograma = computed<BinHistograma[]>(() =>
  props.tipo === 'histograma' ? props.dados.filter(ehBinHistograma) : []
);

const dadosPareto = computed<ItemPareto[]>(() =>
  props.tipo === 'pareto' ? props.dados.filter(ehItemPareto) : []
);

const dadosSimples = computed<ItemDadoGrafico[]>(() =>
  props.tipo === 'bar' || props.tipo === 'line' || props.tipo === 'pie'
    ? props.dados.filter(ehItemSimples)
    : []
);

const metadadosBoxPlot = computed<MetadadosBoxPlot | null>(() =>
  ehMetadadosBoxPlot(props.metadados) ? props.metadados : null
);

const metadadosHistograma = computed<MetadadosHistograma | null>(() =>
  ehMetadadosHistograma(props.metadados) ? props.metadados : null
);

const metadadosPareto = computed<MetadadosPareto | null>(() =>
  ehMetadadosPareto(props.metadados) ? props.metadados : null
);

const paretoVitais = computed<ItemPareto[]>(() =>
  dadosPareto.value.filter((item) => item.ehVital80)
);

const paretoRestantes = computed<ItemPareto[]>(() =>
  dadosPareto.value.filter((item) => !item.ehVital80)
);

const paretoTotalGeral = computed<number>(() => {
  if (metadadosPareto.value && metadadosPareto.value.totalGeral > 0) {
    return metadadosPareto.value.totalGeral;
  }
  return dadosPareto.value.reduce((acc, item) => acc + item.valor, 0);
});

const paretoValorRestantes = computed<number>(() => {
  if (metadadosPareto.value) {
    return metadadosPareto.value.valorRestantes;
  }
  return paretoRestantes.value.reduce((acc, item) => acc + item.valor, 0);
});

const paretoPctRestantes = computed<number>(() => {
  if (metadadosPareto.value) {
    return metadadosPareto.value.percentualValorRestantes;
  }
  if (paretoTotalGeral.value <= 0) return 0;
  return Math.round((paretoValorRestantes.value / paretoTotalGeral.value) * 10000) / 100;
});

const paretoPctVitais = computed<number>(() => {
  if (metadadosPareto.value) {
    return metadadosPareto.value.percentualValorVitais80;
  }
  return Math.max(0, Math.round((100 - paretoPctRestantes.value) * 100) / 100);
});

const rotuloDemaisPareto = computed<string>(
  () => `Demais (~${Math.round(paretoPctRestantes.value)}%)`
);

function aoClicarGrafico(params: EventoCliqueGrafico) {
  if (
    props.tipo === 'pareto' &&
    nivelPareto.value === 1 &&
    paretoRestantes.value.length > 0 &&
    params.dataIndex === paretoVitais.value.length
  ) {
    nivelPareto.value = 2;
  }
}

const possuiDadosValidos = computed<boolean>(() => {
  switch (props.tipo) {
    case 'boxplot':
      return dadosBoxPlot.value.length > 0;
    case 'histograma':
      return dadosHistograma.value.length > 0;
    case 'pareto':
      return dadosPareto.value.length > 0;
    default:
      return dadosSimples.value.length > 0;
  }
});

const alturaGrafico = computed<string>(() => {
  if (isMobile.value) return '340px';
  if (props.tipo === 'boxplot' || props.tipo === 'pareto') return '410px';
  return '380px';
});

const option = computed<EChartsOption>(() => {
  // === 1. BOXPLOT ===
  if (props.tipo === 'boxplot') {
    const grupos = dadosBoxPlot.value;
    const totalGrupos = grupos.length;
    const precisaSlider = isMobile.value ? totalGrupos > 5 : totalGrupos > 8;
    const zoomEndBoxPlot = isMobile.value && totalGrupos > 5
      ? Math.max(20, Math.round((5 / totalGrupos) * 100))
      : 100;
    const mapaNPorCategoria = new Map<string, number>();
    grupos.forEach((g) => mapaNPorCategoria.set(g.categoria, g.n));

    const pontosOutliersModerados: [number, number][] = [];
    const pontosOutliersExtremos: [number, number][] = [];

    grupos.forEach((grupo, idx) => {
      grupo.outliersModerados.forEach((val) => pontosOutliersModerados.push([idx, val]));
      grupo.outliersExtremos.forEach((val) => pontosOutliersExtremos.push([idx, val]));
    });

    const series: SeriesOption[] = [
      {
        name: 'Distribuição (Q1–Q3)',
        type: 'boxplot',
        data: grupos.map((g) => [g.bigodeInferior, g.q1, g.mediana, g.q3, g.bigodeSuperior]),
        itemStyle: {
          color: '#dbeafe',
          borderColor: '#1d4ed8',
          borderWidth: 1.5
        }
      },
      {
        name: 'Média',
        type: 'scatter',
        data: grupos.map((g, idx) => [idx, g.media]),
        symbol: 'diamond',
        symbolSize: isMobile.value ? 8 : 10,
        itemStyle: {
          color: '#0f172a',
          borderColor: '#ffffff',
          borderWidth: 1.5
        },
        z: 6
      }
    ];

    if (pontosOutliersModerados.length > 0) {
      series.push({
        name: 'Outliers moderados (1,5–3·IQR)',
        type: 'scatter',
        data: pontosOutliersModerados,
        symbol: 'circle',
        symbolSize: 6,
        itemStyle: {
          color: 'rgba(245, 158, 11, 0.55)',
          borderColor: 'rgba(180, 83, 9, 0.85)',
          borderWidth: 1
        },
        z: 4
      });
    }

    if (pontosOutliersExtremos.length > 0) {
      series.push({
        name: 'Outliers extremos (> 3·IQR)',
        type: 'scatter',
        data: pontosOutliersExtremos,
        symbol: 'triangle',
        symbolSize: 7,
        itemStyle: {
          color: 'rgba(220, 38, 38, 0.60)',
          borderColor: 'rgba(153, 27, 27, 0.90)',
          borderWidth: 1
        },
        z: 5
      });
    }

    return {
      title: {
        text: tituloExibicao.value,
        left: 'center',
        top: 4,
        textStyle: {
          fontSize: isMobile.value ? 13 : 15,
          fontWeight: 'bold',
          color: '#1f2937',
          width: isMobile.value ? 310 : undefined,
          overflow: isMobile.value ? 'truncate' : 'none'
        }
      },
      legend: {
        top: 32,
        left: 'center',
        type: 'scroll',
        textStyle: { fontSize: isMobile.value ? 10 : 11, color: '#374151' }
      },
      tooltip: {
        trigger: 'item',
        confine: true,
        extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 10px 12px;',
        formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
          const item = Array.isArray(params) ? params[0] : params;
          if (!item) return '';

          if (
            item.seriesName === 'Outliers moderados (1,5–3·IQR)' ||
            item.seriesName === 'Outliers extremos (> 3·IQR)'
          ) {
            const par = Array.isArray(item.value) ? item.value : [];
            const idxGrupo = Number(par[0]);
            const valorOutlier = Number(par[1]);
            const grupo = grupos[idxGrupo];
            const nomeGrupo = escaparHtml(grupo ? formatarCategoria(grupo.categoria, false) : '');
            const tipoOutlier = escaparHtml(item.seriesName ?? 'Outlier');
            return `
              <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">${nomeGrupo}</div>
              <div style="font-size: 12px; color: #4b5563;">${tipoOutlier}</div>
              <div style="font-size: 12px; margin-top: 2px;">Valor: <strong style="color: #111827;">${escaparHtml(formatarNumeroPtBr(valorOutlier))}</strong></div>
            `;
          }

          const grupo = grupos[item.dataIndex];
          if (!grupo) return '';
          const nomeSeguro = escaparHtml(formatarCategoria(grupo.categoria, false));
          return `
            <div style="font-weight: 700; margin-bottom: 6px; color: #111827;">${nomeSeguro} <span style="font-weight: 500; color: #4b5563;">(n = ${grupo.n})</span></div>
            <div style="display: grid; grid-template-columns: auto auto; gap: 2px 14px; font-size: 12px;">
              <span style="color: #4b5563;">Bigode superior:</span><strong style="text-align: right; color: #111827;">${escaparHtml(formatarNumeroPtBr(grupo.bigodeSuperior))}</strong>
              <span style="color: #4b5563;">Q3 (75%):</span><strong style="text-align: right; color: #111827;">${escaparHtml(formatarNumeroPtBr(grupo.q3))}</strong>
              <span style="color: #1d4ed8;">Mediana (Q2):</span><strong style="text-align: right; color: #1d4ed8;">${escaparHtml(formatarNumeroPtBr(grupo.mediana))}</strong>
              <span style="color: #4b5563;">Q1 (25%):</span><strong style="text-align: right; color: #111827;">${escaparHtml(formatarNumeroPtBr(grupo.q1))}</strong>
              <span style="color: #4b5563;">Bigode inferior:</span><strong style="text-align: right; color: #111827;">${escaparHtml(formatarNumeroPtBr(grupo.bigodeInferior))}</strong>
              <span style="color: #0f172a; margin-top: 4px;">◆ Média:</span><strong style="text-align: right; color: #0f172a; margin-top: 4px;">${escaparHtml(formatarNumeroPtBr(grupo.media))}</strong>
              <span style="color: #4b5563;">Desvio padrão:</span><strong style="text-align: right; color: #111827;">${escaparHtml(formatarNumeroPtBr(grupo.desvioPadrao))}</strong>
              <span style="color: #4b5563;">IQR:</span><strong style="text-align: right; color: #111827;">${escaparHtml(formatarNumeroPtBr(grupo.iqr))}</strong>
              <span style="color: #b45309;">Outliers moderados:</span><strong style="text-align: right; color: #b45309;">${grupo.outliersModerados.length}</strong>
              <span style="color: #b91c1c;">Outliers extremos:</span><strong style="text-align: right; color: #b91c1c;">${grupo.outliersExtremos.length}</strong>
            </div>
          `;
        }
      },
      grid: {
        left: isMobile.value ? '6%' : '8%',
        right: precisaSlider ? '6%' : '4%',
        top: 68,
        bottom: precisaSlider ? 86 : 62,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: grupos.map((g) => g.categoria),
        axisLabel: {
          interval: 0,
          margin: 10,
          rotate: isMobile.value ? 30 : totalGrupos > 6 ? 18 : 0,
          fontSize: isMobile.value ? 10 : 11,
          lineHeight: 15,
          formatter: (val: string) => {
            const nGrupo = mapaNPorCategoria.get(val) ?? 0;
            return `${formatarCategoria(val, true)}\n(n=${nGrupo})`;
          }
        }
      },
      yAxis: {
        type: 'value',
        scale: true,
        axisLabel: {
          fontSize: isMobile.value ? 11 : 12,
          formatter: (val: number) => formatarNumeroPtBr(val, true)
        }
      },
      dataZoom: precisaSlider
        ? [
            { type: 'inside', start: 0, end: zoomEndBoxPlot },
            { type: 'slider', start: 0, end: zoomEndBoxPlot, bottom: 4, height: 20, showDetail: false }
          ]
        : [],
      series
    };
  }

  // === 2. HISTOGRAMA ===
  if (props.tipo === 'histograma') {
    const bins = dadosHistograma.value;
    const meta = metadadosHistograma.value;
    const totalBins = bins.length;

    const linhasMarcacao: Array<{
      xAxis: number;
      name: string;
      lineStyle: { color: string; type: 'solid' | 'dashed'; width: number };
      label: {
        show: boolean;
        position: 'insideEndTop' | 'insideMiddleTop';
        formatter: string;
        color: string;
        fontSize: number;
        fontWeight: 'bold';
        backgroundColor: string;
        borderColor: string;
        borderWidth: number;
        borderRadius: number;
        padding: [number, number];
        rotate: number;
      };
    }> = [];

    if (meta) {
      const idxMedia = encontrarIndiceBin(bins, meta.media);
      const idxMediana = encontrarIndiceBin(bins, meta.mediana);
      const colidem = Math.abs(idxMedia - idxMediana) <= 1;

      // Mediana (sólida) desenhada primeiro para que a Média (tracejada) permaneça visível quando coincidirem no mesmo bin
      linhasMarcacao.push({
        xAxis: idxMediana,
        name: 'Mediana',
        lineStyle: { color: '#059669', type: 'solid', width: 2 },
        label: {
          show: true,
          position: colidem ? 'insideMiddleTop' : 'insideEndTop',
          formatter: `Mediana: ${formatarNumeroPtBr(meta.mediana)}`,
          color: '#047857',
          fontSize: 11,
          fontWeight: 'bold',
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: '#059669',
          borderWidth: 1,
          borderRadius: 4,
          padding: [3, 6],
          rotate: 0
        }
      });

      linhasMarcacao.push({
        xAxis: idxMedia,
        name: 'Média',
        lineStyle: { color: '#dc2626', type: 'dashed', width: 2 },
        label: {
          show: true,
          position: 'insideEndTop',
          formatter: `Média: ${formatarNumeroPtBr(meta.media)}`,
          color: '#b91c1c',
          fontSize: 11,
          fontWeight: 'bold',
          backgroundColor: 'rgba(255, 255, 255, 0.94)',
          borderColor: '#dc2626',
          borderWidth: 1,
          borderRadius: 4,
          padding: [3, 6],
          rotate: 0
        }
      });
    }

    return {
      title: {
        text: tituloExibicao.value,
        left: 'center',
        top: 6,
        textStyle: {
          fontSize: isMobile.value ? 13 : 15,
          fontWeight: 'bold',
          color: '#1f2937',
          width: isMobile.value ? 310 : undefined,
          overflow: isMobile.value ? 'truncate' : 'none'
        }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
        formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
          const lista = Array.isArray(params) ? params : [params];
          const primeiro = lista[0];
          if (!primeiro) return '';
          const bin = bins[primeiro.dataIndex];
          if (!bin) return '';
          const fechamento = primeiro.dataIndex === bins.length - 1 ? ']' : ')';
          const faixa = `[${formatarNumeroPtBr(bin.limiteInferior)} ; ${formatarNumeroPtBr(bin.limiteSuperior)}${fechamento}`;
          return `
            <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">Faixa ${escaparHtml(faixa)}</div>
            <div style="font-size: 12px; color: #374151;">Frequência: <strong>${bin.frequencia}</strong> registros (${escaparHtml(formatarPercentualPtBr(bin.percentual))})</div>
          `;
        }
      },
      grid: {
        left: isMobile.value ? '5%' : '8%',
        right: '4%',
        top: 68,
        bottom: isMobile.value ? 56 : 48,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: bins.map((b) => b.rotulo),
        axisLabel: {
          rotate: isMobile.value ? 40 : totalBins > 7 ? 28 : 0,
          interval: totalBins > 14 ? 'auto' : 0,
          fontSize: isMobile.value ? 10 : 11
        }
      },
      yAxis: {
        type: 'value',
        name: 'Frequência',
        nameGap: 18,
        nameTextStyle: { fontSize: 11, color: '#4b5563' },
        axisLabel: {
          fontSize: isMobile.value ? 11 : 12,
          formatter: (val: number) => formatarNumeroPtBr(val, true)
        }
      },
      series: [
        {
          name: 'Frequência',
          type: 'bar',
          barCategoryGap: '0%',
          barGap: '0%',
          data: bins.map((b) => b.frequencia),
          itemStyle: {
            color: 'rgba(37, 99, 235, 0.80)',
            borderColor: '#1d4ed8',
            borderWidth: 1,
            borderRadius: 0
          },
          markLine:
            linhasMarcacao.length > 0
              ? {
                  symbol: ['none', 'none'],
                  silent: true,
                  animation: false,
                  data: linhasMarcacao
                }
              : undefined
        }
      ]
    };
  }

  // === 3. PARETO INTERATIVO EM 2 NÍVEIS ===
  if (props.tipo === 'pareto') {
    const ehNivelUm = nivelPareto.value === 1;
    const vitais = paretoVitais.value;
    const restantes = paretoRestantes.value;
    const temRestantes = restantes.length > 0;

    if (ehNivelUm) {
      const rotulos = vitais.map((v) => v.categoria);
      const dadosBarras: Array<{
        value: number;
        itemStyle: {
          color: string;
          borderColor?: string;
          borderWidth?: number;
          borderType?: 'solid' | 'dashed';
          borderRadius: [number, number, number, number];
        };
        cursor?: string;
      }> = vitais.map((v) => ({
        value: v.valor,
        itemStyle: {
          color: '#2563eb',
          borderRadius: [4, 4, 0, 0]
        }
      }));

      const curvaAcumulada = vitais.map((v) => v.percentualAcumulado);

      if (temRestantes) {
        rotulos.push(rotuloDemaisPareto.value);
        dadosBarras.push({
          value: paretoValorRestantes.value,
          itemStyle: {
            color: '#cbd5e1',
            borderColor: '#475569',
            borderWidth: 1.5,
            borderType: 'dashed',
            borderRadius: [4, 4, 0, 0]
          },
          cursor: 'pointer'
        });
        curvaAcumulada.push(100);
      }

      const totalBarras = rotulos.length;
      const precisaSlider = totalBarras > 12;

      return {
        title: {
          text: tituloExibicao.value,
          left: 'center',
          top: 4,
          textStyle: {
            fontSize: isMobile.value ? 14 : 15,
            fontWeight: 'bold',
            color: '#1f2937'
          }
        },
        legend: {
          top: 30,
          left: 'center',
          textStyle: { fontSize: isMobile.value ? 10 : 11, color: '#374151' }
        },
        tooltip: {
          trigger: 'axis',
          confine: true,
          axisPointer: { type: 'shadow' },
          extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
          formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
            const lista = Array.isArray(params) ? params : [params];
            const primeiro = lista[0];
            if (!primeiro) return '';
            const idx = primeiro.dataIndex;

            if (temRestantes && idx === vitais.length) {
              return `
                <div style="font-weight: 700; margin-bottom: 4px; color: #111827;">${escaparHtml(rotuloDemaisPareto.value)}</div>
                <div style="font-size: 12px; color: #374151;">Agrupa <strong>${restantes.length}</strong> categorias restantes</div>
                <div style="font-size: 12px; color: #374151;">Valor somado: <strong>${escaparHtml(formatarNumeroPtBr(paretoValorRestantes.value))}</strong> (${escaparHtml(formatarPercentualPtBr(paretoPctRestantes.value))})</div>
                <div style="font-size: 12px; color: #d97706;">Acumulado: <strong>100,0%</strong></div>
                <div style="font-size: 11px; color: #2563eb; margin-top: 4px; font-weight: 600;">Clique na barra para detalhar (Nível 2)</div>
              `;
            }

            const item = vitais[idx];
            if (!item) return '';
            return `
              <div style="font-weight: 700; margin-bottom: 4px; color: #111827;">${escaparHtml(formatarCategoria(item.categoria, false))}</div>
              <div style="font-size: 12px; color: #374151;">Valor: <strong>${escaparHtml(formatarNumeroPtBr(item.valor))}</strong> (${escaparHtml(formatarPercentualPtBr(item.percentualIndividual))})</div>
              <div style="font-size: 12px; color: #d97706;">Acumulado: <strong>${escaparHtml(formatarPercentualPtBr(item.percentualAcumulado))}</strong></div>
              <div style="font-size: 11px; color: #1d4ed8; margin-top: 2px;">Poucos Vitais (≤ 80%)</div>
            `;
          }
        },
        grid: {
          left: isMobile.value ? '5%' : '8%',
          right: isMobile.value ? '8%' : '7%',
          top: 66,
          bottom: precisaSlider ? 78 : 50,
          containLabel: true
        },
        xAxis: {
          type: 'category',
          data: rotulos,
          axisLabel: {
            rotate: isMobile.value ? 35 : totalBarras > 6 ? 24 : 0,
            interval: totalBarras > 15 ? 'auto' : 0,
            fontSize: isMobile.value ? 10 : 11,
            formatter: (val: string) => formatarCategoria(val, true)
          }
        },
        yAxis: [
          {
            type: 'value',
            axisLabel: {
              fontSize: isMobile.value ? 11 : 12,
              formatter: (val: number) => formatarNumeroPtBr(val, true)
            }
          },
          {
            type: 'value',
            min: 0,
            max: 100,
            interval: 20,
            axisLabel: {
              fontSize: isMobile.value ? 10 : 11,
              formatter: '{value}%'
            },
            splitLine: { show: false }
          }
        ],
        dataZoom: precisaSlider
          ? [
              { type: 'inside', start: 0, end: 100 },
              { type: 'slider', start: 0, end: 100, bottom: 4, height: 20 }
            ]
          : [],
        series: [
          {
            name: 'Valor',
            type: 'bar',
            yAxisIndex: 0,
            data: dadosBarras
          },
          {
            name: '% Acumulado',
            type: 'line',
            yAxisIndex: 1,
            data: curvaAcumulada,
            smooth: false,
            symbol: 'circle',
            symbolSize: 6,
            itemStyle: { color: '#d97706' },
            lineStyle: { color: '#d97706', width: 2 },
            markLine: {
              symbol: ['none', 'none'],
              silent: true,
              animation: false,
              data: [
                {
                  yAxis: 80,
                  lineStyle: { color: '#dc2626', type: 'dashed', width: 1.5 },
                  label: {
                    show: true,
                    position: 'insideEndTop',
                    formatter: 'Corte 80%',
                    color: '#dc2626',
                    fontSize: 11,
                    fontWeight: 'bold'
                  }
                }
              ]
            }
          }
        ]
      };
    }

    // Nível 2: apenas os itens restantes em ordem decrescente
    const totalRestantes = restantes.length;
    const precisaSliderNivel2 = totalRestantes > 10;

    return {
      title: {
        text: `${tituloExibicao.value} — Demais Categorias`,
        left: 'center',
        top: 4,
        textStyle: {
          fontSize: isMobile.value ? 13 : 14,
          fontWeight: 'bold',
          color: '#1f2937'
        }
      },
      legend: {
        top: 30,
        left: 'center',
        textStyle: { fontSize: isMobile.value ? 10 : 11, color: '#374151' }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: { type: 'shadow' },
        extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
        formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
          const lista = Array.isArray(params) ? params : [params];
          const primeiro = lista[0];
          if (!primeiro) return '';
          const item = restantes[primeiro.dataIndex];
          if (!item) return '';
          return `
            <div style="font-weight: 700; margin-bottom: 4px; color: #111827;">${escaparHtml(formatarCategoria(item.categoria, false))}</div>
            <div style="font-size: 12px; color: #374151;">Valor: <strong>${escaparHtml(formatarNumeroPtBr(item.valor))}</strong> (${escaparHtml(formatarPercentualPtBr(item.percentualIndividual))} do total geral)</div>
            <div style="font-size: 12px; color: #d97706;">Acumulado geral: <strong>${escaparHtml(formatarPercentualPtBr(item.percentualAcumulado))}</strong></div>
          `;
        }
      },
      grid: {
        left: isMobile.value ? '5%' : '8%',
        right: isMobile.value ? '8%' : '7%',
        top: 66,
        bottom: precisaSliderNivel2 ? 78 : 50,
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: restantes.map((r) => r.categoria),
        axisLabel: {
          rotate: isMobile.value ? 35 : totalRestantes > 6 ? 24 : 0,
          interval: totalRestantes > 15 ? 'auto' : 0,
          fontSize: isMobile.value ? 10 : 11,
          formatter: (val: string) => formatarCategoria(val, true)
        }
      },
      yAxis: [
        {
          type: 'value',
          axisLabel: {
            fontSize: isMobile.value ? 11 : 12,
            formatter: (val: number) => formatarNumeroPtBr(val, true)
          }
        },
        {
          type: 'value',
          min: 0,
          max: 100,
          interval: 20,
          axisLabel: {
            fontSize: isMobile.value ? 10 : 11,
            formatter: '{value}%'
          },
          splitLine: { show: false }
        }
      ],
      dataZoom: precisaSliderNivel2
        ? [
            { type: 'inside', start: 0, end: 100 },
            { type: 'slider', start: 0, end: 100, bottom: 4, height: 20 }
          ]
        : [],
      series: [
        {
          name: 'Valor (Cauda)',
          type: 'bar',
          yAxisIndex: 0,
          data: restantes.map((r) => r.valor),
          itemStyle: {
            color: '#64748b',
            borderRadius: [4, 4, 0, 0]
          }
        },
        {
          name: '% Acumulado Geral',
          type: 'line',
          yAxisIndex: 1,
          data: restantes.map((r) => r.percentualAcumulado),
          smooth: false,
          symbol: 'circle',
          symbolSize: 6,
          itemStyle: { color: '#d97706' },
          lineStyle: { color: '#d97706', width: 2 },
          markLine: {
            symbol: ['none', 'none'],
            silent: true,
            animation: false,
            data: [
              {
                yAxis: 80,
                lineStyle: { color: '#dc2626', type: 'dashed', width: 1.5 },
                label: {
                  show: true,
                  position: 'insideEndTop',
                  formatter: 'Corte 80%',
                  color: '#dc2626',
                  fontSize: 11,
                  fontWeight: 'bold'
                }
              }
            ]
          }
        }
      ]
    };
  }

  // === 4. BARRAS E LINHA (CLÁSSICOS) ===
  const itens = dadosSimples.value;
  const totalItens = itens.length;
  const zoomEndInicial = totalItens > 12 ? Math.max(3, Math.round((10 / totalItens) * 100)) : 100;
  const precisaSlider = totalItens > 10;

  if (props.tipo === 'bar' || props.tipo === 'line') {
    const series: SeriesOption[] = [
      {
        name: tituloExibicao.value,
        data: itens.map((item) => item.valor),
        type: props.tipo,
        itemStyle: {
          borderRadius: props.tipo === 'bar' ? [4, 4, 0, 0] : 0,
          color: '#2563eb'
        },
        smooth: props.tipo === 'line'
      }
    ];

    return {
      title: {
        text: tituloExibicao.value,
        left: 'center',
        top: 6,
        textStyle: {
          fontSize: isMobile.value ? 13 : 15,
          fontWeight: 'bold',
          color: '#1f2937',
          width: isMobile.value ? 310 : undefined,
          overflow: isMobile.value ? 'truncate' : 'none'
        }
      },
      tooltip: {
        trigger: 'axis',
        confine: true,
        axisPointer: {
          type: 'shadow'
        },
        extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
        formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
          const lista = Array.isArray(params) ? params : [params];
          if (lista.length === 0) return '';
          const item = lista[0];
          const categoriaSegura = escaparHtml(formatarCategoria(item.name, false));
          const valorFormatado = escaparHtml(formatarNumeroPtBr(Number(item.value)));
          const cor = corSegura(item.color);
          return `
            <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">${categoriaSegura}</div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${cor};"></span>
              <span style="color: #4b5563;">Valor:</span>
              <span style="font-weight: 600; color: #1f2937;">${valorFormatado}</span>
            </div>
          `;
        }
      },
      grid: {
        left: isMobile.value ? '5%' : '8%',
        right: '4%',
        top: isMobile.value ? 50 : 58,
        bottom: precisaSlider ? (isMobile.value ? 74 : 70) : (isMobile.value ? 48 : 38),
        containLabel: true
      },
      xAxis: {
        type: 'category',
        data: itens.map((item) => String(item.categoria ?? '')),
        axisLabel: {
          rotate: isMobile.value ? 35 : (totalItens > 6 ? 25 : 0),
          interval: totalItens > 15 ? 'auto' : 0,
          fontSize: isMobile.value ? 11 : 12,
          formatter: (val: string) => formatarCategoria(val, true)
        }
      },
      yAxis: {
        type: 'value',
        axisLabel: {
          fontSize: isMobile.value ? 11 : 12,
          formatter: (val: number) => formatarNumeroPtBr(val, true)
        }
      },
      dataZoom: precisaSlider
        ? [
            {
              type: 'inside',
              start: 0,
              end: zoomEndInicial
            },
            {
              type: 'slider',
              start: 0,
              end: zoomEndInicial,
              bottom: 4,
              height: isMobile.value ? 18 : 22,
              handleSize: '100%',
              handleStyle: {
                color: '#2563eb',
                shadowBlur: 3
              }
            }
          ]
        : [],
      series
    };
  }

  // === 5. PIZZA (CLÁSSICO) ===
  return {
    title: {
      text: tituloExibicao.value,
      left: 'center',
      top: 6,
      textStyle: {
        fontSize: isMobile.value ? 13 : 14,
        fontWeight: 'bold',
        color: '#1f2937',
        width: isMobile.value ? 300 : 350,
        overflow: 'truncate'
      }
    },
    tooltip: {
      trigger: 'item',
      confine: true,
      extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
      formatter: (params: CallbackDataParams | CallbackDataParams[]) => {
        const item = Array.isArray(params) ? params[0] : params;
        if (!item) return '';
        const categoriaSegura = escaparHtml(formatarCategoria(item.name, false));
        const valorFormatado = escaparHtml(formatarNumeroPtBr(Number(item.value)));
        const pct = item.percent !== undefined ? ` (${item.percent}%)` : '';
        const cor = corSegura(item.color);
        return `
          <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">${categoriaSegura}</div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${cor};"></span>
            <span style="font-weight: 600; color: #1f2937;">${valorFormatado}${pct}</span>
          </div>
        `;
      }
    },
    legend: isMobile.value
      ? {
          orient: 'horizontal',
          bottom: 0,
          left: 'center',
          type: 'scroll',
          pageButtonPosition: 'end',
          itemGap: 10,
          itemWidth: 12,
          itemHeight: 12,
          textStyle: { fontSize: 11 },
          formatter: (nome: string) => formatarCategoria(nome, true)
        }
      : {
          orient: 'horizontal',
          bottom: 4,
          left: 'center',
          type: 'scroll',
          itemGap: 12,
          textStyle: { fontSize: 11 },
          formatter: (nome: string) => formatarCategoria(nome, true)
        },
    series: [
      {
        type: 'pie',
        radius: isMobile.value ? ['32%', '58%'] : ['34%', '60%'],
        center: ['50%', '46%'],
        avoidLabelOverlap: true,
        label: {
          show: !isMobile.value,
          fontSize: 11,
          formatter: (params: CallbackDataParams) => `${formatarCategoria(params.name, true)}: ${params.percent}%`
        },
        labelLine: {
          show: !isMobile.value
        },
        data: itens.map((item) => ({
          value: item.valor,
          name: formatarCategoria(item.categoria, false)
        })),
        emphasis: {
          itemStyle: {
            shadowBlur: 10,
            shadowOffsetX: 0,
            shadowColor: 'rgba(0, 0, 0, 0.3)'
          }
        }
      }
    ]
  };
});
</script>

<template>
  <div class="w-full">
    <!-- Controles interativos do Gráfico de Pareto (Nível 1 / Nível 2) -->
    <div
      v-if="tipo === 'pareto' && possuiDadosValidos"
      class="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-700"
    >
      <div class="flex flex-wrap items-center gap-2">
        <span class="inline-flex items-center px-2 py-0.5 rounded-full font-semibold bg-blue-100 text-blue-800">
          {{ nivelPareto === 1 ? 'Nível 1 · Poucos Vitais (80%)' : 'Nível 2 · Demais Categorias' }}
        </span>
        <span v-if="nivelPareto === 1">
          <strong>{{ paretoVitais.length }}</strong> de <strong>{{ dadosPareto.length }}</strong> categorias concentram
          <strong>{{ formatarPercentualPtBr(paretoPctVitais) }}</strong> do total.
        </span>
        <span v-else>
          Detalhando <strong>{{ paretoRestantes.length }}</strong> categorias restantes
          (<strong>{{ formatarPercentualPtBr(paretoPctRestantes) }}</strong> do total geral).
        </span>
      </div>

      <button
        v-if="nivelPareto === 1 && paretoRestantes.length > 0"
        type="button"
        @click="nivelPareto = 2"
        :aria-label="`Detalhar ${paretoRestantes.length} categorias restantes do gráfico de Pareto`"
        class="inline-flex items-center gap-1 rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-700 shadow-sm hover:bg-slate-100 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
      >
        Ver {{ rotuloDemaisPareto }} ({{ paretoRestantes.length }})
      </button>

      <button
        v-else-if="nivelPareto === 2"
        type="button"
        @click="nivelPareto = 1"
        aria-label="Voltar para a visão principal de Poucos Vitais do gráfico de Pareto"
        class="inline-flex items-center gap-1 rounded-md bg-blue-600 px-2.5 py-1 text-xs font-medium text-white shadow-sm hover:bg-blue-700 focus:outline-none focus:ring-2 focus:ring-blue-500 transition-colors"
      >
        ← Voltar
      </button>
    </div>

    <v-chart
      v-if="possuiDadosValidos"
      class="w-full"
      :option="option"
      :update-options="{ notMerge: true }"
      autoresize
      :style="{ height: alturaGrafico }"
      @click="aoClicarGrafico"
    />
    <div v-else class="h-56 sm:h-64 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
      <p class="text-sm text-gray-400">Não há dados para exibir neste gráfico.</p>
    </div>

    <!-- Rodapé estatístico para Histograma -->
    <div
      v-if="tipo === 'histograma' && metadadosHistograma && possuiDadosValidos"
      class="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-600"
    >
      <span><strong class="text-slate-800">n:</strong> {{ formatarNumeroPtBr(metadadosHistograma.n) }}</span>
      <span><strong class="text-red-700">Média:</strong> {{ formatarNumeroPtBr(metadadosHistograma.media) }}</span>
      <span><strong class="text-emerald-700">Mediana:</strong> {{ formatarNumeroPtBr(metadadosHistograma.mediana) }}</span>
      <span><strong class="text-slate-800">DP:</strong> {{ formatarNumeroPtBr(metadadosHistograma.desvioPadrao) }}</span>
      <span><strong class="text-slate-800">Bins:</strong> {{ metadadosHistograma.quantidadeBins }} ({{ metadadosHistograma.regraUtilizada }})</span>
    </div>

    <!-- Rodapé estatístico para BoxPlot -->
    <div
      v-if="tipo === 'boxplot' && metadadosBoxPlot && possuiDadosValidos"
      class="mt-2 flex flex-wrap items-center justify-center gap-x-4 gap-y-1 rounded-lg bg-slate-50 border border-slate-200/80 px-3 py-2 text-xs text-slate-600"
    >
      <span><strong class="text-slate-800">n total:</strong> {{ formatarNumeroPtBr(metadadosBoxPlot.totalObservacoes) }}</span>
      <span><strong class="text-slate-800">Grupos:</strong> {{ metadadosBoxPlot.totalGrupos }}</span>
      <span><strong class="text-amber-700">Outliers moderados:</strong> {{ metadadosBoxPlot.totalOutliersModerados }}</span>
      <span><strong class="text-red-700">Outliers extremos:</strong> {{ metadadosBoxPlot.totalOutliersExtremos }}</span>
      <span><strong class="text-slate-800">Quantis:</strong> {{ metadadosBoxPlot.metodoQuantil }}</span>
    </div>
  </div>
</template>
