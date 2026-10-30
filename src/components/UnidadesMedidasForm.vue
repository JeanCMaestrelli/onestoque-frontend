<template>
  <div class="unidades-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de unidades de medida.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Nova unidade
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchUnidades"
      >
        Atualizar lista
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="920" persistent>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CADASTRO" :title="formDialogTitle" icon="mdi-ruler" />
        <v-card-text>
          <v-form ref="form" v-model="valid" lazy-validation>
            <div class="top-switch-row">
              <v-switch
                v-model="isActive"
                label="Ativo"
                color="primary"
                inset
                hide-details
              />
            </div>

            <v-row>
              <v-col cols="12" md="3">
                <v-text-field
                  v-model="codigo"
                  label="Codigo"
                  :rules="codigoRules"
                  type="number"
                  density="comfortable"
                  variant="outlined"
                  readonly
                  hint="Gerado por sequencia do tenant"
                  persistent-hint
                />
              </v-col>

              <v-col cols="12" md="3">
                <v-text-field
                  v-model="unMedida"
                  label="Un. Medida"
                  :rules="unMedidaRules"
                  density="comfortable"
                  variant="outlined"
                  maxlength="10"
                  required
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="descricao"
                  label="Descricao"
                  :rules="descricaoRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="fatorBase"
                  label="Fator Base"
                  :rules="fatorBaseRules"
                  density="comfortable"
                  variant="outlined"
                  type="number"
                  step="0.0001"
                  min="0.0001"
                  required
                />
              </v-col>

              <v-col cols="12">
                <div class="audit-row">
                  <div class="audit-line"><strong>Criado em:</strong> <span>{{ formatDate(createdAt) }}</span></div>
                  <div class="audit-line"><strong>Criado por:</strong> <span>{{ createdBy || '-' }}</span></div>
                  <div class="audit-line"><strong>Atualizado em:</strong> <span>{{ formatDate(updatedAt) }}</span></div>
                  <div class="audit-line"><strong>Atualizado por:</strong> <span>{{ updatedBy || '-' }}</span></div>
                </div>
              </v-col>
            </v-row>

            <div class="actions-row">
              <v-btn
                color="primary"
                :loading="loading"
                :disabled="!canSubmitCurrentMode"
                @click="handleSubmit"
              >
                {{ submitButtonLabel }}
              </v-btn>

              <v-btn variant="text" color="primary" @click="clearForm">
                Limpar
              </v-btn>

              <v-btn variant="text" color="primary" @click="closeFormDialog">
                Fechar
              </v-btn>
            </div>
          </v-form>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="isDeleteDialogOpen" max-width="460">
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CONFIRMAÇÃO" title="Confirmar exclusão" icon="mdi-alert-circle-outline" />
        <v-card-text>
          Tem certeza que deseja remover este item?
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" color="primary" @click="cancelDeleteUnidade">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDeleteUnidade" @click="confirmDeleteUnidade">Remover</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="snackbar.show"
      :timeout="snackbar.timeout"
      :color="snackbar.color"
      location="top"
      role="status"
      aria-live="polite"
    >
      {{ snackbar.text }}
      <template #actions>
        <v-btn variant="text" @click="snackbar.show = false" aria-label="Fechar mensagem">
          Fechar
        </v-btn>
      </template>
    </v-snackbar>

    <v-card v-if="canRead" class="mt-6" elevation="4">
      <v-card-title class="table-title">Unidades de medida cadastradas</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por unidade ou descricao"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-text-field
              v-model="filters.fatorBase"
              label="Filtrar por fator base"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando unidades de medida do backend...
        </v-alert>

        <div class="table-wrap desktop-only mt-4">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('unMedida')" class="sortable-col" role="button">Unidade {{ sortIndicator('unMedida') }}</th>
                <th @click="setSort('descricao')" class="sortable-col" role="button">Descricao {{ sortIndicator('descricao') }}</th>
                <th @click="setSort('fatorBase')" class="sortable-col" role="button">Fator Base {{ sortIndicator('fatorBase') }}</th>
                <th @click="setSort('isActive')" class="sortable-col" role="button">Ativo {{ sortIndicator('isActive') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAndSortedUnidades" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.tenantId }}</td>
                <td>{{ item.codigo }}</td>
                <td>{{ item.unMedida || '-' }}</td>
                <td>{{ item.descricao || '-' }}</td>
                <td>{{ formatFatorBase(item.fatorBase) }}</td>
                <td>
                  <v-chip size="small" :color="item.isActive ? 'success' : 'warning'" variant="tonal">
                    {{ item.isActive ? 'Ativo' : 'Inativo' }}
                  </v-chip>
                </td>
                <td>{{ formatDate(item.createdAt) }}</td>
                <td>
                  <div class="action-buttons">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar unidade de medida"
                      @click="editUnidade(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir unidade de medida"
                      @click="openDeleteUnidadeDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedUnidades.length">
                <td colspan="9" class="empty-cell">Nenhuma unidade encontrada com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedUnidades" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ item.unMedida || `Unidade ${item.id}` }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Tenant:</strong> {{ item.tenantId }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>Descricao:</strong> {{ item.descricao || '-' }}</div>
                  <div class="mobile-line"><strong>Fator Base:</strong> {{ formatFatorBase(item.fatorBase) }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isActive ? 'Ativo' : 'Inativo' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar unidade de medida"
                      @click="editUnidade(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir unidade de medida"
                      @click="openDeleteUnidadeDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedUnidades.length">
              <v-alert type="info" variant="tonal">Nenhuma unidade encontrada com os filtros atuais.</v-alert>
            </v-col>
          </v-row>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { clean, SCREEN_KEYS } from '@/helpers'
import { useScreenPermissions } from '@/composables/useScreenPermissions'
import { useApiRequest } from '@/composables/useApiRequest'
import { useAuthStore } from '@/stores/auth'
import api from '@/stores/axios'

function toBoolean(value) {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value === 1
  if (typeof value === 'string') {
    const normalized = value.trim().toLowerCase()
    return normalized === 'true' || normalized === '1'
  }
  return false
}

function toNullableInt(value) {
  if (value === null || value === undefined) return null
  const normalized = clean(value)
  if (!normalized) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

function parseDecimal(value) {
  if (value === null || value === undefined) return null
  const normalized = String(value).replace(',', '.').trim()
  if (!normalized) return null
  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : null
}

export default {
  name: 'UnidadesMedidasForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_UNIDADE_MEDIDA)

    const form = ref(null)
    const valid = ref(false)
    const loading = ref(false)
    const loadingDeleteUnidade = ref(false)
    const loadingList = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteUnidadeId = ref(null)
    const pendingDeleteUnidadeTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const unMedida = ref('')
    const descricao = ref('')
    const fatorBase = ref('1')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const editingId = ref(null)
    const unidades = ref([])

    const filters = ref({
      termo: '',
      fatorBase: ''
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const formDialogTitle = computed(() => (editingId.value ? 'Editar unidade de medida' : 'Nova unidade de medida'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const unMedidaRules = [
      (v) => !!clean(v) || 'Unidade de medida e obrigatoria',
      (v) => clean(v).length <= 10 || 'Unidade de medida deve ter no maximo 10 caracteres'
    ]

    const descricaoRules = [
      (v) => !!clean(v) || 'Descricao e obrigatoria',
      (v) => clean(v).length >= 2 || 'Descricao deve ter no minimo 2 caracteres'
    ]

    const fatorBaseRules = [
      (v) => !!clean(v) || 'Fator base e obrigatorio',
      (v) => (parseDecimal(v) || 0) > 0 || 'Fator base deve ser maior que zero'
    ]

    function showSnackbar(text, color = 'error', timeout = 4000) {
      snackbar.value = {
        show: true,
        text,
        color,
        timeout
      }
    }

    const { requestApi } = useApiRequest(showSnackbar)

    function normalizeUnidade(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        unMedida: clean(item?.unMedida ?? item?.UnMedida ?? ''),
        descricao: clean(item?.descricao ?? item?.Descricao ?? ''),
        fatorBase: parseDecimal(item?.fatorBase ?? item?.FatorBase ?? 1) || 1,
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    async function fetchUnidades() {
      if (!canRead.value) return

      loadingList.value = true
      try {
        const tenant = sessionTenantId.value

        if (!tenant) {
          unidades.value = []
          showSnackbar('Nao foi possivel identificar o TenantId para carregar unidades de medida.', 'warning')
          return
        }

        const result = await requestApi(
          () => api.get(`/api/unidadesmedidas/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar as unidades de medida do backend.' }
        )
        if (!result.ok) {
          unidades.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData?.unidadesMedidas)
              ? responseData.unidadesMedidas
              : Array.isArray(responseData?.UnidadesMedidas)
                ? responseData.UnidadesMedidas
                : []

        unidades.value = source.map(normalizeUnidade)
      } finally {
        loadingList.value = false
      }
    }

    async function handleSubmit() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar unidades de medida.'
            : 'Voce nao tem permissao para salvar unidades de medida.',
          'warning'
        )
        return
      }

      if (!form.value) return

      const validationResult = await form.value.validate()
      const isFormValid = typeof validationResult === 'boolean'
        ? validationResult
        : !!validationResult?.valid

      const tenantIdSanitizado = Number(tenantId.value || sessionTenantId.value || 0)
      const codigoSanitizado = Number(codigo.value || 0)
      const unMedidaSanitizada = clean(unMedida.value).toUpperCase()
      const descricaoSanitizada = clean(descricao.value)
      const fatorBaseSanitizado = parseDecimal(fatorBase.value)

      const hasRequiredFields = tenantIdSanitizado > 0
        && !!unMedidaSanitizada
        && !!descricaoSanitizada
        && (fatorBaseSanitizado || 0) > 0

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar a unidade de medida.', 'warning')
        return
      }

      loading.value = true
      try {
        const nowIso = new Date().toISOString()
        const existingItem = editingId.value
          ? unidades.value.find((item) => item.id === editingId.value)
          : null

        const payload = {
          id: editingId.value || undefined,
          tenantId: tenantIdSanitizado,
          codigo: codigoSanitizado || existingItem?.codigo || 0,
          unMedida: unMedidaSanitizada,
          descricao: descricaoSanitizada,
          fatorBase: fatorBaseSanitizado,
          createdAt: existingItem?.createdAt || nowIso,
          createdBy: existingItem?.createdBy || sessionUserId.value || null,
          updatedAt: nowIso,
          updatedBy: sessionUserId.value || null,
          isActive: isActive.value,
          deleted: existingItem?.deleted ?? false
        }

        const endpointId = Number(editingId.value || 0)
        const saveResult = editingId.value
          ? await requestApi(
            () => api.put(`/api/unidadesmedidas/tenant/${tenantIdSanitizado}/id/${endpointId}`, payload),
            {
              errorMessage: 'Nao foi possivel atualizar a unidade de medida no backend.',
              showSuccess: true,
              successMessage: 'Unidade de medida atualizada com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(`/api/unidadesmedidas/tenant/${tenantIdSanitizado}/id/0`, payload),
            {
              errorMessage: 'Nao foi possivel salvar a unidade de medida no backend.',
              showSuccess: true,
              successMessage: 'Unidade de medida salva com sucesso!'
            }
          )

        if (!saveResult.ok) return

        await fetchUnidades()
        emit('saved', payload)
        clearForm()
        isFormDialogOpen.value = false
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de salvar unidade de medida.', 'error')
      } finally {
        loading.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      unMedida.value = ''
      descricao.value = ''
      fatorBase.value = '1'
      createdAt.value = null
      createdBy.value = ''
      updatedAt.value = null
      updatedBy.value = ''
      isActive.value = true
      editingId.value = null
      if (form.value) form.value.resetValidation()
    }

    function closeFormDialog() {
      isFormDialogOpen.value = false
      clearForm()
    }

    function openCreateDialog() {
      if (!canSave.value) return
      clearForm()
      isFormDialogOpen.value = true
    }

    function editUnidade(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar unidades de medida.', 'warning')
        return
      }

      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      unMedida.value = item.unMedida
      descricao.value = item.descricao
      fatorBase.value = String(item.fatorBase ?? 1)
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      isFormDialogOpen.value = true
    }

    function openDeleteUnidadeDialog(unidadeId, unidadeTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir unidades de medida.', 'warning')
        return
      }

      pendingDeleteUnidadeId.value = Number(unidadeId || 0)
      pendingDeleteUnidadeTenantId.value = Number(unidadeTenantId || sessionTenantId.value || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteUnidade() {
      isDeleteDialogOpen.value = false
      pendingDeleteUnidadeId.value = null
      pendingDeleteUnidadeTenantId.value = null
    }

    async function confirmDeleteUnidade() {
      const unidadeId = Number(pendingDeleteUnidadeId.value || 0)
      const unidadeTenantId = Number(pendingDeleteUnidadeTenantId.value || 0)

      if (!unidadeId || !unidadeTenantId) {
        showSnackbar('Nao foi possivel identificar os dados da unidade para exclusao.', 'warning')
        cancelDeleteUnidade()
        return
      }

      loadingDeleteUnidade.value = true
      try {
        await deleteUnidade(unidadeId, unidadeTenantId)
      } finally {
        cancelDeleteUnidade()
        loadingDeleteUnidade.value = false
      }
    }

    async function deleteUnidade(unidadeId, unidadeTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir unidades de medida.', 'warning')
        return
      }

      const tenantIdForDelete = Number(unidadeTenantId || sessionTenantId.value || 0)
      const unidadeIdForDelete = Number(unidadeId || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)

      if (!tenantIdForDelete || !unidadeIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados da unidade para exclusao.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/unidadesmedidas/tenant/${tenantIdForDelete}/id/${unidadeIdForDelete}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir a unidade de medida no backend.',
            showSuccess: true,
            successMessage: 'Unidade de medida excluida com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchUnidades()
        if (editingId.value === unidadeIdForDelete) clearForm()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao da unidade de medida.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedUnidades = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()
      const fatorBaseFilter = parseDecimal(filters.value.fatorBase)

      const filtered = unidades.value.filter((item) => {
        const containsTerm = !termoFilter
          || item.unMedida.toLowerCase().includes(termoFilter)
          || item.descricao.toLowerCase().includes(termoFilter)

        const fatorOk = fatorBaseFilter === null || Number(item.fatorBase) === Number(fatorBaseFilter)

        return containsTerm && fatorOk
      })

      return [...filtered].sort((a, b) => {
        const key = sortBy.value
        const dir = sortDirection.value === 'asc' ? 1 : -1

        if (key === 'createdAt') {
          return (new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()) * dir
        }

        if (key === 'isActive') {
          return (Number(a.isActive) - Number(b.isActive)) * dir
        }

        if (key === 'fatorBase') {
          return (Number(a.fatorBase || 0) - Number(b.fatorBase || 0)) * dir
        }

        if (['id', 'tenantId', 'codigo'].includes(key)) {
          return (Number(a[key] || 0) - Number(b[key] || 0)) * dir
        }

        return String(a[key] || '').localeCompare(String(b[key] || ''), 'pt-BR') * dir
      })
    })

    function setSort(column) {
      if (sortBy.value === column) {
        sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
        return
      }

      sortBy.value = column
      sortDirection.value = 'asc'
    }

    function sortIndicator(column) {
      if (sortBy.value !== column) return '↕'
      return sortDirection.value === 'asc' ? '↑' : '↓'
    }

    function formatDate(value) {
      if (!value) return '-'
      return new Date(value).toLocaleDateString('pt-BR')
    }

    function formatFatorBase(value) {
      const numeric = Number(value)
      if (!Number.isFinite(numeric)) return '-'
      return numeric.toLocaleString('pt-BR', {
        minimumFractionDigits: 0,
        maximumFractionDigits: 4
      })
    }

    onMounted(() => {
      clearForm()
      fetchUnidades()
    })

    return {
      form,
      valid,
      loading,
      loadingDeleteUnidade,
      loadingList,
      isDeleteDialogOpen,
      snackbar,
      codigo,
      unMedida,
      descricao,
      fatorBase,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      editingId,
      unidades,
      filters,
      canRead,
      canSave,
      canEdit,
      canDelete,
      canSubmitCurrentMode,
      isFormDialogOpen,
      formDialogTitle,
      submitButtonLabel,
      filteredAndSortedUnidades,
      codigoRules,
      unMedidaRules,
      descricaoRules,
      fatorBaseRules,
      fetchUnidades,
      handleSubmit,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      openDeleteUnidadeDialog,
      confirmDeleteUnidade,
      cancelDeleteUnidade,
      editUnidade,
      deleteUnidade,
      setSort,
      sortIndicator,
      formatDate,
      formatFatorBase
    }
  }
}
</script>

<style scoped>
.unidades-form-wrap {
  width: 100%;
}

.table-title {
  color: var(--primary);
  font-weight: 700;
}

.actions-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 8px;
}

.toolbar-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.top-switch-row {
  display: flex;
  justify-content: flex-end;
  margin-bottom: 4px;
}

.dialog-title {
  color: var(--primary);
  font-weight: 700;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.sortable-col {
  user-select: none;
  cursor: pointer;
  white-space: nowrap;
}

.empty-cell {
  text-align: center;
  color: var(--muted);
  padding: 16px 8px;
}

.mobile-item-card {
  border-radius: 10px;
}

.mobile-item-title {
  color: var(--primary);
  font-size: 16px;
  font-weight: 700;
}

.mobile-line {
  color: var(--muted);
  margin-bottom: 4px;
}

.audit-line {
  min-height: 24px;
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 4px;
  color: var(--muted);
  padding: 4px 2px;
  font-size: 12px;
  line-height: 1.2;
}

.audit-row {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 14px;
  flex-wrap: nowrap;
  overflow-x: auto;
  text-align: center;
}

.action-buttons {
  display: flex;
  flex-wrap: wrap;
  gap: 4px;
}

.action-buttons .v-btn .v-icon {
  opacity: 1 !important;
}

.action-buttons .v-btn[color='primary'] .v-icon {
  color: var(--primary) !important;
}

.action-buttons .v-btn[color='error'] .v-icon {
  color: var(--accent) !important;
}

.desktop-only {
  display: block;
}

.mobile-only {
  display: none;
}

@media (max-width: 600px) {
  .toolbar-row {
    flex-direction: column;
  }

  .toolbar-row .v-btn {
    width: 100%;
    min-height: 44px;
  }

  .actions-row {
    flex-direction: column;
  }

  .actions-row .v-btn {
    width: 100%;
    min-height: 44px;
  }

  .action-buttons .v-btn {
    min-height: 36px;
  }

  .desktop-only {
    display: none;
  }

  .mobile-only {
    display: block;
  }

  .audit-row {
    flex-wrap: wrap;
    gap: 8px;
  }
}
</style>
