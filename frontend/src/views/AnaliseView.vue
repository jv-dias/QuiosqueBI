<script setup lang="ts">
import { ref } from 'vue';
import { storeToRefs } from 'pinia';
import UploadForm from '@/components/UploadForm.vue';
import GraficoAnalise from '@/components/charts/GraficoAnalise.vue';
import CardsKpiResumo from '@/components/cards/CardsKpiResumo.vue';
import NavBar from '@/components/NavBar.vue';
import Footer from '@/components/Footer.vue';
import { useAnaliseStore } from '@/stores/analiseStore';

const analiseStore = useAnaliseStore();
const { resultados, carregando, erro } = storeToRefs(analiseStore);
const modoVisualizacao = ref<'grade' | 'lista'>('grade');

function mapChartType(tipoApi: string): string {
  switch (tipoApi?.toLowerCase()) {
    case 'barras': return 'bar';
    case 'linha': return 'line';
    case 'pizza': return 'pie';
    case 'funil': return 'funil';
    default: return 'bar';
  }
}
</script>

<template>
  <div class="min-h-screen bg-gray-50 flex flex-col">
    <NavBar />

    <main class="flex-grow">
      <div class="bg-white shadow-sm border-b border-gray-100">
        <div class="container mx-auto py-5 sm:py-6 px-4 sm:px-6 lg:px-8">
          <h1 class="text-2xl sm:text-3xl font-bold leading-tight text-gray-900">Painel de Análise</h1>
          <p class="mt-1 text-sm text-gray-500">Envie um arquivo para começar a gerar insights inteligentes.</p>
        </div>
      </div>

      <div class="container mx-auto py-6 sm:py-8 px-4 sm:px-6 lg:px-8">
        <div class="grid grid-cols-1 lg:grid-cols-3 gap-6 lg:gap-8">
          
          <div class="lg:col-span-1">
            <div class="bg-white p-4 sm:p-6 rounded-xl shadow-sm border border-gray-200 sticky top-6">
              <h2 class="text-lg sm:text-xl font-bold mb-4 text-gray-800 flex items-center">
                <svg class="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                </svg>
                Nova Análise
              </h2>
              <UploadForm />
            </div>
          </div>

          <div class="lg:col-span-2">
            
            <div v-if="carregando" class="flex flex-col items-center justify-center bg-white p-8 sm:p-12 rounded-xl shadow-sm border border-gray-200 text-center">
                <p class="text-lg sm:text-xl font-semibold text-blue-600">Analisando seus dados...</p>
                <p class="mt-2 text-sm sm:text-base text-gray-500 max-w-md">A Inteligência Artificial está trabalhando. Isso pode levar alguns segundos.</p>
                <svg class="animate-spin h-8 w-8 text-blue-600 mt-5" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24">
                    <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4"></circle>
                    <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                </svg>
            </div>

            <div v-else-if="erro" class="p-5 sm:p-6 bg-red-50 border border-red-200 text-red-800 rounded-xl shadow-sm">
              <h3 class="font-bold text-base sm:text-lg">Ocorreu um Erro</h3>
              <p class="mt-1 text-sm sm:text-base">{{ erro }}</p>
            </div>

            <div v-else-if="resultados.length > 0" class="space-y-6">
              <!-- Cards de KPIs resumindo a análise -->
              <CardsKpiResumo :resultados="resultados" />

              <!-- Barra de Controles: Título e Alternador de Layout -->
              <div class="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-white p-4 rounded-xl border border-gray-200 shadow-xs">
                <h3 class="text-base sm:text-lg font-bold text-gray-800 flex items-center">
                  <svg class="w-5 h-5 mr-2 text-blue-600" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M11 3.055A9.001 9.001 0 1020.945 13H11V3.055z" />
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M20.488 9H15V3.512A9.025 9.025 0 0120.488 9z" />
                  </svg>
                  Resultados da Análise ({{ resultados.length }})
                </h3>

                <div class="inline-flex rounded-lg border border-gray-200 bg-gray-50 p-1 self-start sm:self-auto">
                  <button
                    type="button"
                    @click="modoVisualizacao = 'grade'"
                    :class="[
                      'flex items-center px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors',
                      modoVisualizacao === 'grade'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    ]"
                  >
                    <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2V6zM14 6a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2V6zM4 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2H6a2 2 0 01-2-2v-2zM14 16a2 2 0 012-2h2a2 2 0 012 2v2a2 2 0 01-2 2h-2a2 2 0 01-2-2v-2z" />
                    </svg>
                    Grade
                  </button>
                  <button
                    type="button"
                    @click="modoVisualizacao = 'lista'"
                    :class="[
                      'flex items-center px-3 py-1.5 rounded-md text-xs sm:text-sm font-medium transition-colors',
                      modoVisualizacao === 'lista'
                        ? 'bg-blue-600 text-white shadow-xs'
                        : 'text-gray-600 hover:text-gray-900 hover:bg-gray-100'
                    ]"
                  >
                    <svg class="w-4 h-4 mr-1.5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                      <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                    </svg>
                    Lista
                  </button>
                </div>
              </div>

              <!-- Grade ou Lista dos Gráficos -->
              <div
                :class="[
                  modoVisualizacao === 'grade'
                    ? 'grid grid-cols-1 xl:grid-cols-2 gap-5'
                    : 'space-y-6'
                ]"
              >
                <div
                  v-for="(resultado, index) in resultados"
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
                    :dados="resultado.dados" />
                </div>
              </div>
            </div>
            
            <div v-else class="text-center p-8 sm:p-12 bg-white rounded-xl shadow-sm border border-gray-200">
              <div class="mx-auto w-12 h-12 rounded-full bg-blue-50 flex items-center justify-center text-blue-600 mb-3">
                <svg class="w-6 h-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                  <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 17v-2m3 2v-4m3 4v-6m2 10H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
                </svg>
              </div>
              <h2 class="text-lg sm:text-xl font-semibold text-gray-700">Seus resultados aparecerão aqui</h2>
              <p class="mt-2 text-sm sm:text-base text-gray-500 max-w-md mx-auto">Envie sua planilha através do formulário de análise para gerar visualizações e relatórios instantâneos.</p>
            </div>
            
          </div>
        </div>
      </div>
    </main>

    <Footer />
  </div>
</template>
