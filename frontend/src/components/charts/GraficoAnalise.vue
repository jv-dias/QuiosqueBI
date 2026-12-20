<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';
import type { EChartsOption, SeriesOption } from 'echarts';
import type { CallbackDataParams } from 'echarts/types/dist/shared';
import type { TipoGraficoECharts } from '@/utils/chartUtils';

export interface ItemDadoGrafico {
  categoria: string | number | null | undefined;
  valor: number;
}

const props = defineProps<{
  tipo: TipoGraficoECharts;
  titulo?: string;
  dados: ItemDadoGrafico[];
}>();

const tituloExibicao = computed(() => props.titulo ?? 'Gráfico de Análise');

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
  if (compacto) {
    const abs = Math.abs(valor);
    if (abs >= 1_000_000) {
      return (valor / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'M';
    }
    if (abs >= 1_000) {
      return (valor / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k';
    }
  }
  return valor.toLocaleString('pt-BR');
}

function corSegura(color: CallbackDataParams['color']): string {
  return typeof color === 'string' && /^[#a-zA-Z0-9(),.\s%-]+$/.test(color)
    ? color
    : '#2563eb';
}

const option = computed<EChartsOption>(() => {
  const totalItens = props.dados ? props.dados.length : 0;
  const zoomEndInicial = totalItens > 12 ? Math.max(3, Math.round((10 / totalItens) * 100)) : 100;
  const precisaSlider = totalItens > 10;

  if (props.tipo === 'bar' || props.tipo === 'line') {
    const series: SeriesOption[] = [
      {
        name: tituloExibicao.value,
        data: props.dados.map((item) => item.valor),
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
          fontSize: isMobile.value ? 14 : 15,
          fontWeight: 'bold',
          color: '#1f2937'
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
        data: props.dados.map((item) => String(item.categoria ?? '')),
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

  return {
    title: {
      text: tituloExibicao.value,
      left: 'center',
      top: 6,
      textStyle: {
        fontSize: isMobile.value ? 14 : 15,
        fontWeight: 'bold',
        color: '#1f2937'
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
        data: props.dados.map((item) => ({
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
    <v-chart
      v-if="dados && dados.length > 0"
      class="w-full"
      :option="option"
      autoresize
      :style="{ height: isMobile ? '330px' : '380px' }"
    />
    <div v-else class="h-56 sm:h-64 flex items-center justify-center bg-gray-50 rounded-xl border border-dashed border-gray-200">
      <p class="text-sm text-gray-400">Não há dados para exibir neste gráfico.</p>
    </div>
  </div>
</template>
