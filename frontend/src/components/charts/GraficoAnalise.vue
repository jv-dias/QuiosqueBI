<script setup lang="ts">
import { ref, computed, onMounted, onUnmounted } from 'vue';

const props = defineProps({
  tipo: {
    type: String,
    required: true
  },
  titulo: {
    type: String,
    default: 'Gráfico de Análise'
  },
  dados: {
    type: Array as () => { categoria: any; valor: number }[],
    required: true
  }
});

// Detecção reativa de tela mobile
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

// Utilitário para formatar datas e categorias longas
function formatarCategoria(val: any, truncar = true): string {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();

  // Se for uma data no padrão ISO (ex: 2017-01-06 ou 2017-01-06T00:00:00)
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

// Utilitário para formatar números no padrão pt-BR (compacto nos eixos, completo no tooltip)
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

const option = computed(() => {
  const totalItens = props.dados ? props.dados.length : 0;
  // Foco inicial inteligente no dataZoom: se houver mais de 12 itens, abre mostrando os primeiros ~10 a 12 itens
  const zoomEndInicial = totalItens > 12 ? Math.max(3, Math.round((10 / totalItens) * 100)) : 100;
  const precisaSlider = totalItens > 10;

  const baseOptions = {
    title: {
      text: props.titulo,
      left: 'center',
      top: 6,
      textStyle: {
        fontSize: isMobile.value ? 14 : 15,
        fontWeight: 'bold' as const,
        color: '#1f2937'
      }
    },
    tooltip: {
      trigger: 'axis' as const,
      confine: true,
      axisPointer: {
        type: 'shadow' as const
      },
      extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
      formatter: (params: any) => {
        if (!params || !params.length) return '';
        const item = params[0];
        const categoriaFormatada = formatarCategoria(item.name, false);
        const valorFormatado = formatarNumeroPtBr(Number(item.value));
        return `
          <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">${categoriaFormatada}</div>
          <div style="display: flex; align-items: center; gap: 6px;">
            <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${item.color};"></span>
            <span style="color: #4b5563;">Valor:</span>
            <span style="font-weight: 600; color: #1f2937;">${valorFormatado}</span>
          </div>
        `;
      }
    },
    grid: {
      left: '3%',
      right: '4%',
      top: isMobile.value ? 50 : 58,
      bottom: precisaSlider ? (isMobile.value ? 74 : 70) : (isMobile.value ? 45 : 32),
      containLabel: true
    },
    series: [] as any[]
  };

  if (props.tipo === 'bar' || props.tipo === 'line') {
    return {
      ...baseOptions,
      xAxis: {
        type: 'category' as const,
        data: props.dados.map(item => item.categoria),
        axisLabel: {
          rotate: isMobile.value ? 35 : (totalItens > 6 ? 25 : 0),
          interval: totalItens > 15 ? 'auto' : 0,
          fontSize: isMobile.value ? 11 : 12,
          formatter: (val: string) => formatarCategoria(val, true)
        }
      },
      yAxis: {
        type: 'value' as const,
        axisLabel: {
          fontSize: isMobile.value ? 11 : 12,
          formatter: (val: number) => formatarNumeroPtBr(val, true)
        }
      },
      dataZoom: precisaSlider
        ? [
            {
              type: 'inside' as const,
              start: 0,
              end: zoomEndInicial
            },
            {
              type: 'slider' as const,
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
      series: [
        {
          name: props.titulo,
          data: props.dados.map(item => item.valor),
          type: props.tipo,
          itemStyle: {
            borderRadius: props.tipo === 'bar' ? [4, 4, 0, 0] : 0,
            color: '#2563eb'
          },
          smooth: props.tipo === 'line'
        }
      ]
    };
  }

  if (props.tipo === 'pie') {
    return {
      title: {
        text: props.titulo,
        left: 'center',
        top: 6,
        textStyle: {
          fontSize: isMobile.value ? 14 : 15,
          fontWeight: 'bold' as const,
          color: '#1f2937'
        }
      },
      tooltip: {
        trigger: 'item' as const,
        confine: true,
        extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
        formatter: (params: any) => {
          const categoriaFormatada = formatarCategoria(params.name, false);
          const valorFormatado = formatarNumeroPtBr(Number(params.value));
          const pct = params.percent !== undefined ? ` (${params.percent}%)` : '';
          return `
            <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">${categoriaFormatada}</div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${params.color};"></span>
              <span style="font-weight: 600; color: #1f2937;">${valorFormatado}${pct}</span>
            </div>
          `;
        }
      },
      legend: isMobile.value
        ? {
            orient: 'horizontal' as const,
            bottom: 0,
            left: 'center',
            type: 'scroll' as const,
            pageButtonPosition: 'end' as const,
            itemGap: 10,
            itemWidth: 12,
            itemHeight: 12,
            textStyle: { fontSize: 11 },
            formatter: (nome: string) => formatarCategoria(nome, true)
          }
        : {
            orient: 'vertical' as const,
            left: 'left',
            top: 'center',
            type: 'scroll' as const,
            itemGap: 10,
            padding: [0, 15, 0, 10],
            formatter: (nome: string) => formatarCategoria(nome, true)
          },
      series: [
        {
          type: 'pie' as const,
          radius: isMobile.value ? ['32%', '60%'] : ['38%', '68%'],
          center: isMobile.value ? ['50%', '45%'] : ['62%', '52%'],
          avoidLabelOverlap: true,
          label: {
            show: !isMobile.value,
            formatter: (params: any) => `${formatarCategoria(params.name, true)}: ${params.percent}%`
          },
          labelLine: {
            show: !isMobile.value
          },
          data: props.dados.map(item => ({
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
  }

  if (props.tipo === 'funil') {
    return {
      title: {
        text: props.titulo,
        left: 'center',
        top: 6,
        textStyle: {
          fontSize: isMobile.value ? 14 : 15,
          fontWeight: 'bold' as const,
          color: '#1f2937'
        }
      },
      tooltip: {
        trigger: 'item' as const,
        confine: true,
        extraCssText: 'border-radius: 8px; box-shadow: 0 4px 12px rgba(0,0,0,0.12); padding: 8px 12px;',
        formatter: (params: any) => {
          const categoriaFormatada = formatarCategoria(params.name, false);
          const valorFormatado = formatarNumeroPtBr(Number(params.value));
          const pct = params.percent !== undefined ? ` (${params.percent}%)` : '';
          return `
            <div style="font-weight: 600; margin-bottom: 4px; color: #111827;">${categoriaFormatada}</div>
            <div style="display: flex; align-items: center; gap: 6px;">
              <span style="display: inline-block; width: 8px; height: 8px; border-radius: 50%; background-color: ${params.color};"></span>
              <span style="font-weight: 600; color: #1f2937;">${valorFormatado}${pct}</span>
            </div>
          `;
        }
      },
      legend: isMobile.value
        ? {
            orient: 'horizontal' as const,
            bottom: 0,
            left: 'center',
            type: 'scroll' as const,
            textStyle: { fontSize: 11 },
            formatter: (nome: string) => formatarCategoria(nome, true)
          }
        : {
            orient: 'vertical' as const,
            left: 'left',
            top: 'center',
            type: 'scroll' as const,
            formatter: (nome: string) => formatarCategoria(nome, true)
          },
      series: [
        {
          name: 'Funil',
          type: 'funnel' as const,
          left: isMobile.value ? '8%' : '22%',
          width: isMobile.value ? '84%' : '68%',
          top: isMobile.value ? 50 : 55,
          bottom: isMobile.value ? 40 : 25,
          label: {
            show: true,
            position: 'inside' as const,
            fontSize: isMobile.value ? 11 : 12,
            formatter: (params: any) => `${formatarCategoria(params.name, true)}: ${formatarNumeroPtBr(params.value, true)}`
          },
          data: props.dados
            .slice()
            .sort((a, b) => b.valor - a.valor)
            .map(item => ({
              value: item.valor,
              name: formatarCategoria(item.categoria, false)
            }))
        }
      ]
    };
  }

  return {};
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
