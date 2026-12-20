<script setup lang="ts">
import { ref, onMounted, computed } from 'vue';
import { useRoute, RouterLink } from 'vue-router';
import { storeToRefs } from 'pinia';
import GraficoAnalise from '@/components/charts/GraficoAnalise.vue';
import NavBar from '@/components/NavBar.vue';
import Footer from '@/components/Footer.vue';
import { useAnaliseStore, type ResultadoGrafico } from '@/stores/analiseStore';
import { mapChartType } from '@/utils/chartUtils';

interface PontoGraficoApi {
  Categoria?: string | number | null;
  Valor?: number;
}

interface ResultadoGraficoApi {
  Titulo?: string;
  TipoGrafico?: string;
  Dados?: PontoGraficoApi[];
}

const route = useRoute();
const analiseStore = useAnaliseStore();
const { analiseAtual: analise, carregando, erro: erroStore } = storeToRefs(analiseStore);

const erroLocal = ref<string | null>(null);
const modoVisualizacao = ref<'grade' | 'lista'>('grade');

const parseResultado = computed<{ itens: ResultadoGrafico[]; erroParse: string | null }>(() => {
  if (!analise.value?.resultadosJson) {
    return { itens: [], erroParse: null };
  }

  try {
    const lista = JSON.parse(analise.value.resultadosJson) as ResultadoGraficoApi[];
    if (!Array.isArray(lista)) {
      return { itens: [], erroParse: 'Formato inválido dos dados da análise.' };
    }

    const itens: ResultadoGrafico[] = lista.map((resultado) => ({
      titulo: resultado.Titulo ?? 'Gráfico de Análise',
      tipoGrafico: resultado.TipoGrafico ?? 'barras',
      dados: (resultado.Dados ?? []).map((ponto) => {
        let categoria: string | number = ponto.Categoria ?? '';
        if (typeof categoria === 'string' && categoria.includes('T')) {
          categoria = categoria.split('T')[0];
        }
        return {
          categoria,
          valor: Number(ponto.Valor ?? 0)
        };
      })
    }));

    return { itens, erroParse: null };
  } catch (e) {
    console.error('Erro no JSON.parse ou no mapeamento:', e);
    return { itens: [], erroParse: 'Erro ao processar os dados dos resultados.' };
  }
});

const resultadosParseados = computed(() => parseResultado.value.itens);
const erroExibicao = computed(() => erroLocal.value || erroStore.value || parseResultado.value.erroParse);

onMounted(async () => {
  const id = route.params.id;
  if (!id || Array.isArray(id)) {
    erroLocal.value = 'ID da análise inválido.';
    return;
  }

  erroLocal.value = null;
  await analiseStore.obterAnalisePorId(id);
});
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <NavBar />

    <main class="flex-grow container mx-auto py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
      <div class="mb-5">
        <RouterLink
          to="/historico"
          class="inline-flex items-center text-sm font-medium text-blue-600 hover:text-blue-800 transition-colors py-1.5 px-3 rounded-lg hover:bg-blue-50/80 -ml-3"
        >
          <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          Voltar ao Histórico
        </RouterLink>
      </div>

      <div v-if="carregando" class="flex flex-col items-center justify-center py-16 text-center">
        <svg class="animate-spin h-8 w-8 text-blue-600 mb-3" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
        </svg>
        <p class="text-sm sm:text-base text-gray-500">Carregando detalhes da análise...</p>
      </div>

      <div v-else-if="erroExibicao" class="p-5 sm:p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl shadow-sm">
        <h3 class="font-bold text-base sm:text-lg">Ocorreu um Erro</h3>
        <p class="mt-1 text-sm sm:text-base">{{ erroExibicao }}</p>
      </div>

      <div v-else-if="analise">
        <div class="bg-white p-5 sm:p-6 rounded-xl shadow-sm border border-gray-200 mb-6">
          <div class="flex items-center justify-between flex-wrap gap-2 mb-2">
            <span class="inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-semibold bg-blue-100 text-blue-800">
              Relatório Salvo
            </span>
          </div>
          <h1 class="text-2xl sm:text-3xl font-bold text-gray-900 mb-2">Detalhes da Análise</h1>
          <p class="text-sm sm:text-base text-gray-600 leading-relaxed break-words">
            <strong class="text-gray-800">Objetivo:</strong> "{{ analise.contexto }}"
          </p>
        </div>

        <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <h2 class="text-lg sm:text-xl font-bold text-gray-800 flex items-center">
            <svg class="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
            </svg>
            Gráficos e Visualizações ({{ resultadosParseados.length }})
          </h2>

          <div class="inline-flex rounded-lg border border-gray-200 bg-white p-1 shadow-sm self-start sm:self-auto">
            <button
              type="button"
              @click="modoVisualizacao = 'grade'"
              :class="[
                'flex items-center px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors',
                modoVisualizacao === 'grade'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              ]"
            >
              <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
              </svg>
              Grade (Dashboard)
            </button>
            <button
              type="button"
              @click="modoVisualizacao = 'lista'"
              :class="[
                'flex items-center px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors',
                modoVisualizacao === 'lista'
                  ? 'bg-blue-600 text-white shadow-sm'
                  : 'text-gray-600 hover:text-gray-900 hover:bg-gray-50'
              ]"
            >
              <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
              </svg>
              Lista (Expandido)
            </button>
          </div>
        </div>

        <div
          :class="[
            modoVisualizacao === 'grade'
              ? 'grid grid-cols-1 xl:grid-cols-2 gap-5 sm:gap-6'
              : 'space-y-6 sm:space-y-8'
          ]"
        >
          <div
            v-for="(resultado, index) in resultadosParseados"
            :key="index"
            :class="[
              'p-4 sm:p-6 bg-white rounded-xl shadow-sm border border-gray-200/90 transition-shadow hover:shadow-md',
              modoVisualizacao === 'grade' && mapChartType(resultado.tipoGrafico) === 'line'
                ? 'xl:col-span-2'
                : 'xl:col-span-1'
            ]"
          >
            <GraficoAnalise
              :titulo="resultado.titulo"
              :tipo="mapChartType(resultado.tipoGrafico)"
              :dados="resultado.dados"
            />
          </div>
        </div>
      </div>
    </main>

    <Footer />
  </div>
</template>
