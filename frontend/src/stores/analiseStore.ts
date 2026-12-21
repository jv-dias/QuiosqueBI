import { defineStore } from 'pinia';
import { ref } from 'vue';
import axios from 'axios';
import {
  normalizarListaResultados,
  type ItemDadoGrafico,
  type ResultadoGrafico
} from '@/utils/chartUtils';

export type DadosGrafico = ItemDadoGrafico;
export type { ResultadoGrafico };

export interface AnaliseSalvaResumo {
  id: number;
  contexto: string;
  dataCriacao: string;
  resultadosJson: string;
}

interface RespostaUploadAnalise {
  resultados?: unknown[];
}

interface ErroApiPayload {
  message?: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL;

function extrairMensagemErro(e: unknown, padrao: string): string {
  if (axios.isAxiosError<ErroApiPayload | string>(e)) {
    const data = e.response?.data;
    if (typeof data === 'string' && data.trim()) {
      return data;
    }
    if (data && typeof data === 'object' && typeof data.message === 'string') {
      return data.message;
    }
    return e.message || padrao;
  }
  if (e instanceof Error) {
    return e.message || padrao;
  }
  return padrao;
}

export const useAnaliseStore = defineStore('analise', () => {
  const resultados = ref<ResultadoGrafico[]>([]);
  const historico = ref<AnaliseSalvaResumo[]>([]);
  const analiseAtual = ref<AnaliseSalvaResumo | null>(null);
  const carregando = ref(false);
  const erro = ref<string | null>(null);

  async function analisarArquivo(formData: FormData) {
    carregando.value = true;
    erro.value = null;
    resultados.value = [];
    try {
      const response = await axios.post<RespostaUploadAnalise>(
        `${API_BASE_URL}/analise/upload`,
        formData,
        { headers: { 'Content-Type': 'multipart/form-data' } }
      );
      resultados.value = normalizarListaResultados(response.data.resultados ?? []);
    } catch (e: unknown) {
      erro.value = extrairMensagemErro(e, 'Ocorreu um erro desconhecido.');
      console.error(e);
    } finally {
      carregando.value = false;
    }
  }

  async function buscarHistorico() {
    carregando.value = true;
    erro.value = null;
    try {
      const response = await axios.get<AnaliseSalvaResumo[]>(`${API_BASE_URL}/analise/historico`);
      historico.value = response.data ?? [];
    } catch (e: unknown) {
      erro.value = extrairMensagemErro(e, 'Ocorreu um erro ao buscar o histórico.');
      console.error(e);
    } finally {
      carregando.value = false;
    }
  }

  async function obterAnalisePorId(id: string | number): Promise<AnaliseSalvaResumo | null> {
    carregando.value = true;
    erro.value = null;
    analiseAtual.value = null;
    try {
      const response = await axios.get<AnaliseSalvaResumo>(`${API_BASE_URL}/analise/historico/${id}`);
      analiseAtual.value = response.data;
      return response.data;
    } catch (e: unknown) {
      erro.value = extrairMensagemErro(e, 'Análise não encontrada ou erro ao buscar os dados.');
      console.error(e);
      return null;
    } finally {
      carregando.value = false;
    }
  }

  return {
    resultados,
    historico,
    analiseAtual,
    carregando,
    erro,
    analisarArquivo,
    buscarHistorico,
    obterAnalisePorId
  };
});
