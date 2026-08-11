<template>
  <div class="estoques-filiais-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de estoque.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Novo item de estoque
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchEstoquesFiliais"
      >
        Atualizar lista
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="980" persistent>
      <v-card>
        <v-card-title class="dialog-title">{{ formDialogTitle }}</v-card-title>
        <v-card-text>
          <v-form ref="form" v-model="valid" lazy-validation>
            <v-row>
              <v-col cols="12" class="d-flex justify-end">
                <v-switch
                  v-model="isActive"
                  :label="isActive ? 'Ativo' : 'Inativo'"
                  color="primary"
                  inset
                  hide-details
                />
              </v-col>

              <v-col cols="12" sm="6" md="3">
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

              <v-col cols="12" class="py-0"></v-col>

              <v-col cols="12" md="4">
                <v-select
                  v-model="formFornecedorId"
                  @update:model-value="onFormFornecedorChanged"
                  :items="formFornecedorOptions"
                  :rules="formFornecedorRules"
                  :loading="loadingFornecedores"
                  item-title="title"
                  item-value="value"
                  label="Fornecedor (filtro)"
                  no-data-text="Nenhum fornecedor encontrado"
                  density="comfortable"
                  variant="outlined"
                  clearable
                />
              </v-col>

              <v-col v-if="!isEditing" cols="12" md="4">
                <v-select
                  v-model="insumoId"
                  @update:model-value="onFormInsumoChanged"
                  :items="insumoFieldOptions"
                  :rules="insumoIdRules"
                  :loading="loadingInsumos"
                  :disabled="!isFornecedorSelected"
                  item-title="title"
                  item-value="value"
                  label="Insumo"
                  no-data-text="Selecione um fornecedor para listar os insumos"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col v-else cols="12" md="4">
                <v-text-field
                  :model-value="getInsumoDescricao(insumoId)"
                  label="Insumo"
                  density="comfortable"
                  variant="outlined"
                  readonly
                  hint="Insumo fixo do registro em edicao"
                  persistent-hint
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  :model-value="formatCurrency(displayedCustoUnitario)"
                  label="Custo unitario"
                  density="comfortable"
                  variant="outlined"
                  readonly
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="quantidadeAtual"
                  @update:model-value="onQuantidadeAtualInput"
                  label="Quantidade atual"
                  :rules="quantidadeAtualRules"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="estoqueMinimo"
                  @update:model-value="onEstoqueMinimoInput"
                  label="Estoque minimo"
                  :rules="estoqueMinimoRules"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="estoqueIdeal"
                  @update:model-value="onEstoqueIdealInput"
                  label="Estoque ideal"
                  :rules="estoqueIdealRules"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12">
                <div class="custo-card">
                  <div class="custo-label">Custo medio (visual)</div>
                  <div class="custo-value">{{ formatCurrency(displayedCustoMedio) }}</div>
                  <div class="custo-label mt-3">Custo total (visual)</div>
                  <div class="custo-value">{{ formatCurrency(displayedCustoTotal) }}</div>
                  <div class="custo-helper">
                    {{ custoMedioHelperText }}
                  </div>
                </div>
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

              <v-btn variant="text" color="primary" @click.stop="closeFormDialog">
                Fechar
              </v-btn>
            </div>
          </v-form>
        </v-card-text>
      </v-card>
    </v-dialog>

    <v-dialog v-model="isDeleteDialogOpen" max-width="460">
      <v-card>
        <v-card-title class="dialog-title">Confirmar Exclusao</v-card-title>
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
      <v-card-title class="table-title">Estoque por filial</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="4">
            <v-select
              v-model="filters.filialId"
              @update:model-value="onFilterFilialChanged"
              :items="filialOptions"
              :loading="loadingFiliais"
              :disabled="!canViewOtherFiliais"
              item-title="title"
              item-value="value"
              label="Filial para listar"
              no-data-text="Nenhuma filial encontrada"
              density="comfortable"
              variant="outlined"
              hide-details
              :clearable="canViewOtherFiliais"
            />
          </v-col>

          <v-col cols="12" md="4">
            <v-select
              v-model="filters.insumoId"
              @update:model-value="onFilterInsumoChanged"
              :items="insumoOptions"
              :loading="loadingInsumos"
              item-title="title"
              item-value="value"
              label="Filtrar por insumo"
              no-data-text="Nenhum insumo encontrado"
              density="comfortable"
              variant="outlined"
              hide-details
              clearable
            />
          </v-col>

          <v-col cols="12" md="4">
            <v-select
              v-model="filters.estoqueStatusId"
              @update:model-value="onFilterStatusChanged"
              :items="estoqueStatusOptions"
              :loading="loadingStatus"
              item-title="title"
              item-value="value"
              label="Filtrar por status"
              no-data-text="Nenhum status encontrado"
              density="comfortable"
              variant="outlined"
              hide-details
              clearable
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando estoque do backend...
        </v-alert>

        <v-alert v-else-if="!toIntId(filters.filialId)" type="info" variant="tonal" class="mt-4">
          Selecione uma filial para carregar a lista.
        </v-alert>

        <div class="table-wrap desktop-only mt-4" v-if="toIntId(filters.filialId)">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('insumoId')" class="sortable-col insumo-col" role="button">Insumo {{ sortIndicator('insumoId') }}</th>
                <th @click="setSort('quantidadeAtual')" class="sortable-col" role="button">Qtd atual {{ sortIndicator('quantidadeAtual') }}</th>
                <th @click="setSort('custoTotal')" class="sortable-col" role="button">Custo total {{ sortIndicator('custoTotal') }}</th>
                <th @click="setSort('custoMedio')" class="sortable-col" role="button">Custo medio {{ sortIndicator('custoMedio') }}</th>
                <th @click="setSort('estoqueMinimo')" class="sortable-col" role="button">Estoque min {{ sortIndicator('estoqueMinimo') }}</th>
                <th @click="setSort('estoqueIdeal')" class="sortable-col" role="button">Estoque ideal {{ sortIndicator('estoqueIdeal') }}</th>
                <th @click="setSort('estoqueStatusId')" class="sortable-col" role="button">Status {{ sortIndicator('estoqueStatusId') }}</th>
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
                <td class="insumo-col">{{ getInsumoDescricao(item.insumoId) }}</td>
                <td>{{ formatNumber(item.quantidadeAtual) }}</td>
                <td>{{ formatCurrency(item.custoTotal) }}</td>
                <td>{{ formatCurrency(item.custoMedio) }}</td>
                <td>{{ formatNumber(item.estoqueMinimo) }}</td>
                <td>{{ formatNumber(item.estoqueIdeal) }}</td>
                <td>
                  <v-chip size="small" :color="getEstoqueStatusColor(item.estoqueStatusId)" variant="tonal">
                    {{ getEstoqueStatusLabel(item.estoqueStatusId) }}
                  </v-chip>
                </td>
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
                      @click="openDeleteDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedItems.length">
                <td colspan="13" class="empty-cell">Nenhum item encontrado com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4" v-if="toIntId(filters.filialId)">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedItems" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ getInsumoDescricao(item.insumoId) }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>Insumo:</strong> {{ getInsumoDescricao(item.insumoId) }}</div>
                  <div class="mobile-line"><strong>Qtd atual:</strong> {{ formatNumber(item.quantidadeAtual) }}</div>
                  <div class="mobile-line"><strong>Custo total:</strong> {{ formatCurrency(item.custoTotal) }}</div>
                  <div class="mobile-line"><strong>Custo medio:</strong> {{ formatCurrency(item.custoMedio) }}</div>
                  <div class="mobile-line"><strong>Estoque min:</strong> {{ formatNumber(item.estoqueMinimo) }}</div>
                  <div class="mobile-line"><strong>Estoque ideal:</strong> {{ formatNumber(item.estoqueIdeal) }}</div>
                  <div class="mobile-line"><strong>Status estoque:</strong> {{ getEstoqueStatusLabel(item.estoqueStatusId) }}</div>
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
                      @click="openDeleteDialog(item.id, item.tenantId)"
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
import { clean, SCREEN_KEYS, ensureApiSuccess } from '@/helpers'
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

function toIntId(value) {
  if (value === null || value === undefined || value === '') return 0

  if (typeof value === 'object') {
    const nested = value?.value ?? value?.id ?? value?.Id ?? null
    return toIntId(nested)
  }

  const parsed = Number.parseInt(String(value).trim(), 10)
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0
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
  name: 'EstoquesFiliaisForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_ESTOQUE)

    const form = ref(null)
    const valid = ref(false)
    const loading = ref(false)
    const loadingDelete = ref(false)
    const loadingList = ref(false)
    const loadingFiliais = ref(false)
    const loadingFornecedores = ref(false)
    const loadingInsumos = ref(false)
    const loadingStatus = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteId = ref(null)
    const pendingDeleteTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const filialId = ref(null)
    const formFornecedorId = ref(null)
    const insumoId = ref(null)
    const quantidadeAtual = ref('')
    const custoMedioEndpoint = ref(0)
    const estoqueMinimo = ref('')
    const estoqueIdeal = ref('')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const editingId = ref(null)
    const items = ref([])
    const filiais = ref([])
    const fornecedores = ref([])
    const insumos = ref([])
    const insumoFornecedorLinks = ref([])
    const estoqueStatus = ref([])

    const filters = ref({
      filialId: null,
      insumoId: null,
      estoqueStatusId: null
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const loggedUserFilialId = computed(() => toIntId(
      auth.user?.filialId
      ?? auth.user?.FilialId
      ?? auth.user?.filial?.id
      ?? auth.user?.filial?.Id
      ?? auth.user?.Filial?.id
      ?? auth.user?.Filial?.Id
    ))
    const canViewOtherFiliais = computed(() => toBoolean(
      auth.user?.verOutrasFiliais
      ?? auth.user?.VerOutrasFiliais
      ?? auth.user?.ver_outras_filiais
      ?? false
    ))

    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const isEditing = computed(() => !!editingId.value)
    const formDialogTitle = computed(() => (editingId.value ? 'Editar item de estoque' : 'Novo item de estoque'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))
    const isFornecedorSelected = computed(() => toIntId(formFornecedorId.value) > 0)

    const filialOptions = computed(() => filiais.value)
    const fornecedorOptions = computed(() => fornecedores.value.filter((item) => item.isActive))
    const estoqueStatusOptions = computed(() => {
      if (estoqueStatus.value.length) return estoqueStatus.value

      return [
        { value: 1, title: 'Ideal' },
        { value: 2, title: 'Atencao' },
        { value: 3, title: 'Critico' }
      ]
    })
    const formFornecedorOptions = computed(() => {
      if (!isEditing.value) return fornecedorOptions.value

      const insumoEditingId = toIntId(insumoId.value) || toIntId(editingOriginalItem.value?.insumoId)
      if (!insumoEditingId) return []

      const allowedFornecedorIds = new Set(
        insumoFornecedorLinks.value
          .filter((item) => item.insumoId === insumoEditingId)
          .map((item) => item.fornecedorId)
      )

      return fornecedores.value.filter((item) => allowedFornecedorIds.has(Number(item.value)))
    })
    const allInsumoOptions = computed(() => insumos.value)
    const insumoOptions = computed(() => (isEditing.value
      ? allInsumoOptions.value
      : allInsumoOptions.value.filter((item) => item.isActive)))

    const filteredFormInsumoOptions = computed(() => {
      const fornecedorFilter = toIntId(formFornecedorId.value)
      if (!fornecedorFilter) return []

      const allowedInsumos = new Set(
        insumoFornecedorLinks.value
          .filter((item) => {
            if (item.fornecedorId !== fornecedorFilter) return false
            if (!isEditing.value && !item.isActive) return false
            return true
          })
          .map((item) => item.insumoId)
      )

      return insumoOptions.value.filter((item) => allowedInsumos.has(Number(item.value)))
    })

    const insumoFieldOptions = computed(() => filteredFormInsumoOptions.value)

    const filialMap = computed(() => new Map(filialOptions.value.map((item) => [Number(item.value), item.title])))
    const fornecedorMap = computed(() => new Map(fornecedorOptions.value.map((item) => [Number(item.value), item.title])))
    const insumoMap = computed(() => new Map(allInsumoOptions.value.map((item) => [Number(item.value), item.title])))
    const editingOriginalItem = computed(() => {
      if (!editingId.value) return null
      return items.value.find((item) => item.id === editingId.value) || null
    })

    const selectedFornecedorInsumoLink = computed(() => {
      if (!isEditing.value) return null

      const fornecedor = toIntId(formFornecedorId.value)
      const insumo = toIntId(insumoId.value) || toIntId(editingOriginalItem.value?.insumoId)
      if (!fornecedor || !insumo) return null

      return insumoFornecedorLinks.value.find((item) => {
        return item.fornecedorId === fornecedor && item.insumoId === insumo
      }) || null
    })

    const isEditingInsumoFornecedorInactive = computed(() => {
      return isEditing.value
        && !!selectedFornecedorInsumoLink.value
        && !selectedFornecedorInsumoLink.value.isActive
    })

    const currentInsumoUnitCost = computed(() => {
      const insumo = toIntId(insumoId.value)
      if (!insumo) return 0

      const fornecedor = toIntId(formFornecedorId.value)
      if (isEditing.value && !fornecedor) return 0

      const links = insumoFornecedorLinks.value.filter((item) => {
        if (item.insumoId !== insumo) return false
        return !fornecedor || item.fornecedorId === fornecedor
      })

      if (!links.length) return 0

      const total = links.reduce((sum, item) => sum + Number(item.custo || 0), 0)
      return total / links.length
    })

    const calculatedCustoMedio = computed(() => {
      if (!isEditing.value) {
        return Number(toDecimal(currentInsumoUnitCost.value).toFixed(2))
      }

      const original = editingOriginalItem.value
      const quantidadeAnterior = toDecimal(original?.quantidadeAtual ?? 0)
      const custoMedioAnterior = toDecimal(original?.custoMedio ?? custoMedioEndpoint.value ?? 0)
      const quantidadeNova = toDecimal(quantidadeAtual.value)

      if (quantidadeNova <= 0) return 0

      if (quantidadeNova <= quantidadeAnterior) {
        return Number(custoMedioAnterior.toFixed(2))
      }

      return Number(custoMedioAnterior.toFixed(2))
    })

    const displayedCustoMedio = computed(() => {
      return calculatedCustoMedio.value
    })

    const displayedCustoUnitario = computed(() => {
      return Number(toDecimal(currentInsumoUnitCost.value).toFixed(2))
    })

    const displayedCustoTotal = computed(() => {
      if (isEditing.value) {
        const totalDoRegistro = toDecimal(
          editingOriginalItem.value?.custoTotal
          ?? (toDecimal(editingOriginalItem.value?.quantidadeAtual ?? 0) * toDecimal(editingOriginalItem.value?.custoMedio ?? 0))
        )
        return Number(totalDoRegistro.toFixed(2))
      }

      const quantidade = toDecimal(quantidadeAtual.value)
      return Number((quantidade * displayedCustoUnitario.value).toFixed(2))
    })

    const custoMedioHelperText = computed(() => {
      if (!isEditing.value) {
        return `Custo do insumo selecionado: ${formatCurrency(currentInsumoUnitCost.value)}`
      }

      if (!toIntId(formFornecedorId.value)) {
        return 'Selecione o fornecedor da entrada para calcular o custo corretamente'
      }

      const original = editingOriginalItem.value
      const quantidadeAnterior = toDecimal(original?.quantidadeAtual ?? 0)
      const quantidadeNova = toDecimal(quantidadeAtual.value)

      return 'Sem entrada de lote: custo medio mantido'
    })

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const filialIdRules = [
      (v) => toIntId(v) > 0 || 'Filial e obrigatoria'
    ]

    const insumoIdRules = [
      () => isFornecedorSelected.value || 'Selecione um fornecedor antes de escolher o insumo',
      (v) => toIntId(v) > 0 || 'Insumo e obrigatorio'
    ]

    const formFornecedorRules = [
      (v) => !isEditing.value || toIntId(v) > 0 || 'Fornecedor e obrigatorio na edicao'
    ]

    const quantidadeAtualRules = [
      (v) => String(v ?? '').trim().length > 0 || 'Quantidade atual e obrigatoria',
      (v) => toDecimal(v) >= 0 || 'Quantidade atual deve ser maior ou igual a zero',
      (v) => !isEditingInsumoFornecedorInactive.value || toDecimal(v) <= toDecimal(editingOriginalItem.value?.quantidadeAtual ?? 0) || 'Insumo inativo para o fornecedor selecionado: so e permitido subtrair a quantidade atual'
    ]

    const estoqueMinimoRules = [
      (v) => String(v ?? '').trim().length > 0 || 'Estoque minimo e obrigatorio',
      (v) => toDecimal(v) >= 0 || 'Estoque minimo deve ser maior ou igual a zero'
    ]

    const estoqueIdealRules = [
      (v) => String(v ?? '').trim().length > 0 || 'Estoque ideal e obrigatorio',
      (v) => toDecimal(v) >= 0 || 'Estoque ideal deve ser maior ou igual a zero'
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

    function normalizeFilial(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.filialId ?? item?.FilialId ?? item?.codigo ?? item?.Codigo ?? 0)
      const isActive = toBoolean(item?.isActive ?? item?.IsActive ?? true)
      const nomeFilial = clean(
        item?.nomeFilial
          ?? item?.NomeFilial
          ?? item?.nome
          ?? item?.Nome
          ?? item?.nomeFantasia
          ?? item?.NomeFantasia
          ?? item?.razaoSocial
          ?? item?.RazaoSocial
          ?? item?.descricao
          ?? item?.Descricao
          ?? ''
      )

      return {
        value,
        isActive,
        title: nomeFilial || `Filial ${value}`
      }
    }

    function normalizeFornecedor(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.fornecedorId ?? item?.FornecedorId ?? item?.codigo ?? item?.Codigo ?? 0)
      const codigoValue = Number(item?.codigo ?? item?.Codigo ?? 0)
      const nomeFantasia = clean(item?.nomeFantasia ?? item?.NomeFantasia ?? '')
      const razaoSocial = clean(item?.razaoSocial ?? item?.RazaoSocial ?? '')
      const isActive = toBoolean(item?.isActive ?? item?.IsActive ?? true)

      return {
        value,
        isActive,
        title: `${nomeFantasia || razaoSocial || `Fornecedor ${value}`}${codigoValue ? ` (Codigo ${codigoValue})` : ''}`
      }
    }

    function normalizeInsumo(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.insumoId ?? item?.InsumoId ?? item?.codigo ?? item?.Codigo ?? 0)
      const codigoValue = Number(item?.codigo ?? item?.Codigo ?? 0)
      const nome = clean(item?.nome ?? item?.Nome ?? '')
      const isActive = toBoolean(item?.isActive ?? item?.IsActive ?? true)

      return {
        value,
        isActive,
        title: `${nome || `Insumo ${value}`}${codigoValue ? ` (Codigo ${codigoValue})` : ''}`
      }
    }

    function normalizeInsumoFornecedor(item, fallbackFornecedorId = 0) {
      const fornecedorId = Number(
        item?.fornecedorId
        ?? item?.FornecedorId
        ?? item?.fornecedor?.id
        ?? item?.Fornecedor?.Id
        ?? fallbackFornecedorId
        ?? 0
      )
      const insumoId = Number(
        item?.insumoId
        ?? item?.InsumoId
        ?? item?.insumo?.id
        ?? item?.Insumo?.Id
        ?? 0
      )

      return {
        fornecedorId,
        insumoId,
        custo: toDecimal(item?.custo ?? item?.Custo ?? 0),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true)
      }
    }

    function normalizeItem(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        filialId: Number(item?.filialId ?? item?.FilialId ?? 0),
        insumoId: Number(item?.insumoId ?? item?.InsumoId ?? 0),
        estoqueStatusId: Number(item?.estoqueStatusId ?? item?.EstoqueStatusId ?? 0),
        quantidadeAtual: toDecimal(item?.quantidadeAtual ?? item?.QuantidadeAtual ?? 0),
        custoMedio: toDecimal(item?.custoMedio ?? item?.CustoMedio ?? item?.custoTotalizado ?? item?.CustoTotalizado ?? 0),
        custoTotal: toDecimal(item?.custoTotal ?? item?.CustoTotal ?? item?.valorTotal ?? item?.ValorTotal ?? item?.custoTotalizado ?? item?.CustoTotalizado ?? 0),
        estoqueMinimo: toDecimal(item?.estoqueMinimo ?? item?.EstoqueMinimo ?? 0),
        estoqueIdeal: toDecimal(item?.estoqueIdeal ?? item?.EstoqueIdeal ?? 0),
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

    function normalizeEstoqueStatus(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.estoqueStatusId ?? item?.EstoqueStatusId ?? item?.codigo ?? item?.Codigo ?? 0)

      if (!value) return null

      const fallbackTitle = value === 1
        ? 'Ideal'
        : value === 2
          ? 'Atencao'
          : value === 3
            ? 'Critico'
            : `Status ${value}`

      return {
        value,
        title: fallbackTitle
      }
    }

    function extractItemsFromResponse(responseData, candidateKeys = []) {
      if (Array.isArray(responseData)) return responseData

      for (const key of candidateKeys) {
        if (Array.isArray(responseData?.[key])) return responseData[key]
      }

      if (Array.isArray(responseData?.items)) return responseData.items
      return []
    }

    function upsertInsumoFornecedorLinks(entries) {
      if (!Array.isArray(entries) || !entries.length) return

      const keyMap = new Map()

      for (const entry of [...insumoFornecedorLinks.value, ...entries]) {
        const fornecedor = Number(entry?.fornecedorId || 0)
        const insumo = Number(entry?.insumoId || 0)
        if (!fornecedor || !insumo) continue

        const key = `${fornecedor}-${insumo}`
        keyMap.set(key, {
          fornecedorId: fornecedor,
          insumoId: insumo,
          custo: toDecimal(entry?.custo ?? 0),
          isActive: toBoolean(entry?.isActive ?? true)
        })
      }

      insumoFornecedorLinks.value = [...keyMap.values()]
    }

    function getFilialDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return filialMap.value.get(key) || `Filial ${key}`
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

    function getFornecedoresByInsumo(insumo) {
      const insumoIdValue = Number(insumo || 0)
      if (!insumoIdValue) return []

      const ids = [...new Set(
        insumoFornecedorLinks.value
          .filter((item) => item.insumoId === insumoIdValue)
          .map((item) => item.fornecedorId)
      )]

      return ids
        .map((id) => getFornecedorDescricao(id))
        .filter((text) => text && text !== '-')
    }

    function getFornecedoresResumoByInsumo(insumo) {
      const names = getFornecedoresByInsumo(insumo)
      if (!names.length) return '-'
      if (names.length <= 2) return names.join(', ')
      return `${names.slice(0, 2).join(', ')} +${names.length - 2}`
    }

    async function fetchFiliais() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        filiais.value = []
        return
      }

      loadingFiliais.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/Filiais/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar as filiais.', errorColor: 'warning' }
        )
        if (!result.ok) {
          filiais.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.filiais)
            ? responseData.filiais
            : Array.isArray(responseData?.Filiais)
              ? responseData.Filiais
              : Array.isArray(responseData?.items)
                ? responseData.items
                : []

        filiais.value = source
          .map(normalizeFilial)
          .filter((item) => item.value > 0)
      } finally {
        loadingFiliais.value = false
      }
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
          () => api.get(`/api/Fornecedores/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os fornecedores.', errorColor: 'warning' }
        )
        if (!result.ok) {
          fornecedores.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.fornecedores)
            ? responseData.fornecedores
            : Array.isArray(responseData?.Fornecedores)
              ? responseData.Fornecedores
              : Array.isArray(responseData?.items)
                ? responseData.items
                : []

        fornecedores.value = source
          .map(normalizeFornecedor)
          .filter((item) => item.value > 0)
      } finally {
        loadingFornecedores.value = false
      }
    }

    async function fetchEstoqueStatus() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        estoqueStatus.value = []
        return
      }

      loadingStatus.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/estoquesfiliais/tenant/${tenant}/status`),
          { errorMessage: 'Nao foi possivel carregar os status de estoque.', errorColor: 'warning' }
        )
        if (!result.ok) {
          estoqueStatus.value = []
          return
        }

        const source = extractItemsFromResponse(result.data, ['estoqueStatus', 'EstoqueStatus', 'status', 'Status'])
        estoqueStatus.value = source
          .map(normalizeEstoqueStatus)
          .filter((item) => item && item.value > 0)
      } finally {
        loadingStatus.value = false
      }
    }

    function computeEstoqueStatusId(quantidadeAtualValue, estoqueMinimoValue, estoqueIdealValue) {
      const quantidade = toDecimal(quantidadeAtualValue)
      const minimo = toDecimal(estoqueMinimoValue)
      const ideal = toDecimal(estoqueIdealValue)

      if (quantidade > ideal) return 1
      if (quantidade < ideal && quantidade > minimo) return 2
      if (quantidade < minimo) return 3

      if (quantidade === ideal) return 1
      if (quantidade === minimo) return 2
      return 2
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
          () => api.get(`/api/Insumos/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os insumos.', errorColor: 'warning' }
        )
        if (!result.ok) {
          insumos.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.insumos)
            ? responseData.insumos
            : Array.isArray(responseData?.Insumos)
              ? responseData.Insumos
              : Array.isArray(responseData?.items)
                ? responseData.items
                : []

        insumos.value = source
          .map(normalizeInsumo)
          .filter((item) => item.value > 0)
      } finally {
        loadingInsumos.value = false
      }
    }

    async function fetchInsumosFornecedoresByFornecedor(fornecedorIdValue) {
      const tenant = sessionTenantId.value
      const fornecedor = toIntId(fornecedorIdValue)

      if (!tenant || !fornecedor) return []

      const result = await requestApi(
        () => api.get(`/api/InsumosFornecedores/tenant/${tenant}/fornecedor/${fornecedor}`),
        { errorMessage: 'Nao foi possivel carregar os insumos por fornecedor.', errorColor: 'warning' }
      )
      if (!result.ok) return []

      const source = extractItemsFromResponse(result.data, ['insumosFornecedores', 'InsumosFornecedores'])
      const normalized = source
        .map((item) => normalizeInsumoFornecedor(item, fornecedor))
        .filter((item) => item.fornecedorId > 0 && item.insumoId > 0)

      upsertInsumoFornecedorLinks(normalized)
      return normalized
    }

    async function preloadInsumoFornecedorLinks() {
      const fornecedoresIds = fornecedorOptions.value
        .map((item) => Number(item.value || 0))
        .filter((value) => value > 0)

      if (!fornecedoresIds.length) return

      const requests = fornecedoresIds.map(async (fornecedor) => {
        try {
          const response = await api.get(`/api/InsumosFornecedores/tenant/${sessionTenantId.value}/fornecedor/${fornecedor}`)
          const payload = response?.data ?? response
          const data = ensureApiSuccess(payload, 'Falha ao carregar insumos por fornecedor.')
          const source = extractItemsFromResponse(data, ['insumosFornecedores', 'InsumosFornecedores'])

          return source
            .map((item) => normalizeInsumoFornecedor(item, fornecedor))
            .filter((item) => item.fornecedorId > 0 && item.insumoId > 0)
        } catch (error) {
          return []
        }
      })

      const settled = await Promise.all(requests)
      upsertInsumoFornecedorLinks(settled.flat())
    }

    async function fetchEstoquesFiliais() {
      if (!canRead.value) return

      const tenant = sessionTenantId.value
      const allowedFilial = loggedUserFilialId.value
      const selectedFilial = toIntId(filters.value.filialId)
      const filial = canViewOtherFiliais.value
        ? selectedFilial
        : (allowedFilial || selectedFilial)

      if (!canViewOtherFiliais.value && allowedFilial) {
        filters.value.filialId = allowedFilial
      }

      if (!tenant) {
        items.value = []
        showSnackbar('Nao foi possivel identificar o TenantId para carregar o estoque.', 'warning')
        return
      }

      if (!filial) {
        items.value = []
        return
      }

      loadingList.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/EstoquesFiliais/tenant/${tenant}/filial/${filial}`),
          { errorMessage: 'Nao foi possivel carregar os itens de estoque.' }
        )
        if (!result.ok) {
          items.value = []
          return
        }

        const source = extractItemsFromResponse(result.data, ['estoquesFiliais', 'EstoquesFiliais'])
        items.value = source.map(normalizeItem)
      } finally {
        loadingList.value = false
      }
    }

    async function handleSubmit() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar itens de estoque.'
            : 'Voce nao tem permissao para salvar itens de estoque.',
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
      const filialIdSanitizado = toIntId(filialId.value)
      const fornecedorIdSanitizado = toIntId(formFornecedorId.value)
      const insumoIdSanitizado = toIntId(insumoId.value)
      const quantidadeAtualSanitizada = Number(toDecimal(quantidadeAtual.value).toFixed(2))
      const estoqueMinimoSanitizado = Number(toDecimal(estoqueMinimo.value).toFixed(2))
      const estoqueIdealSanitizado = Number(toDecimal(estoqueIdeal.value).toFixed(2))
      const estoqueStatusIdSanitizado = computeEstoqueStatusId(
        quantidadeAtualSanitizada,
        estoqueMinimoSanitizado,
        estoqueIdealSanitizado
      )

      const endpointId = Number(editingId.value || 0)
      const existingItem = editingId.value
        ? items.value.find((item) => item.id === editingId.value)
        : null

      const custoMedioSanitizado = Number(toDecimal(calculatedCustoMedio.value).toFixed(2))

      const hasRequiredFields = tenantIdSanitizado > 0
        && filialIdSanitizado > 0
        && insumoIdSanitizado > 0
        && quantidadeAtualSanitizada >= 0
        && estoqueMinimoSanitizado >= 0
        && estoqueIdealSanitizado >= 0
        && (!editingId.value || fornecedorIdSanitizado > 0)

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar o item de estoque.', 'warning')
        return
      }

      if (
        editingId.value
        && isEditingInsumoFornecedorInactive.value
        && existingItem
        && quantidadeAtualSanitizada > toDecimal(existingItem.quantidadeAtual ?? 0)
      ) {
        showSnackbar('Insumo inativo para o fornecedor selecionado: so e possivel subtrair a quantidade atual.', 'warning')
        return
      }

      loading.value = true
      try {
        const nowIso = new Date().toISOString()

        const payload = editingId.value
          ? {
            Id: endpointId,
            TenantId: tenantIdSanitizado,
            Codigo: codigoSanitizado || existingItem?.codigo || 0,
            FilialId: filialIdSanitizado,
            InsumoId: insumoIdSanitizado,
            QuantidadeAtual: quantidadeAtualSanitizada,
            EstoqueStatusId: estoqueStatusIdSanitizado,
            CustoMedio: custoMedioSanitizado,
            EstoqueMinimo: estoqueMinimoSanitizado,
            EstoqueIdeal: estoqueIdealSanitizado,
            CreatedAt: existingItem?.createdAt || nowIso,
            CreatedBy: (existingItem?.createdBy ?? sessionUserId.value) || null,
            UpdatedAt: nowIso,
            UpdatedBy: sessionUserId.value || null,
            DeletedAt: existingItem?.deletedAt ?? null,
            DeletedBy: existingItem?.deletedBy ?? null,
            IsActive: isActive.value,
            Deleted: existingItem?.deleted ?? false
          }
          : {
            Id: 0,
            TenantId: tenantIdSanitizado,
            Codigo: codigoSanitizado || 0,
            FilialId: filialIdSanitizado,
            InsumoId: insumoIdSanitizado,
            QuantidadeAtual: quantidadeAtualSanitizada,
            EstoqueStatusId: estoqueStatusIdSanitizado,
            CustoMedio: custoMedioSanitizado,
            EstoqueMinimo: estoqueMinimoSanitizado,
            EstoqueIdeal: estoqueIdealSanitizado,
            CreatedAt: nowIso,
            CreatedBy: sessionUserId.value || null,
            UpdatedAt: null,
            UpdatedBy: null,
            DeletedAt: null,
            DeletedBy: null,
            IsActive: isActive.value,
            Deleted: false
          }

        const saveResult = editingId.value
          ? await requestApi(
            () => api.put(
              `/api/EstoquesFiliais/tenant/${tenantIdSanitizado}/id/${endpointId}/filial/${filialIdSanitizado}`,
              payload
            ),
            {
              errorMessage: 'Nao foi possivel atualizar o item de estoque no backend.',
              showSuccess: true,
              successMessage: 'Item de estoque atualizado com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(
              `/api/EstoquesFiliais/tenant/${tenantIdSanitizado}/id/0/filial/${filialIdSanitizado}`,
              payload
            ),
            {
              errorMessage: 'Nao foi possivel salvar o item de estoque no backend.',
              showSuccess: true,
              successMessage: 'Item de estoque salvo com sucesso!'
            }
          )

        if (!saveResult.ok) return

        filters.value.filialId = filialIdSanitizado
        await fetchEstoquesFiliais()
        emit('saved', payload)
        closeFormDialog()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de salvar item de estoque.', 'error')
      } finally {
        loading.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      filialId.value = toIntId(filters.value.filialId) || loggedUserFilialId.value || null
      formFornecedorId.value = null
      insumoId.value = null
      quantidadeAtual.value = ''
      custoMedioEndpoint.value = 0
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

    function onFilterFilialChanged(value) {
      if (!canViewOtherFiliais.value) {
        const filialPermitida = loggedUserFilialId.value || toIntId(filters.value.filialId)
        filters.value.filialId = filialPermitida || null
        fetchEstoquesFiliais()
        return
      }

      const filialSanitizada = toIntId(value)
      filters.value.filialId = filialSanitizada || null
      fetchEstoquesFiliais()
    }

    async function onFilterInsumoChanged(value) {
      const insumoSanitizado = toIntId(value)
      filters.value.insumoId = insumoSanitizado || null

      if (insumoSanitizado && !insumoFornecedorLinks.value.length) {
        await preloadInsumoFornecedorLinks()
      }
    }

    function onFilterStatusChanged(value) {
      const statusSanitizado = toIntId(value)
      filters.value.estoqueStatusId = statusSanitizado || null
    }

    async function onFormFornecedorChanged(value) {
      const fornecedorSanitizado = toIntId(value)
      formFornecedorId.value = fornecedorSanitizado || null

      if (fornecedorSanitizado) {
        await fetchInsumosFornecedoresByFornecedor(fornecedorSanitizado)
      }

      if (isEditing.value) {
        const insumoAtual = toIntId(insumoId.value) || toIntId(editingOriginalItem.value?.insumoId)
        const link = insumoFornecedorLinks.value.find((item) => {
          return item.fornecedorId === fornecedorSanitizado && item.insumoId === insumoAtual
        })

        if (link && !link.isActive) {
          showSnackbar('O insumo esta inativo para o fornecedor selecionado. So sera possivel subtrair a quantidade.', 'warning')
        }

        return
      }

      const selectedInsumo = toIntId(insumoId.value)
      if (!selectedInsumo) return

      const allowed = filteredFormInsumoOptions.value.some((item) => Number(item.value) === selectedInsumo)
      if (!allowed) {
        insumoId.value = null
      }
    }

    async function onFormInsumoChanged(value) {
      if (!isFornecedorSelected.value) {
        insumoId.value = null
        showSnackbar('Selecione um fornecedor antes de escolher o insumo.', 'warning', 3000)
        return
      }

      insumoId.value = toIntId(value) || null

      if (insumoId.value && !insumoFornecedorLinks.value.length) {
        await preloadInsumoFornecedorLinks()
      }
    }

    function onQuantidadeAtualInput(value) {
      quantidadeAtual.value = formatDecimalTyping(value)
    }

    function onEstoqueMinimoInput(value) {
      estoqueMinimo.value = formatDecimalTyping(value)
    }

    function onEstoqueIdealInput(value) {
      estoqueIdeal.value = formatDecimalTyping(value)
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

    async function editItem(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar itens de estoque.', 'warning')
        return
      }

      if (!insumos.value.length) {
        await fetchInsumos()
      }

      if (!insumoFornecedorLinks.value.length) {
        await preloadInsumoFornecedorLinks()
      }

      formFornecedorId.value = null

      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      filialId.value = item.filialId || null
      insumoId.value = item.insumoId || null
      quantidadeAtual.value = formatDecimalToPtBr(item.quantidadeAtual || 0)
      custoMedioEndpoint.value = Number(item.custoMedio || 0)
      estoqueMinimo.value = formatDecimalToPtBr(item.estoqueMinimo || 0)
      estoqueIdeal.value = formatDecimalToPtBr(item.estoqueIdeal || 0)
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      isFormDialogOpen.value = true
    }

    function openDeleteDialog(itemId, itemTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir itens de estoque.', 'warning')
        return
      }

      pendingDeleteId.value = Number(itemId || 0)
      pendingDeleteTenantId.value = Number(itemTenantId || sessionTenantId.value || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteItem() {
      isDeleteDialogOpen.value = false
      pendingDeleteId.value = null
      pendingDeleteTenantId.value = null
    }

    async function confirmDeleteItem() {
      const itemId = Number(pendingDeleteId.value || 0)
      const itemTenantId = Number(pendingDeleteTenantId.value || 0)

      if (!itemId || !itemTenantId) {
        showSnackbar('Nao foi possivel identificar os dados para exclusao.', 'warning')
        cancelDeleteItem()
        return
      }

      loadingDelete.value = true
      try {
        await deleteItem(itemId, itemTenantId)
      } finally {
        cancelDeleteItem()
        loadingDelete.value = false
      }
    }

    async function deleteItem(itemId, itemTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir itens de estoque.', 'warning')
        return
      }

      const tenantIdForDelete = Number(itemTenantId || sessionTenantId.value || 0)
      const itemIdForDelete = Number(itemId || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)

      if (!tenantIdForDelete || !itemIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados para exclusao.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/EstoquesFiliais/tenant/${tenantIdForDelete}/id/${itemIdForDelete}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir o item de estoque no backend.',
            showSuccess: true,
            successMessage: 'Item de estoque excluido com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchEstoquesFiliais()
        if (editingId.value === itemIdForDelete) clearForm()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao do item de estoque.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedItems = computed(() => {
      const insumoFilter = toIntId(filters.value.insumoId)
      const statusFilter = toIntId(filters.value.estoqueStatusId)

      const filtered = items.value.filter((item) => {
        const itemInsumo = Number(item.insumoId || 0)
        const insumoOk = !insumoFilter || itemInsumo === insumoFilter
        const itemStatus = Number(item.estoqueStatusId || 0)
        const statusOk = !statusFilter || itemStatus === statusFilter

        return insumoOk && statusOk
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

        if (['id', 'tenantId', 'codigo', 'filialId', 'insumoId', 'estoqueStatusId', 'quantidadeAtual', 'custoTotal', 'custoMedio', 'estoqueMinimo', 'estoqueIdeal'].includes(key)) {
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

    function formatNumber(value) {
      return Number(toDecimal(value)).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    }

    function getEstoqueStatusLabel(statusId) {
      const key = Number(statusId || 0)
      if (key === 1) return 'Ideal'
      if (key === 2) return 'Atencao'
      if (key === 3) return 'Critico'

      const fromApi = estoqueStatusOptions.value.find((item) => Number(item.value) === key)
      return fromApi?.title || '-'
    }

    function getEstoqueStatusColor(statusId) {
      const key = Number(statusId || 0)
      if (key === 1) return 'success'
      if (key === 2) return 'warning'
      if (key === 3) return 'error'
      return 'default'
    }

    function resolveDefaultFilialId() {
      const fromUser = loggedUserFilialId.value
      if (fromUser && filialOptions.value.some((item) => Number(item.value) === fromUser)) return fromUser

      const firstActive = filialOptions.value.find((item) => item.isActive)
      if (firstActive) return Number(firstActive.value)

      const firstAny = filialOptions.value[0]
      if (firstAny) return Number(firstAny.value)

      return 0
    }

    onMounted(async () => {
      clearForm()
      await fetchFiliais()
      await fetchFornecedores()
      await fetchInsumos()
      await fetchEstoqueStatus()
      await preloadInsumoFornecedorLinks()

      const defaultFilialId = canViewOtherFiliais.value
        ? resolveDefaultFilialId()
        : (loggedUserFilialId.value || resolveDefaultFilialId())
      if (defaultFilialId) {
        filters.value.filialId = defaultFilialId
        filialId.value = defaultFilialId
      }

      await fetchEstoquesFiliais()
    })

    return {
      form,
      valid,
      loading,
      loadingDelete,
      loadingList,
      loadingFiliais,
      loadingFornecedores,
      loadingInsumos,
      loadingStatus,
      canViewOtherFiliais,
      isDeleteDialogOpen,
      snackbar,
      codigo,
      filialId,
      formFornecedorId,
      insumoId,
      quantidadeAtual,
      estoqueMinimo,
      estoqueIdeal,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      editingId,
      items,
      filters,
      filialOptions,
      fornecedorOptions,
      estoqueStatusOptions,
      formFornecedorOptions,
      insumoOptions,
      allInsumoOptions,
      filteredFormInsumoOptions,
      insumoFieldOptions,
      isEditing,
      isFornecedorSelected,
      formFornecedorRules,
      currentInsumoUnitCost,
      calculatedCustoMedio,
      displayedCustoMedio,
      displayedCustoUnitario,
      displayedCustoTotal,
      custoMedioHelperText,
      onFilterFilialChanged,
      onFilterInsumoChanged,
      onFilterStatusChanged,
      onFormFornecedorChanged,
      onFormInsumoChanged,
      onQuantidadeAtualInput,
      onEstoqueMinimoInput,
      onEstoqueIdealInput,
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
      filialIdRules,
      insumoIdRules,
      quantidadeAtualRules,
      estoqueMinimoRules,
      estoqueIdealRules,
      toIntId,
      fetchEstoquesFiliais,
      handleSubmit,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      openDeleteDialog,
      confirmDeleteItem,
      cancelDeleteItem,
      editItem,
      deleteItem,
      getFilialDescricao,
      getFornecedorDescricao,
      getInsumoDescricao,
      getFornecedoresResumoByInsumo,
      setSort,
      sortIndicator,
      formatDate,
      formatCurrency,
      formatNumber,
      getEstoqueStatusLabel,
      getEstoqueStatusColor
    }
  }
}
</script>

<style scoped>
.estoques-filiais-form-wrap {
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

.custo-card {
  border: 1px solid rgba(16, 38, 71, 0.15);
  background: rgba(16, 38, 71, 0.04);
  border-radius: 10px;
  min-height: 100%;
  padding: 12px;
  display: flex;
  flex-direction: column;
  justify-content: center;
  gap: 2px;
}

.custo-label {
  color: var(--muted);
  font-size: 12px;
}

.custo-value {
  color: var(--primary);
  font-weight: 800;
  font-size: 24px;
  line-height: 1.2;
}

.custo-helper {
  color: var(--muted);
  font-size: 12px;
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

.insumo-col {
  min-width: 260px;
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
