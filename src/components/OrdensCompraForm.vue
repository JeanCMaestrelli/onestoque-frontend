<template>
  <div>
    <v-alert v-if="!canRead" type="warning" variant="tonal">Você não tem permissão para consultar ordens de compra.</v-alert>
    <template v-else>
      <div class="toolbar-row mb-4">
        <v-btn v-if="canOperate" color="primary" prepend-icon="mdi-plus" :disabled="busy || loadingOptions" @click="openCreate">Nova ordem de compra</v-btn>
        <v-btn color="primary" variant="tonal" :loading="loadingList" @click="fetchList">Atualizar lista</v-btn>
      </div>
      <v-row>
        <v-col cols="12" md="4"><v-select v-model="filterFilial" :items="filiais" item-title="nome" item-value="id" label="Filial" variant="outlined" density="comfortable" :disabled="!auth.canViewOtherFiliais || busy" @update:model-value="resetPage" /></v-col>
        <v-col cols="12" md="4"><v-select v-model="filterStatus" :items="statusOptions" item-title="status" item-value="id" label="Status" clearable variant="outlined" density="comfortable" @update:model-value="resetPage" /></v-col>
        <v-col cols="12" md="4"><v-switch v-model="showDeleted" label="Exibir ordens excluídas" color="primary" inset hide-details :disabled="busy" @update:model-value="resetPage" /></v-col>
      </v-row>
      <v-alert v-if="!canOperate" type="info" variant="tonal" class="mb-4">Consulta disponível. A permissão de aprovação de ordens de compra é necessária para operar as ordens.</v-alert>
      <v-card elevation="4">
        <v-card-title class="table-title">Ordens de compra</v-card-title>
        <v-card-text>
          <v-progress-linear v-if="loadingList" indeterminate color="primary" class="mb-3" />
          <v-table class="desktop-only" density="comfortable">
            <thead><tr><th>Código</th><th>Fornecedor</th><th>Status</th><th>Total pedido</th><th>Criado em</th><th>Aprovado em</th><th>Encerrado em</th><th>Ações</th></tr></thead>
            <tbody>
              <tr v-for="item in orders" :key="item.id" class="clickable-row" @click="openDetail(item.id)">
                <td>{{ item.codigo }} <v-chip v-if="item.deleted" size="small" color="error" variant="tonal">Excluída</v-chip></td><td>{{ item.fornecedor }}</td><td><v-chip size="small" :color="statusColor(item.ordemCompraStatusId)" variant="tonal">{{ item.status }}</v-chip></td>
                <td>{{ money(item.total) }}</td><td>{{ date(item.createdAt) }}</td><td>{{ date(item.aprovadoAt) }}</td><td>{{ date(item.fechadoAt) }}</td>
                <td><div class="action-buttons" @click.stop>
                  <v-btn icon="mdi-eye-outline" size="small" variant="text" color="primary" aria-label="Consultar ordem" title="Consultar ordem" :disabled="busy" @click="openDetail(item.id)" />
                  <v-btn v-if="canOperate && !item.deleted && item.ordemCompraStatusId === 1" icon="mdi-pencil" size="small" variant="text" color="primary" aria-label="Editar ordem" title="Editar ordem" :disabled="busy" @click="openEdit(item.id)" />
                  <v-btn v-if="canOperate && !item.deleted && item.ordemCompraStatusId === 1" icon="mdi-check" size="small" variant="text" color="success" aria-label="Aprovar ordem" title="Aprovar ordem" :disabled="busy" @click="askAction('aprovar', item)" />
                  <v-btn v-if="canOperate && !item.deleted && item.ordemCompraStatusId === 2" icon="mdi-package-variant-closed-check" size="small" variant="text" color="primary" aria-label="Conferir recebimento" title="Conferir recebimento" :disabled="busy" @click="openDetail(item.id)" />
                  <v-btn v-if="canOperate && !item.deleted && item.ordemCompraStatusId === 2" icon="mdi-lock-outline" size="small" variant="text" color="primary" aria-label="Fechar ordem" title="Fechar ordem" :disabled="busy" @click="askAction('fechar', item)" />
                  <v-btn v-if="canOperate && !item.deleted && !item.fechadoAt" icon="mdi-cancel" size="small" variant="text" color="error" aria-label="Cancelar ordem" title="Cancelar ordem" :disabled="busy || item.temRecebimento" @click="askAction('cancelar', item)" />
                  <v-btn v-if="canOperate && !item.deleted && item.ordemCompraStatusId === 1" icon="mdi-delete-outline" size="small" variant="text" color="error" aria-label="Excluir ordem" title="Excluir ordem" :disabled="busy" @click="askAction('excluir', item)" />
                </div></td>
              </tr>
              <tr v-if="!orders.length && !loadingList"><td colspan="8" class="empty-cell">Nenhuma ordem encontrada.</td></tr>
            </tbody>
          </v-table>
          <div class="mobile-only">
            <v-card v-for="item in orders" :key="item.id" variant="outlined" class="mb-3">
              <v-card-title>OC {{ item.codigo }} · {{ item.fornecedor }} <v-chip v-if="item.deleted" size="small" color="error" variant="tonal">Excluída</v-chip></v-card-title>
              <v-card-text><v-chip size="small" :color="statusColor(item.ordemCompraStatusId)" variant="tonal">{{ item.status }}</v-chip><p class="mt-2">{{ money(item.total) }} · {{ date(item.createdAt) }}</p></v-card-text>
              <v-card-actions><v-btn color="primary" @click="openDetail(item.id)">Consultar / conferir</v-btn><v-btn v-if="canOperate && !item.deleted && item.ordemCompraStatusId === 1" color="primary" @click="openEdit(item.id)">Editar</v-btn></v-card-actions>
            </v-card>
            <v-alert v-if="!orders.length && !loadingList" type="info" variant="tonal">Nenhuma ordem encontrada.</v-alert>
          </div>
          <div class="pagination-row mt-4">
            <span>{{ totalItems }} ordem(ns)</span>
            <v-select v-model="pageSize" :items="[10, 20, 50, 100]" label="Itens por página" hide-details density="compact" variant="outlined" class="page-size" @update:model-value="resetPage" />
            <v-pagination v-model="page" :length="Math.max(1, totalPages)" :total-visible="4" :disabled="loadingList" @update:model-value="fetchList" />
          </div>
        </v-card-text>
      </v-card>
    </template>

    <v-dialog v-model="formOpen" max-width="1050" persistent scrollable>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="ORDENS DE COMPRA" :title="draft.id ? 'Editar ordem de compra' : 'Nova ordem de compra'" icon="mdi-cart-outline" badge="Pendente" />
        <v-card-text>
          <p class="description mb-5">Selecione a filial, o fornecedor e os insumos que deseja comprar.</p>
          <v-row>
            <v-col cols="12" md="6"><v-select v-model="draft.filialId" :items="filiais" item-title="nome" item-value="id" label="Filial" variant="outlined" density="comfortable" :disabled="busy || !auth.canViewOtherFiliais" @update:model-value="changeCatalog" /></v-col>
            <v-col cols="12" md="6"><v-select v-model="draft.fornecedorId" :items="fornecedores" item-title="nome" item-value="id" label="Fornecedor" variant="outlined" density="comfortable" :disabled="busy" @update:model-value="changeCatalog" /></v-col>
          </v-row>
          <v-divider class="mb-5" />
          <v-row>
            <v-col cols="12" md="6"><v-select v-model="input.insumoId" :items="availableInsumos" item-title="nome" item-value="id" label="Insumo do fornecedor" variant="outlined" density="comfortable" :loading="loadingCatalog" :disabled="busy || !draft.fornecedorId" no-data-text="Nenhum insumo vinculado disponível" @update:model-value="selectInsumo" /></v-col>
            <v-col cols="6" md="3"><v-text-field :model-value="input.quantidade" @update:model-value="input.quantidade = formatDecimalTyping($event)" label="Quantidade pedida" inputmode="decimal" placeholder="0,00" variant="outlined" density="comfortable" :disabled="busy || !selectedInsumo" /></v-col>
            <v-col cols="6" md="3"><v-text-field :model-value="selectedInsumo ? money(input.preco) : ''" label="Valor unitário" readonly variant="outlined" density="comfortable" :disabled="busy || !selectedInsumo" /></v-col>
          </v-row>
          <div v-if="selectedInsumo" class="stock-summary mb-4">
            <span>Em estoque: <strong>{{ quantity(selectedInsumo.quantidadeAtual) }} {{ selectedInsumo.unidade }}</strong></span>
            <span>Mínimo: <strong>{{ quantity(selectedInsumo.estoqueMinimo) }}</strong></span>
            <span>Ideal: <strong>{{ quantity(selectedInsumo.estoqueIdeal) }}</strong></span>
            <v-chip size="small" :color="indicatorColor(selectedInsumo.estoqueStatusId)" variant="tonal">{{ indicatorLabel(selectedInsumo.estoqueStatusId) }}</v-chip>
          </div>
          <v-btn color="primary" variant="tonal" prepend-icon="mdi-plus" :disabled="busy || !selectedInsumo" @click="addItem">Adicionar item</v-btn>
          <v-table class="mt-4" density="comfortable">
            <thead><tr><th>Insumo</th><th>Unidade</th><th>Quantidade pedida</th><th>Valor unitário</th><th>Total</th><th>Ação</th></tr></thead>
            <tbody><tr v-for="(item, index) in draft.itens" :key="item.insumoId"><td>{{ item.nome }}</td><td>{{ item.unidade }}</td><td>{{ quantity(item.quantidadeSolicitada) }}</td><td>{{ money(item.precoUnitario) }}</td><td>{{ money(item.quantidadeSolicitada * item.precoUnitario) }}</td><td><v-btn icon="mdi-delete-outline" variant="text" color="error" size="small" aria-label="Remover item" :disabled="busy" @click="draft.itens.splice(index, 1)" /></td></tr>
              <tr v-if="!draft.itens.length"><td colspan="6" class="empty-cell">Adicione os insumos à ordem.</td></tr></tbody>
          </v-table>
          <div class="text-right my-4"><strong>Total: {{ money(draft.itens.reduce((sum, x) => sum + x.quantidadeSolicitada * x.precoUnitario, 0)) }}</strong></div>
          <v-textarea v-model="draft.observacao" label="Observação" variant="outlined" rows="2" maxlength="2000" :disabled="busy" />
        </v-card-text>
        <v-divider />
        <v-card-actions class="modal-actions"><v-btn variant="text" color="primary" :disabled="busy" @click="formOpen = false">Fechar</v-btn><v-btn color="primary" variant="flat" class="generic-dialog-primary" :loading="busy" :disabled="!canOperate || !draft.itens.length || loadingCatalog" @click="saveDraft">Salvar ordem</v-btn></v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="detailOpen" max-width="1200" persistent scrollable>
      <v-card v-if="detail" class="generic-dialog-card">
        <GenericModalHeader eyebrow="ORDENS DE COMPRA" :title="`Ordem de compra ${detail.ordem.codigo}`" icon="mdi-clipboard-check-outline" :badge="detail.status" />
        <v-card-text>
          <div class="order-summary"><span><strong>Filial:</strong> {{ detail.filial }}</span><span><strong>Fornecedor:</strong> {{ detail.fornecedor }}</span><span><strong>Criada em:</strong> {{ date(detail.ordem.createdAt) }}</span><span v-if="detail.ordem.fechadoAt"><strong>Encerrada em:</strong> {{ date(detail.ordem.fechadoAt) }}</span></div>
          <v-alert v-if="detail.ordem.deleted" type="warning" variant="tonal" class="mt-4">Ordem excluída em {{ date(detail.ordem.deletedAt) }}. Disponível apenas para consulta do cadastro e do histórico.</v-alert>
          <p v-if="detail.ordem.observacao" class="description my-3">{{ detail.ordem.observacao }}</p>
          <div class="toolbar-row my-4" v-if="canOperate && !detail.ordem.deleted && !detail.ordem.fechadoAt">
            <v-btn v-if="detail.ordem.ordemCompraStatusId === 1" color="primary" variant="tonal" :disabled="busy" @click="askAction('aprovar', detail.ordem)">Aprovar ordem</v-btn>
            <v-btn v-if="detail.ordem.ordemCompraStatusId === 1" color="primary" variant="tonal" :disabled="busy" @click="openEdit(detail.ordem.id)">Editar</v-btn>
            <v-btn v-if="detail.ordem.ordemCompraStatusId === 1" color="error" variant="text" :disabled="busy" @click="askAction('excluir', detail.ordem)">Excluir</v-btn>
            <v-btn color="error" variant="text" :disabled="busy || hasDraftChanges || detail.itens.some(x => x.quantidadeRecebida > 0)" @click="askAction('cancelar', detail.ordem)">Cancelar ordem</v-btn>
            <v-btn v-if="detail.ordem.ordemCompraStatusId === 2" color="primary" variant="tonal" :disabled="busy || hasDraftChanges" @click="askAction('fechar', detail.ordem)">Fechar ordem</v-btn>
          </div>
          <v-alert v-if="canReceive" type="info" variant="tonal" class="mb-4">Informe a quantidade recebida ou cancele o item inteiro e clique em OK. Salve a sessão para registrar a conferência e a entrada dos itens recebidos. O status final será definido ao fechar a ordem.</v-alert>
          <v-alert v-if="retrySession" type="warning" variant="tonal" class="mb-4">A confirmação desta sessão ainda não foi obtida. Tente salvá-la novamente para consultar o resultado sem duplicar a entrada.</v-alert>
          <v-tabs v-model="detailTab" color="primary"><v-tab value="itens">Itens e conferência</v-tab><v-tab value="historico">Histórico</v-tab></v-tabs>
          <div v-if="detailTab === 'itens'" class="mt-4">
            <v-table density="comfortable">
              <thead><tr><th>Insumo</th><th>Quantidade pedida</th><th>Quantidade recebida</th><th>Cancelar item</th><th>Observação</th><th>Conferência</th></tr></thead>
              <tbody><tr v-for="item in receivingItems" :key="item.id">
                <td>{{ item.insumo }}<small class="d-block description">{{ item.unidade }} · {{ money(item.precoUnitario) }}</small></td>
                <td>{{ quantity(item.quantidadeSolicitada) }}</td>
                <td v-if="item.conferido || !canReceive">{{ item.conferido ? quantity(item.quantidadeRecebida) : 'Não conferido' }}</td>
                <td v-else><v-text-field :model-value="item.entrada" @update:model-value="item.entrada = formatDecimalTyping($event)" :aria-label="`Quantidade recebida de ${item.insumo}`" inputmode="decimal" placeholder="0,00" density="compact" variant="outlined" hide-details class="quantity-field" :disabled="receiptLocked || item.cancelar || item.ok" /></td>
                <td v-if="!item.conferido && canReceive"><v-checkbox v-model="item.cancelar" :aria-label="`Cancelar item ${item.insumo}`" hide-details density="compact" :disabled="receiptLocked || item.ok" @update:model-value="item.entrada = ''" /></td>
                <td v-else>{{ item.cancelado ? 'Sim' : '—' }}</td>
                <td v-if="!item.conferido && canReceive"><v-text-field v-model="item.nota" label="Observação" density="compact" variant="outlined" hide-details maxlength="2000" class="note-field" :disabled="receiptLocked || item.ok" /></td><td v-else>{{ item.observacao || '—' }}</td>
                <td><v-chip v-if="item.conferido" size="small" :color="item.cancelado ? 'error' : 'success'" variant="tonal">{{ item.cancelado ? 'Cancelado' : 'Conferido' }}</v-chip>
                  <template v-else-if="canReceive"><v-btn v-if="!item.ok" color="primary" variant="tonal" size="small" :disabled="receiptLocked" @click="checkItem(item)">OK</v-btn><div v-else class="action-buttons"><v-chip size="small" color="info" variant="tonal">Pronto para salvar</v-chip><v-btn icon="mdi-undo" variant="text" size="small" :disabled="receiptLocked" aria-label="Reabrir conferência ainda não salva" @click="item.ok = false" /></div></template><span v-else>Não conferido</span>
                </td>
              </tr></tbody>
            </v-table>
          </div>
          <div v-else class="mt-4">
            <v-expansion-panels variant="accordion">
              <v-expansion-panel v-for="event in detail.historico" :key="event.id">
                <v-expansion-panel-title>{{ eventLabel(event.acao) }} · {{ date(event.createdAt) }} · {{ event.usuario }}<span v-if="event.movimentoCodigo != null" class="ml-2">· Movimento #{{ event.movimentoCodigo }}</span></v-expansion-panel-title>
                <v-expansion-panel-text><p v-if="snapshot(event).motivo" class="mb-3">{{ snapshot(event).motivo }}</p>
                  <v-table density="compact"><thead><tr><th>Insumo</th><th>Pedida</th><th>Recebida</th><th>Estado naquele momento</th></tr></thead><tbody><tr v-for="item in snapshot(event).itens || []" :key="item.id"><td>{{ detail.itens.find(x => x.insumoId === item.insumoId)?.insumo || `Insumo #${item.insumoId}` }}</td><td>{{ quantity(item.quantidadeSolicitada) }}</td><td>{{ quantity(item.quantidadeRecebida) }}</td><td>{{ item.deleted ? 'Excluído' : item.cancelado ? 'Cancelado' : item.conferido ? 'Conferido' : 'Não conferido' }}</td></tr></tbody></v-table>
                </v-expansion-panel-text>
              </v-expansion-panel>
            </v-expansion-panels>
          </div>
        </v-card-text>
        <v-divider />
        <v-card-actions class="modal-actions">
          <v-btn variant="text" color="primary" :disabled="busy" @click="closeDetail">Fechar consulta</v-btn>
          <v-btn v-if="canReceive" variant="text" color="primary" :disabled="busy || !hasDraftChanges" @click="discardSession">Descartar alterações</v-btn>
          <v-btn v-if="canReceive" variant="flat" color="primary" class="generic-dialog-primary" :loading="busy" :disabled="!retrySession && !receivingItems.some(x => x.ok)" @click="saveSession">{{ retrySession ? 'Tentar salvar sessão novamente' : 'Salvar sessão' }}</v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-dialog v-model="confirmationOpen" max-width="540" persistent>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CONFIRMAÇÃO" :title="confirmation.title" icon="mdi-help-circle-outline" />
        <v-card-text><p class="description">{{ confirmation.message }}</p><v-textarea v-if="confirmation.action === 'cancelar'" v-model="confirmation.motivo" label="Motivo do cancelamento (opcional)" maxlength="2000" rows="3" variant="outlined" class="mt-4" :disabled="busy" /></v-card-text>
        <v-card-actions class="modal-actions"><v-btn variant="text" color="primary" :disabled="busy" @click="confirmationOpen = false">Voltar</v-btn><v-btn color="primary" variant="flat" class="generic-dialog-primary" :loading="busy" @click="confirmAction">Confirmar</v-btn></v-card-actions>
      </v-card>
    </v-dialog>
    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="6000" location="top" role="status" aria-live="polite">{{ snackbar.text }}<template #actions><v-btn variant="text" @click="snackbar.show = false">Fechar</v-btn></template></v-snackbar>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useApiRequest } from '@/composables/useApiRequest'
import { SCREEN_KEYS, formatCurrency as money, formatDecimalToPtBr as quantity, formatDecimalTyping, toDecimal } from '@/helpers'
import api from '@/stores/axios'

const props = defineProps({ initialContext: { type: Object, default: () => ({}) } })
const auth = useAuthStore()
const canOperate = computed(() => auth.canApproveOC)
const canRead = computed(() => canOperate.value || auth.hasScreenAccess(SCREEN_KEYS.CAD_OC))
const base = computed(() => `/api/OrdensCompra/tenant/${Number(auth.tenantId)}`)
const ownBranch = computed(() => Number(auth.user?.filialId ?? auth.user?.FilialId ?? auth.permissionClaims?.FilialId ?? 0))
const snackbar = ref({ show: false, text: '', color: 'error' })
function notify(text, color = 'error') { snackbar.value = { show: true, text, color } }
const { requestApi } = useApiRequest(notify)
const filiais = ref([]), fornecedores = ref([]), statusOptions = ref([]), orders = ref([])
const filterFilial = ref(props.initialContext.filialId || ownBranch.value || null), filterStatus = ref(props.initialContext.statusId || null)
const showDeleted = ref(false)
const page = ref(1), pageSize = ref(20), totalItems = ref(0), totalPages = ref(1)
const loadingOptions = ref(false), loadingList = ref(false), loadingCatalog = ref(false), busy = ref(false)
const formOpen = ref(false), detailOpen = ref(false), confirmationOpen = ref(false), detailTab = ref('itens')
const draft = ref({}), input = ref({}), catalog = ref([]), detail = ref(null), receivingItems = ref([]), retrySession = ref(null)
const confirmation = ref({})
let catalogVersion = 0, listVersion = 0
const selectedInsumo = computed(() => catalog.value.find(x => x.id === input.value.insumoId))
const availableInsumos = computed(() => catalog.value.filter(x => !draft.value.itens?.some(i => i.insumoId === x.id)))
const canReceive = computed(() => canOperate.value && !detail.value?.ordem.deleted && detail.value?.ordem.ordemCompraStatusId === 2 && !detail.value?.ordem.fechadoAt)
const receiptLocked = computed(() => busy.value || !!retrySession.value)
const hasDraftChanges = computed(() => !!retrySession.value || receivingItems.value.some(x => !x.conferido && (x.ok || x.cancelar || x.entrada !== '' || x.nota !== (x.observacao || ''))))
const date = value => value ? new Date(value).toLocaleString('pt-BR') : '—'
const statusColor = id => ({ 1: 'warning', 2: 'info', 3: 'warning', 4: 'success', 5: 'error' }[id] || 'default')
const indicatorLabel = id => ({ 1: 'Ideal', 2: 'Atenção', 3: 'Crítico' }[id] || '—')
const indicatorColor = id => ({ 1: 'success', 2: 'warning', 3: 'error' }[id] || 'default')
const eventLabel = action => ({ Criacao: 'Criação', Edicao: 'Edição', Aprovacao: 'Aprovação', Recebimento: 'Sessão de recebimento', Fechamento: 'Fechamento', Cancelamento: 'Cancelamento', Exclusao: 'Exclusão' }[action] || action)
function snapshot(event) { try { return JSON.parse(event.snapshot) } catch { return {} } }
function validNumber(value, positive = false) {
  if (value === '' || value === null || value === undefined) return false
  const n = Number(value)
  return Number.isFinite(n) && n >= (positive ? 0.01 : 0) && n <= 1000000000 && Math.abs(n * 100 - Math.round(n * 100)) < 0.00001
}

onMounted(async () => {
  if (!canRead.value) return
  loadingOptions.value = true
  const r = await requestApi(() => api.get(`${base.value}/opcoes`))
  loadingOptions.value = false
  if (!r.ok) return
  filiais.value = r.data.filiais; fornecedores.value = r.data.fornecedores; statusOptions.value = r.data.status
  if (!filiais.value.some(x => x.id === filterFilial.value)) filterFilial.value = filiais.value[0]?.id || null
  await fetchList()
  if (props.initialContext.id) await openDetail(props.initialContext.id)
  else if (props.initialContext.criar) openCreate()
})
async function fetchList() {
  if (!filterFilial.value || !canRead.value) return
  const version = ++listVersion
  loadingList.value = true
  const r = await requestApi(() => api.get(`${base.value}/filial/${filterFilial.value}`, { params: { page: page.value, pageSize: pageSize.value, statusId: filterStatus.value, incluirExcluidas: showDeleted.value } }))
  if (version !== listVersion) return
  loadingList.value = false
  if (r.ok) { orders.value = r.data.items; totalItems.value = r.data.totalItems; totalPages.value = r.data.totalPages }
  else orders.value = []
}
function resetPage() { page.value = 1; fetchList() }
function openCreate() {
  if (!canOperate.value) return
  catalogVersion++; loadingCatalog.value = false
  draft.value = { id: null, versao: 0, filialId: filterFilial.value, fornecedorId: null, observacao: '', itens: [] }
  catalog.value = []; input.value = { insumoId: null, quantidade: '', preco: '' }; formOpen.value = true
}
async function loadCatalog() {
  const version = ++catalogVersion
  catalog.value = []; input.value = { insumoId: null, quantidade: '', preco: '' }
  loadingCatalog.value = false
  if (!draft.value.filialId || !draft.value.fornecedorId) return
  loadingCatalog.value = true
  const r = await requestApi(() => api.get(`${base.value}/filial/${draft.value.filialId}/fornecedor/${draft.value.fornecedorId}/insumos`))
  if (version !== catalogVersion) return
  loadingCatalog.value = false
  if (r.ok) catalog.value = r.data
}
function changeCatalog() { draft.value.itens = []; loadCatalog() }
function selectInsumo() { input.value.preco = selectedInsumo.value?.custo ?? ''; input.value.quantidade = '' }
function addItem() {
  const quantidade = toDecimal(input.value.quantidade)
  if (!selectedInsumo.value || !validNumber(quantidade, true) || !validNumber(input.value.preco)) return notify('Informe uma quantidade positiva e um valor unitário válido, com até duas casas decimais.')
  if (draft.value.itens.some(x => x.insumoId === input.value.insumoId)) return notify('Este insumo já está na ordem.')
  draft.value.itens.push({ insumoId: selectedInsumo.value.id, nome: selectedInsumo.value.nome, unidade: selectedInsumo.value.unidade, quantidadeSolicitada: quantidade, precoUnitario: Number(input.value.preco) })
  input.value = { insumoId: null, quantidade: '', preco: '' }
}
async function openEdit(id) {
  if (!canOperate.value || busy.value) return
  busy.value = true
  const r = await requestApi(() => api.get(`${base.value}/${id}`)); busy.value = false
  if (!r.ok) return
  if (r.data.ordem.deleted || r.data.ordem.fechadoAt || r.data.ordem.ordemCompraStatusId !== 1) return notify('Somente ordens pendentes podem ser editadas.')
  detailOpen.value = false
  draft.value = { id, versao: r.data.ordem.versao, filialId: r.data.ordem.filialId, fornecedorId: r.data.ordem.fornecedorId, observacao: r.data.ordem.observacao || '', itens: r.data.itens.map(x => ({ insumoId: x.insumoId, nome: x.insumo, unidade: x.unidade, quantidadeSolicitada: x.quantidadeSolicitada, precoUnitario: x.precoUnitario })) }
  formOpen.value = true; await loadCatalog()
}
async function saveDraft() {
  if (busy.value || !canOperate.value) return
  if (!draft.value.filialId || !draft.value.fornecedorId || !draft.value.itens.length) return notify('Selecione a filial, o fornecedor e inclua os insumos.')
  busy.value = true
  const payload = { filialId: draft.value.filialId, fornecedorId: draft.value.fornecedorId, observacao: draft.value.observacao, versao: draft.value.versao, itens: draft.value.itens.map(({ insumoId, quantidadeSolicitada, precoUnitario }) => ({ insumoId, quantidadeSolicitada, precoUnitario })) }
  const r = await requestApi(() => draft.value.id ? api.put(`${base.value}/${draft.value.id}`, payload) : api.post(base.value, payload), { showSuccess: true })
  busy.value = false
  if (r.ok) { formOpen.value = false; filterFilial.value = draft.value.filialId; await fetchList() }
}
function setDetail(data) {
  detail.value = data; retrySession.value = null
  receivingItems.value = data.itens.map(x => ({ ...x, entrada: '', cancelar: false, ok: false, nota: x.observacao || '' }))
}
async function openDetail(id) {
  if (busy.value) return
  busy.value = true
  const r = await requestApi(() => api.get(`${base.value}/${id}`, { params: { incluirExcluidas: showDeleted.value } })); busy.value = false
  if (r.ok) { setDetail(r.data); detailTab.value = 'itens'; detailOpen.value = true }
}
function checkItem(item) {
  if (receiptLocked.value || item.conferido) return
  if (!item.cancelar && (!String(item.entrada ?? '').trim() || !validNumber(toDecimal(item.entrada)))) return notify('Informe a quantidade efetivamente recebida, inclusive zero se nada chegou, ou cancele o item inteiro.')
  item.ok = true
}
function closeDetail() {
  if (hasDraftChanges.value) return askAction('descartarFechar', detail.value.ordem)
  detailOpen.value = false
}
function discardSession() { askAction('descartar', detail.value.ordem) }
async function saveSession() {
  if (!canReceive.value || busy.value) return
  if (!retrySession.value) {
    const selected = receivingItems.value.filter(x => x.ok && !x.conferido)
    if (!selected.length) return notify('Clique em OK nos itens que deseja salvar nesta sessão.')
    retrySession.value = { sessaoId: crypto.randomUUID(), versao: detail.value.ordem.versao, itens: selected.map(x => ({ id: x.id, cancelado: x.cancelar, quantidadeRecebida: x.cancelar ? null : toDecimal(x.entrada), observacao: x.nota || null })) }
  }
  busy.value = true
  const r = await requestApi(() => api.post(`${base.value}/${detail.value.ordem.id}/recebimentos`, retrySession.value), { showSuccess: true })
  busy.value = false
  if (r.ok) { setDetail(r.data); await fetchList() }
  else if (r.error?.response?.status >= 400 && r.error.response.status < 500) {
    retrySession.value = null
    if (r.error.response.status === 409) await openDetail(detail.value.ordem.id)
  }
}
function askAction(action, target) {
  const texts = {
    aprovar: ['Aprovar ordem de compra', 'A ordem passará para A Receber e poderá ser conferida.'],
    fechar: ['Fechar ordem de compra', 'O status final será calculado com base nas quantidades recebidas, cancelamentos e itens não conferidos. A ordem ficará disponível apenas para consulta. Nenhuma nova entrada será gerada.'],
    cancelar: ['Cancelar ordem de compra', 'A ordem será cancelada e encerrada. Esta ação só é permitida enquanto nenhum item tiver sido recebido.'],
    excluir: ['Excluir ordem de compra', 'A ordem pendente será removida da listagem. Seu histórico será preservado.'],
    descartar: ['Descartar conferência não salva', 'Os dados ainda não salvos desta sessão serão descartados. Os recebimentos já registrados permanecerão disponíveis.'],
    descartarFechar: ['Descartar conferência e fechar consulta', 'Os dados ainda não salvos serão descartados. Ao reabrir a ordem, os dados serão consultados novamente.']
  }
  confirmation.value = { action, target, title: texts[action][0], message: texts[action][1], motivo: '' }; confirmationOpen.value = true
}
async function confirmAction() {
  if (busy.value) return
  const { action, target, motivo } = confirmation.value
  if (action.startsWith('descartar')) {
    setDetail(detail.value); confirmationOpen.value = false
    if (action === 'descartarFechar') detailOpen.value = false
    return
  }
  if (!canOperate.value) return
  busy.value = true
  const payload = { versao: target.versao, motivo: motivo || null }
  const r = await requestApi(() => action === 'excluir' ? api.delete(`${base.value}/${target.id}`, { data: payload }) : api.post(`${base.value}/${target.id}/${action}`, payload), { showSuccess: true })
  busy.value = false
  if (r.ok) {
    confirmationOpen.value = false
    if (action === 'excluir') detailOpen.value = false
    else if (detailOpen.value) setDetail(r.data)
    await fetchList()
  }
}
</script>

<style scoped>
.toolbar-row, .action-buttons, .pagination-row, .order-summary, .stock-summary { display: flex; gap: 12px; flex-wrap: wrap; align-items: center; }
.action-buttons { gap: 2px; flex-wrap: nowrap; }
.table-title { color: var(--primary); font-weight: 700; }
.description { color: var(--muted); line-height: 1.5; }
.stock-summary { padding: 16px; border-radius: 12px; background: rgba(16, 38, 71, 0.04); }
.modal-actions { justify-content: flex-end; flex-wrap: wrap; padding: 14px 24px 18px; gap: 8px; }
.pagination-row { justify-content: flex-end; }
.page-size { max-width: 150px; }
.quantity-field { min-width: 135px; }
.note-field { min-width: 170px; }
.empty-cell { text-align: center; color: var(--muted); padding: 20px; }
.clickable-row { cursor: pointer; }
.clickable-row:hover { background: rgba(16, 38, 71, 0.04); }
.mobile-only { display: none; }
@media (max-width: 600px) {
  .desktop-only { display: none; }
  .mobile-only { display: block; }
  .toolbar-row .v-btn { width: 100%; }
  .modal-actions { padding: 12px 18px 16px; }
}
</style>
