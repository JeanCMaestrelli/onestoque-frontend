<template>
  <div class="insumos-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de insumos.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Novo insumo
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchInsumos"
      >
        Atualizar lista
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="920" persistent>
      <v-card>
        <v-card-title class="dialog-title">{{ formDialogTitle }}</v-card-title>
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

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="nome"
                  label="Nome"
                  :rules="nomeRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="3">
                <v-select
                  v-model="unidadeMedidaId"
                  :items="unidadeOptions"
                  :rules="unidadeMedidaIdRules"
                  :loading="loadingUnidades"
                  item-title="title"
                  item-value="value"
                  no-data-text="Nenhuma unidade encontrada"
                  label="Unidade"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="3">
                <v-text-field
                  v-model="estoqueMinimo"
                  @update:model-value="onEstoqueMinimoInput"
                  label="Estoque minimo"
                  :rules="estoqueMinimoRules"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
                />
              </v-col>

              <v-col cols="12" md="3">
                <v-text-field
                  v-model="estoqueIdeal"
                  @update:model-value="onEstoqueIdealInput"
                  label="Estoque ideal"
                  :rules="estoqueIdealRules"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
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
      <v-card>
        <v-card-title class="dialog-title">Confirmar Exclusão</v-card-title>
        <v-card-text>
          Tem certeza que deseja remover este item?
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" color="primary" @click="cancelDeleteInsumo">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDeleteInsumo" @click="confirmDeleteInsumo">Remover</v-btn>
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
      <v-card-title class="table-title">Insumos cadastrados</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por nome"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-text-field
              v-model="filters.unidadeMedidaId"
              label="Filtrar por UnidadeId"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando insumos do backend...
        </v-alert>

        <div class="table-wrap desktop-only mt-4">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('nome')" class="sortable-col" role="button">Nome {{ sortIndicator('nome') }}</th>
                <th @click="setSort('unidadeMedidaId')" class="sortable-col" role="button">Unidade {{ sortIndicator('unidadeMedidaId') }}</th>
                <th @click="setSort('estoqueMinimo')" class="sortable-col" role="button">Estoque minimo {{ sortIndicator('estoqueMinimo') }}</th>
                <th @click="setSort('estoqueIdeal')" class="sortable-col" role="button">Estoque ideal {{ sortIndicator('estoqueIdeal') }}</th>
                <th @click="setSort('isActive')" class="sortable-col" role="button">Ativo {{ sortIndicator('isActive') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAndSortedInsumos" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.tenantId }}</td>
                <td>{{ item.codigo }}</td>
                <td>{{ item.nome || '-' }}</td>
                <td>{{ getUnidadeDescricao(item.unidadeMedidaId) }}</td>
                <td>{{ formatDecimalValue(item.estoqueMinimo) }}</td>
                <td>{{ formatDecimalValue(item.estoqueIdeal) }}</td>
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
                      aria-label="Editar insumo"
                      @click="editInsumo(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir insumo"
                      @click="openDeleteInsumoDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedInsumos.length">
                <td colspan="10" class="empty-cell">Nenhum insumo encontrado com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedInsumos" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ item.nome || `Insumo ${item.id}` }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Tenant:</strong> {{ item.tenantId }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>Unidade:</strong> {{ getUnidadeDescricao(item.unidadeMedidaId) }}</div>
                  <div class="mobile-line"><strong>Estoque minimo:</strong> {{ formatDecimalValue(item.estoqueMinimo) }}</div>
                  <div class="mobile-line"><strong>Estoque ideal:</strong> {{ formatDecimalValue(item.estoqueIdeal) }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isActive ? 'Ativo' : 'Inativo' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar insumo"
                      @click="editInsumo(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir insumo"
                      @click="openDeleteInsumoDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedInsumos.length">
              <v-alert type="info" variant="tonal">Nenhum insumo encontrado com os filtros atuais.</v-alert>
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

function toDecimal(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0

  const raw = clean(value)
  if (!raw) return 0

  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw

  const parsed = Number(normalized)
  return Number.isFinite(parsed) ? parsed : 0
}

function formatDecimalToPtBr(value) {
  const decimal = toDecimal(value)
  const [integerPart, decimalPart] = decimal.toFixed(2).split('.')
  const integerFormatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.')
  return `${integerFormatted},${decimalPart}`
}

function formatDecimalTyping(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (!digits) return ''

  const cents = digits.slice(-2).padStart(2, '0')
  const integerRaw = digits.slice(0, -2) || '0'
  const integerNormalized = integerRaw.replace(/^0+(?=\d)/, '') || '0'
  const integerFormatted = integerNormalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  return `${integerFormatted},${cents}`
}

export default {
  name: 'InsumosForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_INSUMOS)

    const form = ref(null)
    const valid = ref(false)
    const loading = ref(false)
    const loadingDeleteInsumo = ref(false)
    const loadingList = ref(false)
    const loadingUnidades = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteInsumoId = ref(null)
    const pendingDeleteInsumoTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const nome = ref('')
    const unidadeMedidaId = ref(null)
    const estoqueMinimo = ref('')
    const estoqueIdeal = ref('')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const editingId = ref(null)
    const insumos = ref([])
    const unidadesMedida = ref([])

    const filters = ref({
      termo: '',
      unidadeMedidaId: ''
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const formDialogTitle = computed(() => (editingId.value ? 'Editar insumo' : 'Novo insumo'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))

    const unidadeOptions = computed(() => unidadesMedida.value)
    const unidadeMap = computed(() => new Map(unidadeOptions.value.map((item) => [Number(item.value), item.title])))

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const nomeRules = [
      (v) => !!clean(v) || 'Nome e obrigatorio',
      (v) => clean(v).length >= 2 || 'Nome deve ter no minimo 2 caracteres'
    ]

    const unidadeMedidaIdRules = [
      (v) => Number(v) > 0 || 'Unidade de medida e obrigatoria'
    ]

    const estoqueMinimoRules = [
      (v) => !!clean(v) || 'Estoque minimo e obrigatorio',
      (v) => toDecimal(v) > 0 || 'Estoque minimo deve ser maior que zero',
      (v) => !clean(v) || !clean(estoqueIdeal.value) || toDecimal(v) < toDecimal(estoqueIdeal.value) || 'Estoque minimo deve ser menor que o estoque ideal'
    ]

    const estoqueIdealRules = [
      (v) => !!clean(v) || 'Estoque ideal e obrigatorio',
      (v) => toDecimal(v) > 0 || 'Estoque ideal deve ser maior que zero',
      (v) => !clean(v) || !clean(estoqueMinimo.value) || toDecimal(v) > toDecimal(estoqueMinimo.value) || 'Estoque ideal deve ser maior que o estoque minimo'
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
      const value = Number(item?.id ?? item?.Id ?? item?.unidadeMedidaId ?? item?.UnidadeMedidaId ?? item?.codigo ?? item?.Codigo ?? 0)
      const un = clean(item?.unMedida ?? item?.UnMedida ?? '')
      const desc = clean(item?.descricao ?? item?.Descricao ?? '')

      return {
        value,
        title: `${un || 'Unidade'}${desc ? ` - ${desc}` : ''}`
      }
    }

    function normalizeInsumo(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        nome: clean(item?.nome ?? item?.Nome ?? ''),
        unidadeMedidaId: Number(item?.unidadeMedidaId ?? item?.UnidadeMedidaId ?? 0),
        estoqueMinimo: toDecimal(item?.estoqueMinimo ?? item?.EstoqueMinimo ?? 0),
        estoqueIdeal: toDecimal(item?.estoqueIdeal ?? item?.EstoqueIdeal ?? 0),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    function getUnidadeDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return unidadeMap.value.get(key) || `Unidade ${key}`
    }

    async function fetchUnidadesMedida() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        unidadesMedida.value = []
        return
      }

      loadingUnidades.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/unidadesmedidas/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar as unidades de medida.', errorColor: 'warning' }
        )
        if (!result.ok) {
          unidadesMedida.value = []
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

        unidadesMedida.value = source
          .map(normalizeUnidade)
          .filter((item) => item.value > 0)
      } finally {
        loadingUnidades.value = false
      }
    }

    async function fetchInsumos() {
      if (!canRead.value) return

      loadingList.value = true
      try {
        const tenant = sessionTenantId.value

        if (!tenant) {
          insumos.value = []
          showSnackbar('Nao foi possivel identificar o TenantId para carregar insumos.', 'warning')
          return
        }

        const result = await requestApi(
          () => api.get(`/api/insumos/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os insumos do backend.' }
        )
        if (!result.ok) {
          insumos.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData?.insumos)
              ? responseData.insumos
              : Array.isArray(responseData?.Insumos)
                ? responseData.Insumos
                : []

        insumos.value = source.map(normalizeInsumo)
      } finally {
        loadingList.value = false
      }
    }

    async function handleSubmit() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar insumos.'
            : 'Voce nao tem permissao para salvar insumos.',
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
      const nomeSanitizado = clean(nome.value)
      const unidadeMedidaIdSanitizado = Number(unidadeMedidaId.value || 0)
      const estoqueMinimoInformado = !!clean(estoqueMinimo.value)
      const estoqueIdealInformado = !!clean(estoqueIdeal.value)
      const estoqueMinimoSanitizado = Number(toDecimal(estoqueMinimo.value).toFixed(2))
      const estoqueIdealSanitizado = Number(toDecimal(estoqueIdeal.value).toFixed(2))

      const hasRequiredFields = tenantIdSanitizado > 0
        && !!nomeSanitizado
        && unidadeMedidaIdSanitizado > 0
        && estoqueMinimoInformado
        && estoqueIdealInformado
        && estoqueMinimoSanitizado > 0
        && estoqueIdealSanitizado > 0
        && estoqueMinimoSanitizado < estoqueIdealSanitizado

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar o insumo.', 'warning')
        return
      }

      loading.value = true
      try {
        const nowIso = new Date().toISOString()
        const existingItem = editingId.value
          ? insumos.value.find((item) => item.id === editingId.value)
          : null

        const payload = {
          id: editingId.value || undefined,
          tenantId: tenantIdSanitizado,
          codigo: codigoSanitizado || existingItem?.codigo || 0,
          nome: nomeSanitizado,
          unidadeMedidaId: unidadeMedidaIdSanitizado,
          estoqueMinimo: estoqueMinimoSanitizado,
          estoqueIdeal: estoqueIdealSanitizado,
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
            () => api.put(`/api/insumos/tenant/${tenantIdSanitizado}/id/${endpointId}`, payload),
            {
              errorMessage: 'Nao foi possivel atualizar o insumo no backend.',
              showSuccess: true,
              successMessage: 'Insumo atualizado com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(`/api/insumos/tenant/${tenantIdSanitizado}/id/0`, payload),
            {
              errorMessage: 'Nao foi possivel salvar o insumo no backend.',
              showSuccess: true,
              successMessage: 'Insumo salvo com sucesso!'
            }
          )

        if (!saveResult.ok) return

        await fetchInsumos()
        emit('saved', payload)
        clearForm()
        isFormDialogOpen.value = false
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de salvar insumo.', 'error')
      } finally {
        loading.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      nome.value = ''
      unidadeMedidaId.value = null
      estoqueMinimo.value = ''
      estoqueIdeal.value = ''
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

    function onEstoqueMinimoInput(value) {
      estoqueMinimo.value = formatDecimalTyping(value)
    }

    function onEstoqueIdealInput(value) {
      estoqueIdeal.value = formatDecimalTyping(value)
    }

    function editInsumo(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar insumos.', 'warning')
        return
      }

      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      nome.value = item.nome
      unidadeMedidaId.value = item.unidadeMedidaId || null
      estoqueMinimo.value = formatDecimalToPtBr(item.estoqueMinimo || 0)
      estoqueIdeal.value = formatDecimalToPtBr(item.estoqueIdeal || 0)
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      isFormDialogOpen.value = true
    }

    function openDeleteInsumoDialog(insumoId, insumoTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir insumos.', 'warning')
        return
      }

      pendingDeleteInsumoId.value = Number(insumoId || 0)
      pendingDeleteInsumoTenantId.value = Number(insumoTenantId || sessionTenantId.value || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteInsumo() {
      isDeleteDialogOpen.value = false
      pendingDeleteInsumoId.value = null
      pendingDeleteInsumoTenantId.value = null
    }

    async function confirmDeleteInsumo() {
      const insumoId = Number(pendingDeleteInsumoId.value || 0)
      const insumoTenantId = Number(pendingDeleteInsumoTenantId.value || 0)

      if (!insumoId || !insumoTenantId) {
        showSnackbar('Nao foi possivel identificar os dados do insumo para exclusao.', 'warning')
        cancelDeleteInsumo()
        return
      }

      loadingDeleteInsumo.value = true
      try {
        await deleteInsumo(insumoId, insumoTenantId)
      } finally {
        cancelDeleteInsumo()
        loadingDeleteInsumo.value = false
      }
    }

    async function deleteInsumo(insumoId, insumoTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir insumos.', 'warning')
        return
      }

      const tenantIdForDelete = Number(insumoTenantId || sessionTenantId.value || 0)
      const insumoIdForDelete = Number(insumoId || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)

      if (!tenantIdForDelete || !insumoIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados do insumo para exclusao.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/insumos/tenant/${tenantIdForDelete}/id/${insumoIdForDelete}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir o insumo no backend.',
            showSuccess: true,
            successMessage: 'Insumo excluido com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchInsumos()
        if (editingId.value === insumoIdForDelete) clearForm()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao do insumo.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedInsumos = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()
      const unidadeFilter = Number(clean(filters.value.unidadeMedidaId) || 0)

      const filtered = insumos.value.filter((item) => {
        const containsTerm = !termoFilter || item.nome.toLowerCase().includes(termoFilter)
        const unidadeOk = !unidadeFilter || item.unidadeMedidaId === unidadeFilter

        return containsTerm && unidadeOk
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

        if (['id', 'tenantId', 'codigo', 'unidadeMedidaId', 'estoqueMinimo', 'estoqueIdeal'].includes(key)) {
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

    function formatDecimalValue(value) {
      return formatDecimalToPtBr(value || 0)
    }

    onMounted(async () => {
      clearForm()
      await fetchUnidadesMedida()
      await fetchInsumos()
    })

    return {
      form,
      valid,
      loading,
      loadingDeleteInsumo,
      loadingList,
      loadingUnidades,
      isDeleteDialogOpen,
      snackbar,
      codigo,
      nome,
      unidadeMedidaId,
      estoqueMinimo,
      estoqueIdeal,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      editingId,
      insumos,
      unidadeOptions,
      filters,
      canRead,
      canSave,
      canEdit,
      canDelete,
      canSubmitCurrentMode,
      isFormDialogOpen,
      formDialogTitle,
      submitButtonLabel,
      filteredAndSortedInsumos,
      codigoRules,
      nomeRules,
      unidadeMedidaIdRules,
      estoqueMinimoRules,
      estoqueIdealRules,
      onEstoqueMinimoInput,
      onEstoqueIdealInput,
      fetchInsumos,
      handleSubmit,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      openDeleteInsumoDialog,
      confirmDeleteInsumo,
      cancelDeleteInsumo,
      editInsumo,
      deleteInsumo,
      getUnidadeDescricao,
      setSort,
      sortIndicator,
      formatDate,
      formatDecimalValue
    }
  }
}
</script>

<style scoped>
.insumos-form-wrap {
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
