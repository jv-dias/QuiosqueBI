<script setup lang="ts">
import { computed } from 'vue';

interface PontoDado {
  categoria: any;
  valor: number;
}

interface ItemResultado {
  titulo: string;
  tipoGrafico: string;
  dados: PontoDado[];
}

const props = defineProps<{
  resultados: ItemResultado[];
}>();

function formatarNumeroPtBr(valor: number, compacto = true): string {
  if (isNaN(valor)) return '0';
  if (compacto) {
    const abs = Math.abs(valor);
    if (abs >= 1_000_000_000) {
      return (valor / 1_000_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'B';
    }
    if (abs >= 1_000_000) {
      return (valor / 1_000_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'M';
    }
    if (abs >= 1_000) {
      return (valor / 1_000).toLocaleString('pt-BR', { maximumFractionDigits: 1 }) + 'k';
    }
  }
  return valor.toLocaleString('pt-BR');
}

function formatarCategoria(val: any): string {
  if (val === null || val === undefined) return '';
  const str = String(val).trim();
  const isoMatch = str.match(/^(\d{4})-(\d{2})-(\d{2})/);
  if (isoMatch) {
    return `${isoMatch[3]}/${isoMatch[2]}/${isoMatch[1]}`;
  }
  return str.length > 18 ? str.slice(0, 16) + '…' : str;
}

const metricas = computed(() => {
  const lista = props.resultados || [];
  const totalGraficos = lista.length;

  let totalAcumulado = 0;
  let totalPontos = 0;
  let maiorPonto = { categoria: '-', valor: 0, titulo: '' };

  for (const res of lista) {
    if (Array.isArray(res.dados)) {
      for (const ponto of res.dados) {
        const val = Number(ponto.valor) || 0;
        totalAcumulado += val;
        totalPontos++;

        if (val > maiorPonto.valor) {
          maiorPonto = {
            categoria: formatarCategoria(ponto.categoria),
            valor: val,
            titulo: res.titulo
          };
        }
      }
    }
  }

  const media = totalPontos > 0 ? totalAcumulado / totalPontos : 0;

  return {
    totalGraficos,
    totalAcumulado,
    maiorPonto,
    media
  };
});
</script>

<template>
  <div v-if="resultados && resultados.length > 0" class="grid grid-cols-2 lg:grid-cols-4 gap-3 sm:gap-4 mb-6 sm:mb-8">
    <!-- Card 1: Total de Gráficos -->
    <div class="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
      <div class="flex items-center justify-between text-gray-500 mb-2">
        <span class="text-xs sm:text-sm font-medium uppercase tracking-wider text-gray-500">Gráficos</span>
        <div class="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 19v-6a2 2 0 00-2-2H5a2 2 0 00-2 2v6a2 2 0 002 2h2a2 2 0 002-2zm0 0V9a2 2 0 012-2h2a2 2 0 012 2v10m-6 0a2 2 0 002 2h2a2 2 0 002-2m0 0V5a2 2 0 012-2h2a2 2 0 012 2v14a2 2 0 01-2 2h-2a2 2 0 01-2-2z" />
          </svg>
        </div>
      </div>
      <div>
        <p class="text-xl sm:text-2xl font-bold text-gray-900">{{ metricas.totalGraficos }}</p>
        <p class="text-xs text-gray-400 mt-0.5">Visões inteligentes geradas</p>
      </div>
    </div>

    <!-- Card 2: Volume Total -->
    <div class="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
      <div class="flex items-center justify-between text-gray-500 mb-2">
        <span class="text-xs sm:text-sm font-medium uppercase tracking-wider text-gray-500">Volume Total</span>
        <div class="w-8 h-8 rounded-lg bg-emerald-50 text-emerald-600 flex items-center justify-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 8c-1.657 0-3 .895-3 2s1.343 2 3 2 3 .895 3 2-1.343 2-3 2m0-8c1.11 0 2.08.402 2.599 1M12 8V7m0 1v8m0 0v1m0-1c-1.11 0-2.08-.402-2.599-1M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
      </div>
      <div>
        <p class="text-xl sm:text-2xl font-bold text-gray-900" :title="metricas.totalAcumulado.toLocaleString('pt-BR')">
          {{ formatarNumeroPtBr(metricas.totalAcumulado) }}
        </p>
        <p class="text-xs text-gray-400 mt-0.5">Acumulado das séries</p>
      </div>
    </div>

    <!-- Card 3: Maior Destaque / Pico -->
    <div class="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
      <div class="flex items-center justify-between text-gray-500 mb-2">
        <span class="text-xs sm:text-sm font-medium uppercase tracking-wider text-gray-500">Maior Destaque</span>
        <div class="w-8 h-8 rounded-lg bg-amber-50 text-amber-600 flex items-center justify-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M5 3v4M3 5h4M6 17v4m-2-2h4m5-16l2.286 6.857L21 12l-5.714 2.143L13 21l-2.286-6.857L5 12l5.714-2.143L13 3z" />
          </svg>
        </div>
      </div>
      <div>
        <p class="text-xl sm:text-2xl font-bold text-gray-900" :title="metricas.maiorPonto.valor.toLocaleString('pt-BR')">
          {{ formatarNumeroPtBr(metricas.maiorPonto.valor) }}
        </p>
        <p class="text-xs text-gray-500 truncate mt-0.5" :title="metricas.maiorPonto.categoria">
          {{ metricas.maiorPonto.categoria }}
        </p>
      </div>
    </div>

    <!-- Card 4: Média por Ponto -->
    <div class="bg-white p-4 sm:p-5 rounded-xl border border-gray-200/80 shadow-sm flex flex-col justify-between">
      <div class="flex items-center justify-between text-gray-500 mb-2">
        <span class="text-xs sm:text-sm font-medium uppercase tracking-wider text-gray-500">Média Geral</span>
        <div class="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
          <svg class="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M7 12l3-3 3 3 4-4M8 21l4-4 4 4M3 4h18M4 4h16v12a1 1 0 01-1 1H5a1 1 0 01-1-1V4z" />
          </svg>
        </div>
      </div>
      <div>
        <p class="text-xl sm:text-2xl font-bold text-gray-900" :title="Math.round(metricas.media).toLocaleString('pt-BR')">
          {{ formatarNumeroPtBr(metricas.media) }}
        </p>
        <p class="text-xs text-gray-400 mt-0.5">Média por categoria/data</p>
      </div>
    </div>
  </div>
</template>
