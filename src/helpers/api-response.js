function isObject(value) {
  return value !== null && typeof value === 'object' && !Array.isArray(value)
}

function readKey(obj, key) {
  if (!isObject(obj)) return undefined
  if (Object.prototype.hasOwnProperty.call(obj, key)) return obj[key]

  const upper = key.charAt(0).toUpperCase() + key.slice(1)
  if (Object.prototype.hasOwnProperty.call(obj, upper)) return obj[upper]

  return undefined
}

export function isApiResponse(payload) {
  const success = readKey(payload, 'success')
  return typeof success === 'boolean'
}

export function isApiSuccess(payload) {
  if (!isApiResponse(payload)) return true
  return !!readKey(payload, 'success')
}

export function getApiMessage(payload) {
  return String(readKey(payload, 'message') || '')
}

export function getApiError(payload) {
  return String(readKey(payload, 'error') || '')
}

export function getApiData(payload) {
  if (!isApiResponse(payload)) return payload
  return readKey(payload, 'data')
}

export function ensureApiSuccess(payload, fallbackError = 'Operacao nao concluida.') {
  if (!isApiResponse(payload)) return payload

  if (isApiSuccess(payload)) {
    return getApiData(payload)
  }

  const errorMessage = getApiError(payload) || fallbackError
  throw new Error(errorMessage)
}

export function extractApiErrorMessage(error, fallback = 'Erro inesperado.') {
  const responsePayload = error?.response?.data

  if (typeof responsePayload === 'string' && responsePayload.trim() && !responsePayload.trim().startsWith('<')) {
    return responsePayload.trim()
  }

  if (isObject(responsePayload?.errors)) {
    const messages = Object.entries(responsePayload.errors).flatMap(([field, values]) => {
      const errors = Array.isArray(values) ? values : [values]
      return errors.filter(value => typeof value === 'string').map(value => `${field}: ${value}`)
    })
    if (messages.length) return messages.join(' ')
  }

  if (isApiResponse(responsePayload)) {
    return getApiError(responsePayload) || fallback
  }

  const responseMessage = responsePayload?.message || responsePayload?.error || responsePayload?.title
  if (responseMessage) return String(responseMessage)

  if (error?.message) return String(error.message)

  return fallback
}
