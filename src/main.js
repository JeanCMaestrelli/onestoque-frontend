// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import GenericModalHeader from '@/components/GenericModalHeader.vue'
import router from './router'
import vuetify from './plugins/vuetify'
import { useAuthStore } from '@/stores/auth'
import './style.css'
import '@mdi/font/css/materialdesignicons.css' // ícones MDI (font)

// import explícito do componente e da diretiva
import { TheMask, mask } from 'vue-the-mask'

const app = createApp(App)
const pinia = createPinia()

app.use(pinia)

const auth = useAuthStore(pinia)
auth.bootstrapSession()

app.use(router)
app.use(vuetify)

// registra componente e diretiva manualmente
app.component('TheMask', TheMask)
app.component('GenericModalHeader', GenericModalHeader)
app.directive('mask', mask)

app.mount('#app')
