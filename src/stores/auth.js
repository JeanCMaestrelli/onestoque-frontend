// auth.js
import { defineStore } from 'pinia'
import api from './axios'
import { decodeJwtPayload, hasPermission, hasScreenAccess } from '@/helpers'
import { ensureApiSuccess, extractApiErrorMessage } from '@/helpers'

function toBoolean(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value === 1
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === 'true' || normalized === '1'
  }
  return false
}

function claimValue(claims, ...keys) {
  if (!claims) return undefined
  for (const key of keys) {
    if (Object.prototype.hasOwnProperty.call(claims, key)) {
      return claims[key]
    }
  }
  return undefined
}

function safeParseJson(value) {
  if (!value || typeof value !== 'string') return null
  try {
    return JSON.parse(value)
  } catch {
    return null
  }
}

function getStoredUser() {
  return safeParseJson(localStorage.getItem('user'))
}

function getStoredPermissionClaims() {
  const token = localStorage.getItem('permissionsToken') || localStorage.getItem('token') || ''
  return decodeJwtPayload(token)
}

export const useAuthStore = defineStore('auth', {
  state: () => ({
    user: getStoredUser(),
    Token: localStorage.getItem('token') || null,
    permissionClaims: getStoredPermissionClaims()
  }),
  getters: {
    isAuthenticated: (state) => !!state.user,
    tenantId: (state) => (state.user ? (state.user.tenantId ?? state.user.TenantId ?? null) : null),
    canViewOtherFiliais: (state) => toBoolean(
      claimValue(state.permissionClaims, 'VerFiliais', 'verFiliais', 'verfiliais')
      ?? false
    ),
    canApproveStockMove: (state) => toBoolean(
      claimValue(state.permissionClaims, 'AprovaES', 'aprovaES', 'aprovaes')
      ?? false
    ),
    canApproveOC: (state) => toBoolean(
      claimValue(state.permissionClaims, 'AprovaOC', 'aprovaOC', 'aprovaoc')
      ?? false
    ),
    canApproveOE: (state) => toBoolean(
      claimValue(state.permissionClaims, 'AprovaOE', 'aprovaOE', 'aprovaoe')
      ?? false
    )
  },
  actions: {
    bootstrapSession() {
      this.user = getStoredUser()
      this.Token = localStorage.getItem('token') || null
      this.permissionClaims = getStoredPermissionClaims()
    },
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
      const claims = decodeJwtPayload(token || '')
      this.permissionClaims = claims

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
