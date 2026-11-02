import './assets/main.css'
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import ECharts from 'vue-echarts'
import { use } from 'echarts/core'
import { CanvasRenderer } from 'echarts/renderers'
import { BarChart, LineChart, PieChart, FunnelChart } from 'echarts/charts'

// Import do DataZoomComponent junto com os outros
import { 
  GridComponent, 
  TooltipComponent, 
  TitleComponent, 
  LegendComponent, 
  DataZoomComponent 
} from 'echarts/components'

// Registro dos componentes do ECharts
use([
  CanvasRenderer,
  BarChart,
  LineChart,
  PieChart,
  FunnelChart,
  GridComponent,
  TooltipComponent,
  TitleComponent,
  LegendComponent,
  DataZoomComponent // <-- ADICIONE O NOVO COMPONENTE AQUI TAMBÉM
]);

import App from './App.vue'
import router from './router'
import axios from 'axios'
import { useAuthStore } from './stores/authStore'

const app = createApp(App)

app.component('v-chart', ECharts)
app.use(createPinia())
app.use(router)

// Configuração do Interceptor Global do Axios
axios.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response && error.response.status === 401) {
      // Token expirado ou inválido
      const authStore = useAuthStore();
      authStore.logout(); // Limpa o estado e redireciona para o login
    }
    return Promise.reject(error);
  }
);

app.mount('#app')