// src/plugins/vuetify.js
import 'vuetify/styles'
import '@mdi/font/css/materialdesignicons.css'
import { createVuetify } from 'vuetify'
import * as components from 'vuetify/components'
import * as directives from 'vuetify/directives'

const lightTheme = {
  dark: false,
  colors: {
    primary: '#102647',    // barras, cabeçalhos, fontes principais
    secondary: '#de001f',  // tom complementar (opcional)
    background: '#ffffff', // fundo principal
    surface: '#ffffff',
    error: '#de001f',      // botões de ação / alertas
    info: '#1976D2',
    success: '#4CAF50',
    warning: '#FFC107',
    'on-primary': '#ffffff' // texto sobre primary
  }
}

export default createVuetify({
  components,
  directives,
  defaults: {
    VSnackbar: { location: 'top' }
  },
  theme: {
    defaultTheme: 'lightTheme',
    themes: { lightTheme }
  },
  icons: { defaultSet: 'mdi' }
})
