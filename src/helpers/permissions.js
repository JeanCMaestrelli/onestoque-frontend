import { PERMISSION_ACTIONS } from './permission-constants'

const VALID_ACTIONS = new Set(Object.values(PERMISSION_ACTIONS))

function normalizeBase64Url(base64Url) {
  const normalized = base64Url.replace(/-/g, '+').replace(/_/g, '/')
  const padding = normalized.length % 4
  if (!padding) return normalized
  return normalized + '='.repeat(4 - padding)
}

function decodeJwtPayload(token) {
  if (!token || typeof token !== 'string') return {}

  const parts = token.split('.')
  if (parts.length < 2) return {}

  try {
    const payload = parts[1]
    const json = atob(normalizeBase64Url(payload))
    return JSON.parse(json)
  } catch {
    return {}
  }
}

function isTruthyPermissionValue(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value === 1
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === 'true' || normalized === '1'
  }
  return false
}

function buildPermissionKey(screenKey, action = PERMISSION_ACTIONS.READ) {
  return `${String(screenKey || '').trim()}_${String(action || '').trim()}`
}

function hasPermission(claims, screenKey, action = PERMISSION_ACTIONS.READ) {
  if (!claims || !screenKey || !VALID_ACTIONS.has(action)) return false
  const key = buildPermissionKey(screenKey, action)
  return isTruthyPermissionValue(claims[key])
}

function hasScreenAccess(claims, screenKey) {
  return hasPermission(claims, screenKey, PERMISSION_ACTIONS.READ)
}

export {
  VALID_ACTIONS,
  decodeJwtPayload,
  buildPermissionKey,
  hasPermission,
  hasScreenAccess,
  isTruthyPermissionValue
}
