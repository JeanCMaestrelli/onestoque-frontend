// auth.js
import { defineStore } from 'pinia'
import api from './axios'
import { decodeJwtPayload, hasPermission, hasScreenAccess } from '@/helpers'
import { ensureApiSuccess, extractApiErrorMessage } from '@/helpers'

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: localStorage.getItem('user') ? JSON.parse(localStorage.getItem('user')) : null,
    Token: localStorage.getItem('token') || null,
    permissionClaims: decodeJwtPayload(localStorage.getItem('permissionsToken') || localStorage.getItem('token') || '')
  }),
  getters: {
    isAuthenticated: (state) => !!state.user,
    tenantId: (state) => (state.user ? (state.user.tenantId ?? state.user.TenantId ?? null) : null)
  },
  actions: {
    async getcsrfToken() {
      try {
        const { data } = await api.get('/api/Usuarios/chupabatata')
        const payload = ensureApiSuccess(data, 'Nao foi possivel obter o token CSRF.')
        this.setRequestToken(payload?.token ?? payload?.Token ?? null)
      } catch (error) {
        throw new Error(extractApiErrorMessage(error, 'Nao foi possivel obter o token CSRF.'))
      }
    },
    async login(tenantId, login, senha) {
      try {
        const payload = { TenantId: Number(tenantId), Login: login.trim(), Senha: senha }
        const { data } = await api.post('/api/Usuarios/authenticate', payload)
        const authData = ensureApiSuccess(data, 'Falha ao autenticar. Verifique suas credenciais.')
        const permissionToken = authData?.token || authData?.Token || authData?.accessToken || authData?.jwt || null

        const user = authData?.usuario || { tenantId: payload.TenantId, login: payload.Login }
        this.setSession(user)

        if (permissionToken) {
          this.setPermissionsFromToken(permissionToken)
        }

        // logo após login, buscar o CSRF token
        const { data: csrfData } = await api.get('/api/Usuarios/chupabatata')
        const csrfPayload = ensureApiSuccess(csrfData, 'Nao foi possivel obter o token CSRF.')
        const csrfToken = csrfPayload?.token ?? csrfPayload?.Token ?? null
        this.setRequestToken(csrfToken)

        if (!permissionToken) {
          this.setPermissionsFromToken(csrfToken)
        }

        return user
      } catch (error) {
        throw new Error(extractApiErrorMessage(error, 'Falha ao autenticar. Verifique suas credenciais.'))
      }
    },
    setRequestToken(token) {
      this.Token = token || null

      if (token) {
        localStorage.setItem('token', token)
      } else {
        localStorage.removeItem('token')
      }
    },
    setPermissionsFromToken(token) {
      this.permissionClaims = decodeJwtPayload(token || '')

      if (token) {
        localStorage.setItem('permissionsToken', token)
      } else {
        localStorage.removeItem('permissionsToken')
      }
    },
    hasScreenAccess(screenKey) {
      return hasScreenAccess(this.permissionClaims, screenKey)
    },
    hasActionPermission(screenKey, action) {
      return hasPermission(this.permissionClaims, screenKey, action)
    },
    setSession(user) {
      this.user = user
      localStorage.setItem('user', JSON.stringify(user))
    },
    clearSession(options = {}) {
      const { clearAllStorage = false } = options

      this.user = null
      this.Token = null
      this.permissionClaims = {}

      if (clearAllStorage) {
        localStorage.clear()
        sessionStorage.clear()
        return
      }

      localStorage.removeItem('user')
      localStorage.removeItem('token')
      localStorage.removeItem('permissionsToken')
    },
    handleUnauthorized() {
      this.clearSession({ clearAllStorage: true })
      window.location.replace('/login')
    },
    logout() {
      this.clearSession()
      window.location.replace('/login')
    }
  }
})
