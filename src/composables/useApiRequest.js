import { ensureApiSuccess, getApiMessage, extractApiErrorMessage } from '@/helpers'

export function useApiRequest(showSnackbar) {
  async function requestApi(requestFn, options = {}) {
    const {
      errorMessage = 'Operacao nao concluida.',
      successMessage = '',
      showSuccess = false,
      successColor = 'success',
      successTimeout = 3500,
      errorColor = 'error',
      errorTimeout = 4000
    } = options

    try {
      const response = await requestFn()
      const payload = response?.data ?? response
      const data = ensureApiSuccess(payload, errorMessage)

      if (showSuccess && typeof showSnackbar === 'function') {
        const message = getApiMessage(payload) || successMessage
        if (message) {
          showSnackbar(message, successColor, successTimeout)
        }
      }

      return { ok: true, data, payload, response }
    } catch (error) {
      const message = extractApiErrorMessage(error, errorMessage)

      if (typeof showSnackbar === 'function') {
        showSnackbar(message, errorColor, errorTimeout)
      }

      return { ok: false, error, message }
    }
  }

  return { requestApi }
}
