import { computed, unref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { PERMISSION_ACTIONS } from '@/helpers'

export function useScreenPermissions(screenKeyRef) {
  const auth = useAuthStore()
  const screenKey = computed(() => String(unref(screenKeyRef) || '').trim())

  const canRead = computed(() => auth.hasScreenAccess(screenKey.value))
  const canSave = computed(() => auth.hasActionPermission(screenKey.value, PERMISSION_ACTIONS.SAVE))
  const canEdit = computed(() => auth.hasActionPermission(screenKey.value, PERMISSION_ACTIONS.EDIT))
  const canDelete = computed(() => auth.hasActionPermission(screenKey.value, PERMISSION_ACTIONS.DELETE))

  function can(action) {
    return auth.hasActionPermission(screenKey.value, action)
  }

  return {
    screenKey,
    canRead,
    canSave,
    canEdit,
    canDelete,
    can
  }
}
