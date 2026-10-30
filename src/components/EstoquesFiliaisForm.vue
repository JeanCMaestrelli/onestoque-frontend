<template>
  <div class="estoques-filiais-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de estoque.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        color="primary"
        prepend-icon="mdi-swap-horizontal"
        :disabled="!canCreateMovimento"
        :title="canCreateMovimento ? 'Abrir cadastro de movimento' : 'Sem permissao para cadastrar movimento'"
        @click="openMovimentoDialog"
      >
        Movimento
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

    <v-dialog v-model="isDeleteDialogOpen" max-width="460">
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CONFIRMAÇÃO" title="Confirmar exclusão" icon="mdi-alert-circle-outline" />
        <v-card-text>
          Tem certeza que deseja remover este item?
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" color="primary" @click="cancelDeleteItem">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDelete" @click="confirmDeleteItem">Remover</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="isMovimentoDialogOpen" max-width="1100" persistent>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="MOVIMENTAÇÃO DE ESTOQUE" title="Cadastro de movimento de estoque" icon="mdi-swap-horizontal" />
        <v-card-text>
          <v-row>
            <v-col cols="12" md="6">
              <v-select
                v-model="movimentoForm.filialId"
                :items="filialOptions"
                :disabled="!canViewOtherFiliais"
                @update:model-value="onMovimentoFilialChanged"
                item-title="title"
                item-value="value"
                label="Filial"
                no-data-text="Nenhuma filial encontrada"
                density="comfortable"
                variant="outlined"
              />
            </v-col>

            <v-col cols="12" md="6">
              <v-select
                v-model="movimentoForm.movimentoTipoId"
                :items="movimentoTipoOptions"
                :loading="loadingMovimentoTipos"
                :disabled="!toIntId(movimentoForm.filialId)"
                @update:model-value="onMovimentoTipoChanged"
                item-title="title"
                item-value="value"
                label="Tipo de movimento"
                no-data-text="Nenhum tipo de movimento"
                density="comfortable"
                variant="outlined"
              />
            </v-col>

            <v-col v-if="toIntId(movimentoForm.movimentoTipoId) === 5" cols="12" md="6">
              <v-select
                v-model="movimentoForm.filialTransferenciaId"
                :items="movimentoFilialTransferenciaOptions"
                item-title="title"
                item-value="value"
                label="Filial de transferencia"
                no-data-text="Nenhuma filial encontrada"
                density="comfortable"
                variant="outlined"
              />
            </v-col>
          </v-row>

          <v-divider class="my-4" />

          <div class="section-title">Selecao do item</div>
          <v-alert v-if="!isMovimentoTipoSelected" type="info" variant="tonal" class="mb-3">
            Selecione o tipo de movimento para habilitar a selecao de item.
          </v-alert>

          <v-row>
            <v-col cols="12" :md="showFornecedorField ? 4 : 6">
              <v-select
                v-model="movimentoForm.insumoId"
                :items="movimentoInsumoOptions"
                :loading="loadingMovimentoInsumos"
                :disabled="!isMovimentoTipoSelected"
                item-title="title"
                item-value="value"
                label="Insumo"
                no-data-text="Nenhum insumo disponivel"
                density="comfortable"
                variant="outlined"
                @update:model-value="onMovimentoInsumoChanged"
              />
            </v-col>

            <v-col v-if="showFornecedorField" cols="12" md="4">
              <v-select
                v-model="movimentoForm.fornecedorId"
                :items="movimentoFornecedorOptions"
                :loading="loadingMovimentoFornecedores"
                :disabled="!isMovimentoTipoSelected || !toIntId(movimentoForm.insumoId)"
                item-title="title"
                item-value="value"
                label="Fornecedor"
                no-data-text="Nenhum fornecedor disponivel"
                density="comfortable"
                variant="outlined"
              />
            </v-col>

            <v-col cols="12" :md="showFornecedorField ? 4 : 6">
              <v-text-field
                v-model="movimentoForm.quantidade"
                label="Quantidade"
                :disabled="!isMovimentoTipoSelected"
                density="comfortable"
                variant="outlined"
                type="number"
                :min="quantidadeMin"
                step="0.01"
              />
            </v-col>

            <v-col cols="12">
              <div class="stock-quantity-label">
                Quantidade em estoque: <strong>{{ selectedMovimentoInsumoQuantidadeLabel }}</strong>
              </div>
            </v-col>
          </v-row>

          <div class="movement-actions mt-2">
            <v-btn color="primary" prepend-icon="mdi-plus" :disabled="!isMovimentoTipoSelected" @click="addMovimentoItem">
              Adicionar item
            </v-btn>
          </div>

          <v-divider class="my-4" />

          <div class="section-title">Insumos selecionados</div>
          <div class="table-wrap mt-2">
            <v-table density="comfortable">
              <thead>
                <tr>
                  <th>Insumo</th>
                  <th>Quantidade</th>
                  <th>Unidade de medida</th>
                  <th>Valor unitario</th>
                  <th>Custo medio</th>
                  <th>Acoes</th>
                </tr>
              </thead>
              <tbody>
                <tr v-for="item in movimentoItens" :key="item.id">
                  <td>{{ item.insumo }}</td>
                  <td>{{ formatNumber(item.quantidade) }}</td>
                  <td>{{ item.unidade || '-' }}</td>
                  <td>{{ formatCurrency(item.valorUnitario) }}</td>
                  <td>{{ formatCurrency(item.custoMedio) }}</td>
                  <td>
                    <v-btn
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Remover item"
                      @click="removeMovimentoItem(item.id)"
                    >
                    </v-btn>
                  </td>
                </tr>

                <tr v-if="!movimentoItens.length">
                  <td :colspan="6" class="empty-cell">Nenhum item adicionado.</td>
                </tr>
              </tbody>
            </v-table>
          </div>
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" color="primary" @click="closeMovimentoDialog">Cancelar</v-btn>
          <v-btn color="primary" :loading="loadingMovimentoSave" :disabled="loadingMovimentoSave" @click="saveMovimentoDraft">Salvar</v-btn>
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
            <v-text-field
              v-model="filters.insumoTermo"
              label="Filtrar por insumo"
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
                <th @click="setSort('unidade')" class="sortable-col" role="button">Unidade {{ sortIndicator('unidade') }}</th>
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
                <td>{{ item.unidade || '-' }}</td>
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
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      :disabled="!canDeleteEstoqueItem(item)"
                      :title="canDeleteEstoqueItem(item) ? 'Excluir item' : 'Exclusao permitida apenas com estoque zerado'"
                      aria-label="Excluir item"
                      @click="openDeleteDialog(item)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedItems.length">
                <td :colspan="14" class="empty-cell">Nenhum item encontrado com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div v-if="toIntId(filters.filialId)" class="pagination-row mt-4">
          <div class="pagination-summary">{{ paginationSummary }}</div>
          <div class="pagination-controls">
            <v-select
              :model-value="pagination.pageSize"
              :items="pageSizeOptions"
              item-title="title"
              item-value="value"
              label="Itens por pagina"
              density="comfortable"
              variant="outlined"
              hide-details
              class="page-size-select"
              :disabled="loadingList"
              @update:model-value="onPageSizeChanged"
            />

            <v-pagination
              :model-value="pagination.page"
              :length="pagination.totalPages"
              :total-visible="7"
              density="comfortable"
              :disabled="loadingList || pagination.totalPages <= 1"
              @update:model-value="onPageChanged"
            />
          </div>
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
                  <div class="mobile-line"><strong>Filial:</strong> {{ item.filial || getFilialDescricao(item.filialId) }}</div>
                  <div class="mobile-line"><strong>Insumo:</strong> {{ getInsumoDescricao(item.insumoId) }}</div>
                  <div class="mobile-line"><strong>Unidade:</strong> {{ item.unidade || '-' }}</div>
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
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      :disabled="!canDeleteEstoqueItem(item)"
                      :title="canDeleteEstoqueItem(item) ? 'Excluir item' : 'Exclusao permitida apenas com estoque zerado'"
                      aria-label="Excluir item"
                      @click="openDeleteDialog(item)"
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
import { clean, SCREEN_KEYS, formatCurrency } from '@/helpers'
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

export default {
  name: 'EstoquesFiliaisForm',
  props: { initialContext: { type: Object, default: () => ({}) } },
  setup(props) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_ESTOQUE)

    const loadingDelete = ref(false)
    const loadingList = ref(false)
    const loadingFiliais = ref(false)
    const loadingStatus = ref(false)
    const loadingMovimentoTipos = ref(false)
    const loadingMovimentoInsumos = ref(false)
    const loadingMovimentoFornecedores = ref(false)
    const loadingMovimentoSave = ref(false)
    const isDeleteDialogOpen = ref(false)
    const isMovimentoDialogOpen = ref(false)
    const pendingDeleteId = ref(null)
    const pendingDeleteTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const filialId = ref(null)

    const items = ref([])
    const filiais = ref([])
    const estoqueStatus = ref([])
    const movimentoTipos = ref([])
    const movimentoInsumos = ref([])
    const movimentoFornecedores = ref([])

    const filters = ref({
      filialId: null,
      insumoTermo: '',
      estoqueStatusId: null
    })
    const movimentoForm = ref({
      filialId: null,
      movimentoTipoId: null,
      filialTransferenciaId: null,
      insumoId: null,
      insumoUnidadeId: null,
      fornecedorId: null,
      quantidade: ''
    })
    const movimentoItens = ref([])
    const pagination = ref({
      page: 1,
      pageSize: 20,
      totalItems: 0,
      totalPages: 1
    })
    const pageSizeOptions = [
      { title: '10', value: 10 },
      { title: '20', value: 20 },
      { title: '50', value: 50 },
      { title: '100', value: 100 }
    ]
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
    const canViewOtherFiliais = computed(() => toBoolean(auth.canViewOtherFiliais))
    const canCreateMovimento = computed(() => canSave.value || canEdit.value)

    const filialOptions = computed(() => filiais.value)
    const estoqueStatusOptions = computed(() => {
      if (estoqueStatus.value.length) return estoqueStatus.value

      return [
        { value: 1, title: 'Ideal' },
        { value: 2, title: 'Atencao' },
        { value: 3, title: 'Critico' }
      ]
    })
    const paginationSummary = computed(() => {
      const total = Number(pagination.value.totalItems || 0)
      const page = Number(pagination.value.page || 1)
      const pageSize = Number(pagination.value.pageSize || 20)
      const totalPages = Number(pagination.value.totalPages || 1)

      if (!total) {
        return `Pagina ${page} de ${totalPages} • 0 itens`
      }

      const first = (page - 1) * pageSize + 1
      const last = Math.min(page * pageSize, total)
      return `Mostrando ${first}-${last} de ${total} itens`
    })
    const movimentoTipoOptions = computed(() => movimentoTipos.value)
    const movimentoTipoSelecionadoId = computed(() => toIntId(movimentoForm.value.movimentoTipoId))
    const isTipoComControleEstoque = computed(() => movimentoTipoSelecionadoId.value === 2 || movimentoTipoSelecionadoId.value === 5)
    const isTipoSemFornecedor = computed(() => [2, 3, 4, 5].includes(movimentoTipoSelecionadoId.value))
    const isTipoQuantidadePermiteZero = computed(() => movimentoTipoSelecionadoId.value === 4)
    const showFornecedorField = computed(() => !isTipoSemFornecedor.value)
    const quantidadeMin = computed(() => (isTipoQuantidadePermiteZero.value ? 0 : 0.01))
    const isMovimentoTipoSelected = computed(() => toIntId(movimentoForm.value.movimentoTipoId) > 0)

    const insumoDescricaoMap = computed(() => {
      const map = new Map()

      for (const item of items.value) {
        const insumoValue = Number(item?.insumoId || 0)
        const nomeInsumo = clean(item?.insumo || item?.insumoDescricao || '')
        if (!insumoValue || !nomeInsumo) continue

        map.set(insumoValue, nomeInsumo)
      }

      return map
    })

    const movimentoInsumoOptions = computed(() => movimentoInsumos.value)

    const movimentoFornecedorOptions = computed(() => {
      return movimentoFornecedores.value.map((item) => ({
        value: item.fornecedorId,
        title: `${item.fornecedor}${item.codigo ? ` (Codigo ${item.codigo})` : ''}`
      }))
    })

    const movimentoFilialTransferenciaOptions = computed(() => {
      const filialOrigem = toIntId(movimentoForm.value.filialId)
      return filialOptions.value.filter((item) => Number(item.value || 0) !== filialOrigem)
    })

    const selectedMovimentoInsumoLookup = computed(() => {
      const insumoId = toIntId(movimentoForm.value.insumoId)
      if (!insumoId) return null
      return movimentoInsumos.value.find((item) => Number(item.value) === insumoId) || null
    })

    const selectedMovimentoInsumoQuantidadeLabel = computed(() => {
      const quantidade = Number(selectedMovimentoInsumoLookup.value?.quantidadeAtual ?? 0)
      return formatNumber(quantidade)
    })

    const filialMap = computed(() => new Map(filialOptions.value.map((item) => [Number(item.value), item.title])))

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

    function normalizeItem(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        filialId: Number(item?.filialId ?? item?.FilialId ?? 0),
        filial: clean(item?.filial ?? item?.Filial ?? item?.filialNome ?? item?.FilialNome ?? ''),
        insumoId: Number(item?.insumoId ?? item?.InsumoId ?? 0),
        insumo: clean(item?.insumo ?? item?.Insumo ?? item?.insumoNome ?? item?.InsumoNome ?? ''),
        fornecedorId: Number(item?.fornecedorId ?? item?.FornecedorId ?? 0),
        fornecedor: clean(item?.fornecedor ?? item?.Fornecedor ?? item?.fornecedorNome ?? item?.FornecedorNome ?? ''),
        unidadeId: toIntId(
          item?.unidadeId
          ?? item?.UnidadeId
          ?? item?.unidadeMedidaId
          ?? item?.UnidadeMedidaId
          ?? item?.unidademedidaid
          ?? item?.unidadeMedida?.id
          ?? item?.unidadeMedida?.Id
          ?? item?.UnidadeMedida?.id
          ?? item?.UnidadeMedida?.Id
          ?? 0
        ),
        unidade: clean(item?.unidade ?? item?.Unidade ?? item?.unidadeDescricao ?? item?.UnidadeDescricao ?? ''),
        estoqueStatusId: Number(
          item?.estoqueStatusId
          ?? item?.EstoqueStatusId
          ?? item?.estoqueStatus?.id
          ?? item?.estoqueStatus?.Id
          ?? item?.EstoqueStatus?.id
          ?? item?.EstoqueStatus?.Id
          ?? 0
        ),
        estoqueStatusTitle: clean(
          item?.estoqueStatusTitle
          ?? item?.EstoqueStatusTitle
          ?? item?.estoqueStatusNome
          ?? item?.EstoqueStatusNome
          ?? item?.estoqueStatusDescricao
          ?? item?.EstoqueStatusDescricao
          ?? item?.estoqueStatus?.title
          ?? item?.estoqueStatus?.Title
          ?? item?.estoqueStatus?.nome
          ?? item?.estoqueStatus?.Nome
          ?? item?.estoqueStatus?.descricao
          ?? item?.estoqueStatus?.Descricao
          ?? item?.EstoqueStatus?.title
          ?? item?.EstoqueStatus?.Title
          ?? item?.EstoqueStatus?.nome
          ?? item?.EstoqueStatus?.Nome
          ?? item?.EstoqueStatus?.descricao
          ?? item?.EstoqueStatus?.Descricao
          ?? ''
        ),
        quantidadeAtual: toDecimal(item?.quantidadeAtual ?? item?.QuantidadeAtual ?? 0),
        custoMedio: toDecimal(item?.custoMedio ?? item?.CustoMedio ?? item?.custoTotalizado ?? item?.CustoTotalizado ?? 0),
        custoTotal: toDecimal(item?.custoTotal ?? item?.CustoTotal ?? item?.valorTotal ?? item?.ValorTotal ?? item?.custoTotalizado ?? item?.CustoTotalizado ?? 0),
        estoqueMinimo: toDecimal(item?.estoqueMinimo ?? item?.EstoqueMinimo ?? 0),
        estoqueIdeal: toDecimal(item?.estoqueIdeal ?? item?.EstoqueIdeal ?? 0),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    function normalizeMovimentoTipo(item) {
      const value = Number(item?.id ?? item?.Id ?? 0)
      if (!value) return null

      const movimentoFromApi = clean(item?.movimento ?? item?.Movimento ?? '')
      const fallbackById = value === 1
        ? 'Entrada'
        : value === 2
          ? 'Saida'
          : value === 3
            ? 'Retorno'
            : value === 4
              ? 'Ajuste'
              : value === 5
                ? 'Transferencia'
                : `Movimento ${value}`

      return {
        value,
        title: movimentoFromApi || fallbackById
      }
    }

    function normalizeMovimentoInsumo(item) {
      const value = Number(item?.id ?? item?.Id ?? 0)
      if (!value) return null

      const codigoValue = Number(item?.codigo ?? item?.Codigo ?? 0)
      const insumoNome = clean(item?.insumo ?? item?.Insumo ?? '')

      return {
        value,
        title: `${insumoNome || 'Insumo'}${codigoValue ? ` (Codigo ${codigoValue})` : ''}`,
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: codigoValue,
        insumo: insumoNome,
        unidadeId: toIntId(
          item?.unidadeId
          ?? item?.UnidadeId
          ?? item?.unidadeMedidaId
          ?? item?.UnidadeMedidaId
          ?? item?.unidademedidaid
          ?? item?.unidadeMedida?.id
          ?? item?.unidadeMedida?.Id
          ?? item?.UnidadeMedida?.id
          ?? item?.UnidadeMedida?.Id
          ?? 0
        ),
        unidade: clean(item?.unidade ?? item?.Unidade ?? ''),
        quantidadeAtual: toDecimal(item?.quantidadeAtual ?? item?.QuantidadeAtual ?? 0),
        custoMedio: toDecimal(item?.custoMedio ?? item?.CustoMedio ?? 0),
        custoTotal: toDecimal(item?.custoTotal ?? item?.CustoTotal ?? 0)
      }
    }

    function normalizeMovimentoFornecedor(item) {
      const fornecedorId = Number(
        item?.fornecedorId
        ?? item?.fornecedorid
        ?? item?.FornecedorId
        ?? 0
      )
      if (!fornecedorId) return null

      const codigo = Number(item?.codigo ?? item?.Codigo ?? 0)

      const fornecedorNome = clean(
        item?.forncedor
        ?? item?.Forncedor
        ?? item?.fornecedor
        ?? item?.Fornecedor
        ?? item?.fornecedorNome
        ?? item?.FornecedorNome
        ?? ''
      )

      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        codigo,
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        insumoId: Number(item?.insumoId ?? item?.InsumoId ?? 0),
        fornecedorId,
        fornecedor: fornecedorNome || `Fornecedor ${fornecedorId}`,
        unidadeId: toIntId(
          item?.unidadeId
          ?? item?.UnidadeId
          ?? item?.unidadeMedidaId
          ?? item?.UnidadeMedidaId
          ?? item?.unidademedidaid
          ?? item?.unidadeMedida?.id
          ?? item?.unidadeMedida?.Id
          ?? item?.UnidadeMedida?.id
          ?? item?.UnidadeMedida?.Id
          ?? 0
        ),
        unidade: clean(item?.unidade ?? item?.Unidade ?? ''),
        custo: toDecimal(item?.custo ?? item?.Custo ?? item?.custoFornecedor ?? item?.CustoFornecedor ?? 0)
      }
    }

    async function fetchMovimentoInsumosLookup(filialIdValue) {
      const tenant = sessionTenantId.value
      const filial = toIntId(filialIdValue)

      if (!tenant || !filial) {
        movimentoInsumos.value = []
        return
      }

      loadingMovimentoInsumos.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/movimentosestoque/tenant/${tenant}/filial/${filial}/insumoslookup`),
          { errorMessage: 'Nao foi possivel carregar os insumos.', errorColor: 'warning' }
        )
        if (!result.ok) {
          movimentoInsumos.value = []
          return
        }

        const source = extractItemsFromResponse(result.data, ['insumosLookup', 'InsumosLookup', 'insumos', 'Insumos', 'items', 'Items'])
        movimentoInsumos.value = source
          .map(normalizeMovimentoInsumo)
          .filter((item) => item && item.value > 0)
      } finally {
        loadingMovimentoInsumos.value = false
      }
    }

    async function fetchMovimentoFornecedoresByInsumo(insumoIdValue) {
      const tenant = sessionTenantId.value
      const insumoId = toIntId(insumoIdValue)

      if (!tenant || !insumoId) {
        movimentoFornecedores.value = []
        return
      }

      loadingMovimentoFornecedores.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/InsumosFornecedores/tenant/${tenant}/insumoid/${insumoId}`),
          { errorMessage: 'Nao foi possivel carregar os fornecedores do insumo.', errorColor: 'warning' }
        )
        if (!result.ok) {
          movimentoFornecedores.value = []
          return
        }

        const source = extractItemsFromResponse(result.data, ['insumosFornecedores', 'InsumosFornecedores', 'items', 'Items'])
        const unique = new Map()

        for (const raw of source) {
          const normalized = normalizeMovimentoFornecedor(raw)
          if (!normalized) continue
          if (!unique.has(normalized.fornecedorId)) {
            unique.set(normalized.fornecedorId, normalized)
          }
        }

        movimentoFornecedores.value = [...unique.values()]
      } finally {
        loadingMovimentoFornecedores.value = false
      }
    }

    async function fetchMovimentoTiposByFilial(filialIdValue) {
      const tenant = sessionTenantId.value
      const filial = toIntId(filialIdValue)

      if (!tenant || !filial) {
        movimentoTipos.value = []
        return
      }

      loadingMovimentoTipos.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/MovimentosEstoque/tenant/${tenant}/filial/${filial}/movimentostipos`),
          { errorMessage: 'Nao foi possivel carregar os tipos de movimento.', errorColor: 'warning' }
        )

        if (!result.ok) {
          movimentoTipos.value = []
          return
        }

        const source = extractItemsFromResponse(result.data, ['movimentosTipos', 'MovimentosTipos', 'items', 'Items'])
        movimentoTipos.value = source
          .map(normalizeMovimentoTipo)
          .filter((item) => item && item.value > 0)
      } finally {
        loadingMovimentoTipos.value = false
      }
    }

    function resetMovimentoForm() {
      const defaultMovimentoFilialId = loggedUserFilialId.value
        || toIntId(filters.value.filialId)
        || resolveDefaultFilialId()
        || null

      movimentoForm.value = {
        filialId: defaultMovimentoFilialId,
        movimentoTipoId: null,
        filialTransferenciaId: null,
        insumoId: null,
        insumoUnidadeId: null,
        fornecedorId: null,
        quantidade: ''
      }
      movimentoItens.value = []
      movimentoFornecedores.value = []
    }

    async function openMovimentoDialog() {
      if (!canCreateMovimento.value) {
        showSnackbar('Voce nao tem permissao para cadastrar movimento de estoque.', 'warning')
        return
      }

      resetMovimentoForm()
      await Promise.all([
        fetchMovimentoTiposByFilial(movimentoForm.value.filialId),
        fetchMovimentoInsumosLookup(movimentoForm.value.filialId)
      ])
      isMovimentoDialogOpen.value = true
    }

    function closeMovimentoDialog() {
      isMovimentoDialogOpen.value = false
      movimentoTipos.value = []
      movimentoInsumos.value = []
      movimentoFornecedores.value = []
      resetMovimentoForm()
    }

    async function onMovimentoFilialChanged(value) {
      const filial = canViewOtherFiliais.value
        ? toIntId(value)
        : (loggedUserFilialId.value || toIntId(value))

      movimentoForm.value.filialId = filial || null
      movimentoForm.value.movimentoTipoId = null
      movimentoForm.value.filialTransferenciaId = null
      movimentoForm.value.insumoId = null
      movimentoForm.value.insumoUnidadeId = null
      movimentoForm.value.fornecedorId = null
      movimentoFornecedores.value = []

      await fetchMovimentoTiposByFilial(filial)
      await fetchMovimentoInsumosLookup(filial)
    }

    function onMovimentoTipoChanged(value) {
      const tipo = toIntId(value)
      movimentoItens.value = []

      if ([2, 3, 4, 5].includes(tipo)) {
        movimentoForm.value.fornecedorId = null
        movimentoFornecedores.value = []
      }

      if (tipo !== 5) {
        movimentoForm.value.filialTransferenciaId = null
      }

      if (!tipo) {
        movimentoForm.value.insumoId = null
        movimentoForm.value.insumoUnidadeId = null
        movimentoForm.value.fornecedorId = null
        movimentoForm.value.quantidade = ''
        movimentoFornecedores.value = []
      }
    }

    async function onMovimentoInsumoChanged(value) {
      movimentoForm.value.insumoId = toIntId(value) || null
      const selectedInsumo = movimentoInsumoOptions.value.find(
        (option) => Number(option.value) === toIntId(movimentoForm.value.insumoId)
      )
      movimentoForm.value.insumoUnidadeId = toIntId(selectedInsumo?.unidadeId) || null
      movimentoForm.value.fornecedorId = null

      if (!movimentoForm.value.insumoId || isTipoSemFornecedor.value) {
        movimentoFornecedores.value = []
        return
      }

      await fetchMovimentoFornecedoresByInsumo(movimentoForm.value.insumoId)
    }

    function getSelectedMovimentoFornecedorLink(fornecedorId) {
      const id = Number(fornecedorId || 0)
      if (!id) return null
      return movimentoFornecedores.value.find((item) => Number(item.fornecedorId) === id) || null
    }

    function findMovimentoBaseItem(insumoId, fornecedorId) {
      const parsedInsumoId = Number(insumoId || 0)
      const fornecedorRaw = fornecedorId

      if (!parsedInsumoId) return null

      const itensDoInsumo = items.value.filter((item) => Number(item.insumoId || 0) === parsedInsumoId)
      if (!itensDoInsumo.length) return null

      if (typeof fornecedorRaw === 'number' || /^\d+$/.test(String(fornecedorRaw || ''))) {
        const parsedFornecedorId = Number(fornecedorRaw || 0)
        return itensDoInsumo.find((item) => Number(item.fornecedorId || 0) === parsedFornecedorId) || itensDoInsumo[0]
      }

      const fornecedorLabel = clean(fornecedorRaw)
      return itensDoInsumo.find((item) => clean(item.fornecedor) === fornecedorLabel) || itensDoInsumo[0]
    }

    function addMovimentoItem() {
      const filialIdSelecionada = toIntId(movimentoForm.value.filialId)
      const movimentoTipoSelecionado = toIntId(movimentoForm.value.movimentoTipoId)
      const insumoIdSelecionado = toIntId(movimentoForm.value.insumoId)
      const fornecedorSelecionado = movimentoForm.value.fornecedorId
      const quantidade = toDecimal(movimentoForm.value.quantidade)
      const quantidadeEmEstoque = Number(selectedMovimentoInsumoLookup.value?.quantidadeAtual ?? 0)

      if (!filialIdSelecionada) {
        showSnackbar('Selecione a filial do movimento.', 'warning')
        return
      }

      if (!movimentoTipoSelecionado) {
        showSnackbar('Selecione o tipo de movimento.', 'warning')
        return
      }

      if (movimentoTipoSelecionado === 5) {
        const filialOrigemSelecionada = toIntId(movimentoForm.value.filialId)
        const filialTransferenciaSelecionada = toIntId(movimentoForm.value.filialTransferenciaId)

        if (!filialTransferenciaSelecionada) {
          showSnackbar('Selecione a filial de transferencia.', 'warning')
          return
        }

        if (filialTransferenciaSelecionada === filialOrigemSelecionada) {
          showSnackbar('A filial de transferencia deve ser diferente da filial de origem.', 'warning')
          return
        }
      }

      if (isTipoComControleEstoque.value) {
        if (quantidadeEmEstoque <= 0) {
          showSnackbar('Nao e possivel adicionar item com estoque zerado.', 'warning')
          return
        }

        if (quantidade > quantidadeEmEstoque) {
          showSnackbar('A quantidade informada nao pode ser maior que a quantidade em estoque.', 'warning')
          return
        }
      }

      if (!insumoIdSelecionado) {
        showSnackbar('Selecione o insumo.', 'warning')
        return
      }

      if (showFornecedorField.value && !fornecedorSelecionado) {
        showSnackbar('Selecione o fornecedor.', 'warning')
        return
      }

      if (movimentoTipoSelecionado === 4) {
        if (quantidade < 0) {
          showSnackbar('Para ajuste, informe uma quantidade maior ou igual a zero.', 'warning')
          return
        }
      } else if (!(quantidade > 0)) {
        showSnackbar('Informe uma quantidade maior que zero.', 'warning')
        return
      }

      const insumoOption = movimentoInsumoOptions.value.find((option) => Number(option.value) === insumoIdSelecionado)
      const fornecedorOption = movimentoFornecedorOptions.value.find((option) => String(option.value) === String(fornecedorSelecionado))
      const baseItem = findMovimentoBaseItem(insumoIdSelecionado, fornecedorSelecionado)
      const fornecedorLink = getSelectedMovimentoFornecedorLink(fornecedorSelecionado)
      const insumoLookup = movimentoInsumos.value.find((option) => Number(option.value) === insumoIdSelecionado)
      const unidadeId = toIntId(
        movimentoForm.value.insumoUnidadeId
        ?? insumoOption?.unidadeId
        ?? selectedMovimentoInsumoLookup.value?.unidadeId
        ?? fornecedorLink?.unidadeId
        ?? insumoLookup?.unidadeId
        ?? baseItem?.unidadeId
        ?? 0
      )

      movimentoItens.value = [
        ...movimentoItens.value,
        {
          id: Date.now() + Math.floor(Math.random() * 1000),
          filialId: filialIdSelecionada,
          movimentoTipoId: movimentoTipoSelecionado,
          filialTransferenciaId: toIntId(movimentoForm.value.filialTransferenciaId),
          insumoId: insumoIdSelecionado,
          insumo: insumoOption?.title || getInsumoDescricao(insumoIdSelecionado),
          fornecedorId: showFornecedorField.value ? fornecedorSelecionado : null,
          fornecedor: showFornecedorField.value ? (fornecedorOption?.title || clean(fornecedorSelecionado) || '-') : '-',
          quantidade,
          quantidadeAtual: Number(insumoLookup?.quantidadeAtual ?? 0),
          unidadeId,
          unidade: clean(fornecedorLink?.unidade) || clean(insumoLookup?.unidade) || clean(baseItem?.unidade) || '-',
          valorUnitario: Number(fornecedorLink?.custo ?? insumoLookup?.custoMedio ?? baseItem?.custoMedio ?? 0),
          custoMedio: Number(insumoLookup?.custoMedio ?? baseItem?.custoMedio ?? 0)
        }
      ]

      movimentoForm.value.insumoId = null
      movimentoForm.value.insumoUnidadeId = null
      movimentoForm.value.fornecedorId = null
      movimentoForm.value.quantidade = ''
    }

    function removeMovimentoItem(itemId) {
      const id = Number(itemId || 0)
      movimentoItens.value = movimentoItens.value.filter((item) => Number(item.id) !== id)
    }

    async function saveMovimentoDraft() {
      if (!movimentoItens.value.length) {
        showSnackbar('Adicione ao menos um item para salvar o movimento.', 'warning')
        return
      }

      const tenantId = Number(sessionTenantId.value || 0)
      const usuarioId = Number(sessionUserId.value || 0)
      const filialId = toIntId(movimentoForm.value.filialId)
      const movimentoTipoId = toIntId(movimentoForm.value.movimentoTipoId)

      if (!tenantId || !usuarioId || !filialId || !movimentoTipoId) {
        showSnackbar('Nao foi possivel identificar os dados obrigatorios para salvar o movimento.', 'warning')
        return
      }

      const payload = {
        id: 0,
        tenantId,
        filialId,
        movimentoTipoId,
        filialTransferenciaId: movimentoTipoId === 5
          ? (toIntId(movimentoForm.value.filialTransferenciaId) || null)
          : null,
        createdAt: null,
        createdBy: null,
        updatedAt: null,
        updatedBy: null,
        itens: movimentoItens.value.map((item) => ({
          id: 0,
          movimentosEstoqueId: 0,
          insumoId: Number(item.insumoId || 0),
          fornecedorId: item.fornecedorId ? Number(item.fornecedorId) : null,
          unidadeId: toIntId(item.unidadeId),
          quantidade: Number(item.quantidade || 0),
          quantidadeAtual: Number(item.quantidadeAtual || 0),
          valorUnitario: Number(item.valorUnitario || 0)
        }))
      }

      loadingMovimentoSave.value = true
      try {
        const result = await requestApi(
          () => api.post(`/api/movimentosestoque/tenant/${tenantId}/usuario/${usuarioId}/filial/${filialId}`, payload),
          {
            errorMessage: 'Nao foi possivel salvar o movimento de estoque.',
            showSuccess: true,
            successMessage: 'Movimento de estoque salvo com sucesso.',
            successTimeout: 3000
          }
        )

        if (!result.ok) return

        await fetchEstoquesFiliais()
        closeMovimentoDialog()
      } finally {
        loadingMovimentoSave.value = false
      }
    }

    function normalizeEstoqueStatus(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.estoqueStatusId ?? item?.EstoqueStatusId ?? item?.codigo ?? item?.Codigo ?? 0)

      if (!value) return null

      const titleFromApi = clean(
        item?.title
        ?? item?.Title
        ?? item?.nome
        ?? item?.Nome
        ?? item?.descricao
        ?? item?.Descricao
        ?? item?.status
        ?? item?.Status
        ?? ''
      )

      const fallbackTitle = value === 1
        ? 'Ideal'
        : value === 2
          ? 'Atencao'
          : value === 3
            ? 'Critico'
            : `Status ${value}`

      return {
        value,
        title: titleFromApi || fallbackTitle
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

    function getFilialDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      const fromItems = items.value.find((item) => Number(item.filialId || 0) === key)
      if (fromItems?.filial) return fromItems.filial
      return filialMap.value.get(key) || `Filial ${key}`
    }

    function getInsumoDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      const fromItems = insumoDescricaoMap.value.get(key)
      return fromItems || `Insumo ${key}`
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
        const page = Math.max(1, Number(pagination.value.page || 1))
        const pageSize = Math.max(1, Number(pagination.value.pageSize || 20))

        const result = await requestApi(
          () => api.get(`/api/EstoquesFiliais/tenant/${tenant}/filial/${filial}/page/${page}/size/${pageSize}`, { params: { statusId: toIntId(filters.value.estoqueStatusId) || null } }),
          { errorMessage: 'Nao foi possivel carregar os itens de estoque.' }
        )
        if (!result.ok) {
          items.value = []
          pagination.value.totalItems = 0
          pagination.value.totalPages = 1
          return
        }

        const responseData = result.data
        const source = extractItemsFromResponse(responseData, ['estoquesFiliais', 'EstoquesFiliais', 'Items'])
        items.value = source.map(normalizeItem)

        const responsePage = Number(responseData?.page ?? responseData?.Page ?? page)
        const responsePageSize = Number(responseData?.pageSize ?? responseData?.PageSize ?? pageSize)
        const responseTotalItems = Number(responseData?.totalItems ?? responseData?.TotalItems ?? source.length)
        const fallbackTotalPages = Math.max(1, Math.ceil(responseTotalItems / Math.max(1, responsePageSize)))
        const responseTotalPages = Number(responseData?.totalPages ?? responseData?.TotalPages ?? fallbackTotalPages)

        pagination.value.page = Number.isFinite(responsePage) && responsePage > 0 ? responsePage : page
        pagination.value.pageSize = Number.isFinite(responsePageSize) && responsePageSize > 0 ? responsePageSize : pageSize
        pagination.value.totalItems = Number.isFinite(responseTotalItems) && responseTotalItems >= 0
          ? responseTotalItems
          : source.length
        pagination.value.totalPages = Number.isFinite(responseTotalPages) && responseTotalPages > 0
          ? responseTotalPages
          : fallbackTotalPages
      } finally {
        loadingList.value = false
      }
    }

    function onFilterFilialChanged(value) {
      if (!canViewOtherFiliais.value) {
        const filialPermitida = loggedUserFilialId.value || toIntId(filters.value.filialId)
        filters.value.filialId = filialPermitida || null
        pagination.value.page = 1
        fetchEstoquesFiliais()
        return
      }

      const filialSanitizada = toIntId(value)
      filters.value.filialId = filialSanitizada || null
      pagination.value.page = 1
      fetchEstoquesFiliais()
    }

    function onFilterStatusChanged(value) {
      const statusSanitizado = toIntId(value)
      filters.value.estoqueStatusId = statusSanitizado || null
      pagination.value.page = 1
      fetchEstoquesFiliais()
    }

    function onPageChanged(value) {
      const page = Number(value || 1)
      pagination.value.page = page > 0 ? page : 1
      fetchEstoquesFiliais()
    }

    function onPageSizeChanged(value) {
      const pageSize = Number(value || pagination.value.pageSize)
      pagination.value.pageSize = pageSize > 0 ? pageSize : 20
      pagination.value.page = 1
      fetchEstoquesFiliais()
    }

    function canDeleteEstoqueItem(item) {
      return Number(toDecimal(item?.quantidadeAtual ?? 0)) === 0
    }

    function openDeleteDialog(item) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir itens de estoque.', 'warning')
        return
      }

      if (!canDeleteEstoqueItem(item)) {
        showSnackbar('Exclusao permitida apenas para itens com estoque zerado.', 'warning')
        return
      }

      const itemId = Number(item?.id || 0)
      const itemTenantId = Number(item?.tenantId || 0)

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
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao do item de estoque.', 'error')
      }
    }

    const filteredAndSortedItems = computed(() => {
      const insumoTermo = clean(filters.value.insumoTermo).toLowerCase()
      const statusFilter = toIntId(filters.value.estoqueStatusId)

      const filtered = items.value.filter((item) => {
        const insumoLabel = getInsumoDescricao(item.insumoId).toLowerCase()
        const insumoOk = !insumoTermo || insumoLabel.includes(insumoTermo)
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

        if (key === 'insumoId') {
          return getInsumoDescricao(a.insumoId).localeCompare(getInsumoDescricao(b.insumoId), 'pt-BR') * dir
        }

        if (key === 'unidade') {
          return String(a.unidade || '').localeCompare(String(b.unidade || ''), 'pt-BR') * dir
        }

        if (['id', 'tenantId', 'codigo', 'filialId', 'estoqueStatusId', 'quantidadeAtual', 'custoTotal', 'custoMedio', 'estoqueMinimo', 'estoqueIdeal'].includes(key)) {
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

    function formatNumber(value) {
      return Number(toDecimal(value)).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
    }

    function getEstoqueStatusLabel(statusId) {
      const key = Number(statusId || 0)
      const fromApi = estoqueStatusOptions.value.find((item) => Number(item.value) === key)
      if (fromApi?.title) return fromApi.title

      if (key === 1) return 'Ideal'
      if (key === 2) return 'Atencao'
      if (key === 3) return 'Critico'

      return '-'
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
      await fetchFiliais()
      await fetchEstoqueStatus()

      const defaultFilialId = canViewOtherFiliais.value
        ? (toIntId(props.initialContext.filialId) || resolveDefaultFilialId())
        : (loggedUserFilialId.value || resolveDefaultFilialId())
      if (defaultFilialId) {
        filters.value.filialId = defaultFilialId
        filialId.value = defaultFilialId
      }

      filters.value.estoqueStatusId = toIntId(props.initialContext.statusId) || null
      await fetchEstoquesFiliais()
    })

    return {
      loadingDelete,
      loadingList,
      loadingFiliais,
      loadingStatus,
      loadingMovimentoTipos,
      loadingMovimentoInsumos,
      loadingMovimentoFornecedores,
      loadingMovimentoSave,
      canCreateMovimento,
      canViewOtherFiliais,
      showFornecedorField,
      isMovimentoTipoSelected,
      isDeleteDialogOpen,
      isMovimentoDialogOpen,
      snackbar,
      filialId,
      items,
      filters,
      movimentoForm,
      movimentoItens,
      pagination,
      paginationSummary,
      pageSizeOptions,
      filialOptions,
      estoqueStatusOptions,
      movimentoTipoOptions,
      movimentoInsumoOptions,
      movimentoFornecedorOptions,
      movimentoFilialTransferenciaOptions,
      selectedMovimentoInsumoQuantidadeLabel,
      onFilterFilialChanged,
      onFilterStatusChanged,
      onPageChanged,
      onPageSizeChanged,
      openMovimentoDialog,
      closeMovimentoDialog,
      onMovimentoFilialChanged,
      onMovimentoTipoChanged,
      onMovimentoInsumoChanged,
      addMovimentoItem,
      removeMovimentoItem,
      saveMovimentoDraft,
      canDeleteEstoqueItem,
      canRead,
      canSave,
      canEdit,
      canDelete,
      filteredAndSortedItems,
      toIntId,
      fetchEstoquesFiliais,
      openDeleteDialog,
      confirmDeleteItem,
      cancelDeleteItem,
      deleteItem,
      getFilialDescricao,
      getInsumoDescricao,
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

.toolbar-row {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.section-title {
  color: var(--primary);
  font-weight: 700;
  margin-bottom: 8px;
}

.movement-actions {
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
}

.stock-quantity-label {
  color: var(--muted);
  font-size: 14px;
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

.pagination-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  flex-wrap: wrap;
}

.pagination-summary {
  color: var(--muted);
  font-size: 13px;
}

.pagination-controls {
  display: flex;
  align-items: center;
  gap: 8px;
  flex-wrap: wrap;
}

.page-size-select {
  min-width: 170px;
}

@media (max-width: 600px) {
  .toolbar-row {
    flex-direction: column;
  }

  .toolbar-row .v-btn {
    width: 100%;
    min-height: 44px;
  }

  .movement-actions .v-btn {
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

  .pagination-row {
    flex-direction: column;
    align-items: stretch;
  }

  .pagination-controls {
    justify-content: space-between;
  }

  .page-size-select {
    min-width: 100%;
  }
}
</style>
