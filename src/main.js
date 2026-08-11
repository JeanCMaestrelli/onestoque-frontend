// src/main.js
import { createApp } from 'vue'
import { createPinia } from 'pinia'
import App from './App.vue'
import router from './router'
import vuetify from './plugins/vuetify'
import './style.css'
import '@mdi/font/css/materialdesignicons.css' // ícones MDI (font)

// import explícito do componente e da diretiva
import { TheMask, mask } from 'vue-the-mask'

const app = createApp(App)

app.use(createPinia())
app.use(router)
app.use(vuetify)

// registra componente e diretiva manualmente
app.component('TheMask', TheMask)
app.directive('mask', mask)

app.mount('#app')
