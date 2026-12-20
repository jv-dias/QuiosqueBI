import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import axios from 'axios';
import router from '@/router';
import { jwtDecode } from 'jwt-decode';

interface AuthPayload {
  email: string;
  password: string;
}

export interface RegisterPayload {
  nome: string;
  sobrenome: string;
  email: string;
  password: string;
}

interface DecodedToken {
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name"?: string;
  "http://schemas.xmlsoap.org/ws/2005/05/identity/claims/emailaddress"?: string;
  exp?: number;
}

interface ErroApiResposta {
  message?: string;
}

interface RespostaLogin {
  token: string;
}

const API_BASE_URL = import.meta.env.VITE_API_URL;

export const useAuthStore = defineStore('auth', () => {
  const token = ref<string | null>(localStorage.getItem('token') || null);
  const user = ref<DecodedToken | null>(null);
  const error = ref<string | null>(null);

  function updateUserState(newToken: string | null) {
    token.value = newToken;
    if (newToken) {
      localStorage.setItem('token', newToken);
      axios.defaults.headers.common['Authorization'] = `Bearer ${newToken}`;
      try {
        user.value = jwtDecode<DecodedToken>(newToken);
      } catch (err) {
        console.error('Erro ao decodificar o token:', err);
        user.value = null;
      }
    } else {
      localStorage.removeItem('token');
      delete axios.defaults.headers.common['Authorization'];
      user.value = null;
    }
  }

  updateUserState(token.value);

  const isAuthenticated = computed(() => isTokenValid());

  function isTokenValid(): boolean {
    if (!token.value || !user.value || typeof user.value.exp !== 'number') {
      return false;
    }
    return user.value.exp > Math.floor(Date.now() / 1000);
  }

  const userFirstName = computed(() => {
    const fullName = user.value?.['http://schemas.xmlsoap.org/ws/2005/05/identity/claims/name'];
    if (fullName) {
      return fullName.split('-')[0];
    }
    return '';
  });

  async function login(payload: AuthPayload) {
    error.value = null;
    try {
      const response = await axios.post<RespostaLogin>(`${API_BASE_URL}/auth/login`, payload);
      updateUserState(response.data.token);
      await router.push('/historico');
    } catch (e: unknown) {
      console.error('Falha no login:', e);
      if (axios.isAxiosError<ErroApiResposta>(e)) {
        error.value = e.response?.data?.message || e.message || 'Erro desconhecido durante login';
      } else if (e instanceof Error) {
        error.value = e.message || 'Erro desconhecido durante login';
      } else {
        error.value = 'Erro desconhecido durante login';
      }
    }
  }

  function clearAuth() {
    updateUserState(null);
  }

  function logout() {
    clearAuth();
    router.push('/login');
  }

  async function registrar(payload: RegisterPayload) {
    error.value = null;
    try {
      await axios.post(`${API_BASE_URL}/auth/register`, payload, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      alert('Usuário registrado com sucesso! Por favor, faça o login.');
      await router.push('/login');
    } catch (e: unknown) {
      console.error('Falha no registro:', e);
      if (axios.isAxiosError<ErroApiResposta>(e)) {
        if (e.response?.status === 409) {
          error.value = 'Este email já está cadastrado. Por favor, tente outro email ou faça login.';
        } else {
          error.value = e.response?.data?.message || e.message || 'Erro desconhecido durante o registro';
        }
      } else if (e instanceof Error) {
        error.value = e.message || 'Erro desconhecido durante o registro';
      } else {
        error.value = 'Erro desconhecido durante o registro';
      }
    }
  }

  function clearError() {
    error.value = null;
  }

  return {
    isAuthenticated,
    isTokenValid,
    userFirstName,
    error,
    login,
    logout,
    clearAuth,
    registrar,
    clearError
  };
});
