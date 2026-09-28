<template>
  <div class="insumos-fornecedores-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de insumos do fornecedor.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Novo item
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchInsumosFornecedores"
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

              <v-col cols="12" md="9">
                <v-select
                  v-model="fornecedorId"
                  @update:model-value="onFormFornecedorChanged"
                  :items="fornecedorFormOptions"
                  :rules="fornecedorIdRules"
                  :loading="loadingFornecedores"
                  item-title="title"
                  item-value="value"
                  label="Fornecedor"
                  no-data-text="Nenhum fornecedor encontrado"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-select
                  v-model="insumoId"
                  @update:model-value="onFormInsumoChanged"
                  :items="insumoOptions"
                  :rules="insumoIdRules"
                  :loading="loadingInsumos"
                  item-title="title"
                  item-value="value"
                  label="Insumo"
                  no-data-text="Nenhum insumo encontrado"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="3">
                <v-text-field
                  :model-value="selectedInsumoUnidade"
                  label="Unidade de medida"
                  density="comfortable"
                  variant="outlined"
                  readonly
                />
              </v-col>

              <v-col cols="12" md="3">
                <v-text-field
                  v-model="custo"
                  @update:model-value="onCustoInput"
                  label="Custo"
                  :rules="custoRules"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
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
      <v-card>
        <v-card-title class="dialog-title">Confirmar Exclusão</v-card-title>
        <v-card-text>
          Tem certeza que deseja remover este item?
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" color="primary" @click="cancelDeleteItem">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDelete" @click="confirmDeleteItem">Remover</v-btn>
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
      <v-card-title class="table-title">Insumos do fornecedor</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="6">
            <v-select
              v-model="filters.fornecedorId"
              @update:model-value="onFilterFornecedorChanged"
              :items="fornecedorFilterOptions"
              :loading="loadingFornecedores"
              item-title="title"
              item-value="value"
              label="Fornecedor para listar"
              no-data-text="Nenhum fornecedor encontrado"
              density="comfortable"
              variant="outlined"
              hide-details
              clearable
            />
          </v-col>

          <v-col cols="12" md="6">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por nome do insumo"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando itens do backend...
        </v-alert>

        <v-alert v-else-if="!Number(filters.fornecedorId || 0)" type="info" variant="tonal" class="mt-4">
          Selecione um fornecedor para carregar a lista.
        </v-alert>

        <div class="table-wrap desktop-only mt-4" v-if="Number(filters.fornecedorId || 0)">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('fornecedorId')" class="sortable-col" role="button">Fornecedor {{ sortIndicator('fornecedorId') }}</th>
                <th @click="setSort('insumoId')" class="sortable-col" role="button">Insumo {{ sortIndicator('insumoId') }}</th>
                <th @click="setSort('unidadeMedida')" class="sortable-col" role="button">Unidade {{ sortIndicator('unidadeMedida') }}</th>
                <th @click="setSort('custo')" class="sortable-col" role="button">Custo {{ sortIndicator('custo') }}</th>
                <th @click="setSort('isActive')" class="sortable-col" role="button">Ativo {{ sortIndicator('isActive') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAndSortedItems" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.tenantId }}</td>
                <td>{{ item.codigo }}</td>
                <td>{{ getFornecedorDescricao(item.fornecedorId) }}</td>
                <td>{{ getInsumoDescricao(item.insumoId) }}</td>
                <td>{{ getInsumoUnidadeDescricao(item.insumoId) }}</td>
                <td>{{ formatCurrency(item.custo) }}</td>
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
                      aria-label="Editar item"
                      @click="editItem(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir item"
                      @click="openDeleteDialog(item.id, item.tenantId, item.fornecedorId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedItems.length">
                <td colspan="10" class="empty-cell">Nenhum item encontrado com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4" v-if="Number(filters.fornecedorId || 0)">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedItems" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ getInsumoDescricao(item.insumoId) }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>Fornecedor:</strong> {{ getFornecedorDescricao(item.fornecedorId) }}</div>
                  <div class="mobile-line"><strong>Insumo:</strong> {{ getInsumoDescricao(item.insumoId) }}</div>
                  <div class="mobile-line"><strong>Unidade:</strong> {{ getInsumoUnidadeDescricao(item.insumoId) }}</div>
                  <div class="mobile-line"><strong>Custo:</strong> {{ formatCurrency(item.custo) }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isActive ? 'Ativo' : 'Inativo' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar item"
                      @click="editItem(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir item"
                      @click="openDeleteDialog(item.id, item.tenantId, item.fornecedorId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedItems.length">
              <v-alert type="info" variant="tonal">Nenhum item encontrado com os filtros atuais.</v-alert>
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

function formatCustoTyping(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (!digits) return ''

  const cents = digits.slice(-2).padStart(2, '0')
  const integerRaw = digits.slice(0, -2) || '0'
  const integerNormalized = integerRaw.replace(/^0+(?=\d)/, '') || '0'
  const integerFormatted = integerNormalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  return `${integerFormatted},${cents}`
}

function toIntId(value) {
  if (value === null || value === undefined || value === '') return 0

  if (typeof value === 'object') {
    const nested = value?.value ?? value?.id ?? value?.Id ?? null
    return toIntId(nested)
  }

  const parsed = Number.parseInt(String(value).trim(), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
}

export default {
  name: 'InsumosFornecedoresForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_INSUMOS_FORNECEDOR)

    const form = ref(null)
    const valid = ref(false)
    const loading = ref(false)
    const loadingDelete = ref(false)
    const loadingList = ref(false)
    const loadingFornecedores = ref(false)
    const loadingInsumos = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteId = ref(null)
    const pendingDeleteTenantId = ref(null)
    const pendingDeleteFornecedorId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const fornecedorId = ref(null)
    const insumoId = ref(null)
    const custo = ref('')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const editingId = ref(null)
    const items = ref([])
    const fornecedores = ref([])
    const insumos = ref([])
    const unidadesMedida = ref([])

    const filters = ref({
      fornecedorId: null,
      termo: ''
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const formDialogTitle = computed(() => (editingId.value ? 'Editar item' : 'Novo item'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))

    const fornecedorFormOptions = computed(() => (editingId.value
      ? fornecedores.value
      : fornecedores.value.filter((item) => item.isActive)))
    const fornecedorFilterOptions = computed(() => fornecedores.value.filter((item) => item.isActive))
    const insumoOptions = computed(() => (editingId.value
      ? insumos.value
      : insumos.value.filter((item) => item.isActive)))

    const fornecedorMap = computed(() => new Map(fornecedores.value.map((item) => [Number(item.value), item.title])))
    const insumoMap = computed(() => new Map(insumos.value.map((item) => [Number(item.value), item.title])))
    const unidadeMap = computed(() => new Map(unidadesMedida.value.map((item) => [Number(item.value), item.title])))
    const selectedInsumoUnidade = computed(() => getInsumoUnidadeDescricao(insumoId.value))

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const fornecedorIdRules = [
      (v) => toIntId(v) > 0 || 'Fornecedor e obrigatorio'
    ]

    const insumoIdRules = [
      (v) => toIntId(v) > 0 || 'Insumo e obrigatorio'
    ]

    const custoRules = [
      (v) => String(v ?? '').trim().length > 0 || 'Custo e obrigatorio',
      (v) => toDecimal(v) >= 0 || 'Custo deve ser maior ou igual a zero'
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

    function normalizeFornecedor(item) {
      const value = Number(item?.id ?? item?.Id ?? 0)
      const codigoValue = Number(item?.codigo ?? item?.Codigo ?? 0)
      const nomeFantasia = clean(item?.nomeFantasia ?? item?.NomeFantasia ?? '')
      const razaoSocial = clean(item?.razaoSocial ?? item?.RazaoSocial ?? '')
      const isActive = toBoolean(item?.isActive ?? item?.IsActive ?? true)

      return {
        value,
        isActive,
        title: `${nomeFantasia || razaoSocial || 'Fornecedor'}${codigoValue ? ` (Codigo ${codigoValue})` : ''}`
      }
    }

    function normalizeInsumo(item) {
      const value = Number(item?.id ?? item?.Id ?? 0)
      const codigoValue = Number(item?.codigo ?? item?.Codigo ?? 0)
      const nome = clean(item?.nome ?? item?.Nome ?? '')
      const isActive = toBoolean(item?.isActive ?? item?.IsActive ?? true)
      const unidadeMedidaId = Number(item?.unidadeMedidaId ?? item?.UnidadeMedidaId ?? 0)

      return {
        value,
        unidadeMedidaId,
        isActive,
        title: `${nome || 'Insumo'}${codigoValue ? ` (Codigo ${codigoValue})` : ''}`
      }
    }

    function normalizeUnidade(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.unidadeMedidaId ?? item?.UnidadeMedidaId ?? item?.codigo ?? item?.Codigo ?? 0)
      const un = clean(item?.unMedida ?? item?.UnMedida ?? '')
      const desc = clean(item?.descricao ?? item?.Descricao ?? '')

      return {
        value,
        title: `${un || 'Unidade'}${desc ? ` - ${desc}` : ''}`
      }
    }

    function normalizeItem(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        insumoId: Number(item?.insumoId ?? item?.InsumoId ?? 0),
        fornecedorId: Number(item?.fornecedorId ?? item?.FornecedorId ?? 0),
        custo: toDecimal(item?.custo ?? item?.Custo ?? 0),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        deletedAt: item?.deletedAt ?? item?.DeletedAt ?? null,
        deletedBy: toNullableInt(item?.deletedBy ?? item?.DeletedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    function getFornecedorDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return fornecedorMap.value.get(key) || `Fornecedor ${key}`
    }

    function getInsumoDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return insumoMap.value.get(key) || `Insumo ${key}`
    }

    function getUnidadeDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return unidadeMap.value.get(key) || `Unidade ${key}`
    }

    function getInsumoUnidadeDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'

      const insumo = insumos.value.find((item) => Number(item.value) === key)
      if (!insumo) return '-'

      return getUnidadeDescricao(insumo.unidadeMedidaId)
    }

    async function fetchFornecedores() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        fornecedores.value = []
        return
      }

      loadingFornecedores.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/fornecedores/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os fornecedores.', errorColor: 'warning' }
        )
        if (!result.ok) {
          fornecedores.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData?.fornecedores)
              ? responseData.fornecedores
              : Array.isArray(responseData?.Fornecedores)
                ? responseData.Fornecedores
                : []

        fornecedores.value = source
          .map(normalizeFornecedor)
          .filter((item) => item.value > 0)
      } finally {
        loadingFornecedores.value = false
      }
    }

    async function fetchInsumos() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        insumos.value = []
        return
      }

      loadingInsumos.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/insumos/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os insumos.', errorColor: 'warning' }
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

        insumos.value = source
          .map(normalizeInsumo)
          .filter((item) => item.value > 0)
      } finally {
        loadingInsumos.value = false
      }
    }

    async function fetchUnidadesMedida() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        unidadesMedida.value = []
        return
      }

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
      } catch (error) {
        console.error(error)
        unidadesMedida.value = []
      }
    }

    async function fetchInsumosFornecedores() {
      if (!canRead.value) return

      const tenant = sessionTenantId.value
      const fornecedor = toIntId(filters.value.fornecedorId)

      if (!tenant) {
        items.value = []
        showSnackbar('Nao foi possivel identificar o TenantId para carregar os itens.', 'warning')
        return
      }

      if (!fornecedor) {
        items.value = []
        return
      }

      loadingList.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/insumosfornecedores/tenant/${tenant}/fornecedor/${fornecedor}`),
          { errorMessage: 'Nao foi possivel carregar os itens do fornecedor.' }
        )
        if (!result.ok) {
          items.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData?.insumosFornecedores)
              ? responseData.insumosFornecedores
              : Array.isArray(responseData?.InsumosFornecedores)
                ? responseData.InsumosFornecedores
                : []

        items.value = source.map(normalizeItem)
      } finally {
        loadingList.value = false
      }
    }

    async function handleSubmit() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar itens.'
            : 'Voce nao tem permissao para salvar itens.',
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
      const fornecedorIdSanitizado = toIntId(fornecedorId.value)
      const insumoIdSanitizado = toIntId(insumoId.value)
      const custoSanitizado = Number(toDecimal(custo.value).toFixed(2))

      const hasRequiredFields = tenantIdSanitizado > 0
        && fornecedorIdSanitizado > 0
        && insumoIdSanitizado > 0
        && custoSanitizado >= 0

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar o item.', 'warning')
        return
      }

      loading.value = true
      try {
        const endpointId = Number(editingId.value || 0)
        const existingItem = editingId.value
          ? items.value.find((item) => item.id === editingId.value)
          : null

        const payloadBase = {
          Id: endpointId,
          TenantId: tenantIdSanitizado,
          Codigo: codigoSanitizado || existingItem?.codigo || 0,
          InsumoId: insumoIdSanitizado,
          FornecedorId: fornecedorIdSanitizado,
          Custo: custoSanitizado,
          IsActive: isActive.value,
          Deleted: existingItem?.deleted ?? false
        }

        const payload = editingId.value
          ? {
            ...payloadBase,
            CreatedBy: existingItem?.createdBy ?? null,
            UpdatedBy: sessionUserId.value || null,
            DeletedBy: existingItem?.deletedBy ?? null,
            CreatedAt: null,
            UpdatedAt: null,
            DeletedAt: existingItem?.deletedAt ?? null
          }
          : {
            ...payloadBase,
            CreatedBy: sessionUserId.value || null,
            UpdatedBy: null,
            DeletedBy: null,
            CreatedAt: null,
            UpdatedAt: null,
            DeletedAt: null
          }

        const saveResult = editingId.value
          ? await requestApi(
            () => api.put(
              `/api/insumosfornecedores/tenant/${tenantIdSanitizado}/id/${endpointId}/fornecedor/${fornecedorIdSanitizado}`,
              payload
            ),
            {
              errorMessage: 'Nao foi possivel atualizar o item no backend.',
              showSuccess: true,
              successMessage: 'Item atualizado com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(
              `/api/insumosfornecedores/tenant/${tenantIdSanitizado}/id/0/fornecedor/${fornecedorIdSanitizado}`,
              payload
            ),
            {
              errorMessage: 'Nao foi possivel salvar o item no backend.',
              showSuccess: true,
              successMessage: 'Item salvo com sucesso!'
            }
          )

        if (!saveResult.ok) return

        filters.value.fornecedorId = fornecedorIdSanitizado
        await fetchInsumosFornecedores()
        emit('saved', payload)
        clearForm()
        isFormDialogOpen.value = false
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de salvar item.', 'error')
      } finally {
        loading.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      fornecedorId.value = null
      insumoId.value = null
      custo.value = ''
      createdAt.value = null
      createdBy.value = ''
      updatedAt.value = null
      updatedBy.value = ''
      isActive.value = true
      editingId.value = null
      if (form.value) form.value.resetValidation()
    }

    function onFilterFornecedorChanged(value) {
      const fornecedorSanitizado = toIntId(value)
      filters.value.fornecedorId = fornecedorSanitizado || null

      if (!fornecedorSanitizado) {
        items.value = []
        return
      }

      fetchInsumosFornecedores()
    }

    function onFormFornecedorChanged(value) {
      const fornecedorSanitizado = toIntId(value)
      fornecedorId.value = fornecedorSanitizado || null
    }

    function onFormInsumoChanged(value) {
      const insumoSanitizado = toIntId(value)
      insumoId.value = insumoSanitizado || null
    }

    function onCustoInput(value) {
      custo.value = formatCustoTyping(value)
    }

    function closeFormDialog() {
      isFormDialogOpen.value = false
      clearForm()
    }

    function openCreateDialog() {
      if (!canSave.value) return
      clearForm()

      const filtroFornecedor = toIntId(filters.value.fornecedorId)
      if (filtroFornecedor) {
        fornecedorId.value = filtroFornecedor
      }

      isFormDialogOpen.value = true
    }

    function editItem(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar itens.', 'warning')
        return
      }

      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      fornecedorId.value = item.fornecedorId || null
      insumoId.value = item.insumoId || null
      custo.value = formatDecimalToPtBr(item.custo || 0)
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      isFormDialogOpen.value = true
    }

    function openDeleteDialog(itemId, itemTenantId, itemFornecedorId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir itens.', 'warning')
        return
      }

      pendingDeleteId.value = Number(itemId || 0)
      pendingDeleteTenantId.value = Number(itemTenantId || sessionTenantId.value || 0)
      pendingDeleteFornecedorId.value = Number(itemFornecedorId || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteItem() {
      isDeleteDialogOpen.value = false
      pendingDeleteId.value = null
      pendingDeleteTenantId.value = null
      pendingDeleteFornecedorId.value = null
    }

    async function confirmDeleteItem() {
      const itemId = Number(pendingDeleteId.value || 0)
      const itemTenantId = Number(pendingDeleteTenantId.value || 0)
      const itemFornecedorId = Number(pendingDeleteFornecedorId.value || 0)

      if (!itemId || !itemTenantId || !itemFornecedorId) {
        showSnackbar('Nao foi possivel identificar os dados para exclusao.', 'warning')
        cancelDeleteItem()
        return
      }

      loadingDelete.value = true
      try {
        await deleteItem(itemId, itemTenantId, itemFornecedorId)
      } finally {
        cancelDeleteItem()
        loadingDelete.value = false
      }
    }

    async function deleteItem(itemId, itemTenantId, itemFornecedorId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir itens.', 'warning')
        return
      }

      const tenantIdForDelete = Number(itemTenantId || sessionTenantId.value || 0)
      const itemIdForDelete = Number(itemId || 0)
      const fornecedorIdForDelete = Number(itemFornecedorId || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)

      if (!tenantIdForDelete || !itemIdForDelete || !fornecedorIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados para exclusao.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/insumosfornecedores/tenant/${tenantIdForDelete}/id/${itemIdForDelete}/fornecedor/${fornecedorIdForDelete}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir o item no backend.',
            showSuccess: true,
            successMessage: 'Item excluido com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchInsumosFornecedores()
        if (editingId.value === itemIdForDelete) clearForm()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao do item.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedItems = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()

      const filtered = items.value.filter((item) => {
        const insumoLabel = getInsumoDescricao(item.insumoId).toLowerCase()
        return !termoFilter || insumoLabel.includes(termoFilter)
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

        if (key === 'unidadeMedida') {
          return getInsumoUnidadeDescricao(a.insumoId)
            .localeCompare(getInsumoUnidadeDescricao(b.insumoId), 'pt-BR') * dir
        }

        if (['id', 'tenantId', 'codigo', 'fornecedorId', 'insumoId', 'custo'].includes(key)) {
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

    function formatCurrency(value) {
      return Number(value || 0).toLocaleString('pt-BR', {
        style: 'currency',
        currency: 'BRL'
      })
    }

    onMounted(async () => {
      clearForm()
      await fetchFornecedores()
      await fetchUnidadesMedida()
      await fetchInsumos()
    })

    return {
      form,
      valid,
      loading,
      loadingDelete,
      loadingList,
      loadingFornecedores,
      loadingInsumos,
      isDeleteDialogOpen,
      snackbar,
      codigo,
      fornecedorId,
      insumoId,
      custo,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      editingId,
      items,
      fornecedorFormOptions,
      fornecedorFilterOptions,
      insumoOptions,
      selectedInsumoUnidade,
      filters,
      onFilterFornecedorChanged,
      onFormFornecedorChanged,
      onFormInsumoChanged,
      onCustoInput,
      canRead,
      canSave,
      canEdit,
      canDelete,
      canSubmitCurrentMode,
      isFormDialogOpen,
      formDialogTitle,
      submitButtonLabel,
      filteredAndSortedItems,
      codigoRules,
      fornecedorIdRules,
      insumoIdRules,
      custoRules,
      fetchInsumosFornecedores,
      handleSubmit,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      openDeleteDialog,
      confirmDeleteItem,
      cancelDeleteItem,
      editItem,
      deleteItem,
      getFornecedorDescricao,
      getInsumoDescricao,
      getInsumoUnidadeDescricao,
      setSort,
      sortIndicator,
      formatDate,
      formatCurrency
    }
  }
}
</script>

<style scoped>
.insumos-fornecedores-form-wrap {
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
