//axios.js
import axios from 'axios'
import { useAuthStore } from './auth'

let isHandlingUnauthorized = false

const api = axios.create({
  baseURL: import.meta.env.VITE_API_URL || 'https://localhost:7148',
  withCredentials: true // envia cookies automaticamente
})

// Interceptor global de resposta
api.interceptors.response.use(
  response => response,
  error => {
    if (error.response && error.response.status === 401) {
      const hasSessionData = !!localStorage.getItem('token')
        || !!localStorage.getItem('user')
        || !!localStorage.getItem('permissionsToken')

      if (hasSessionData && !isHandlingUnauthorized) {
        isHandlingUnauthorized = true

        try {
          const authStore = useAuthStore()
          authStore.handleUnauthorized()
        } catch {
          localStorage.clear()
          sessionStorage.clear()
          window.location.replace('/login')
        }
      }
    }

    return Promise.reject(error)
  }
)

// Interceptor para enviar o cabeçalho em cada requisição:
api.interceptors.request.use(config => {
  const csrfToken = localStorage.getItem("token")
  if (csrfToken) {
    config.headers["BatataMofada"] = csrfToken // mesmo nome do backend
  }
  return config
})

export default api
