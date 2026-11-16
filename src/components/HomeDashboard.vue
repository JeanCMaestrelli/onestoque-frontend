<template>
  <section class="dashboard" aria-label="Painel de gerenciamento da filial">
    <div class="dashboard-toolbar">
      <div><h2>Visão geral da filial</h2><p>Acompanhe o estoque e as pendências da operação.</p></div>
      <div class="dashboard-filters">
        <v-select v-model="filialId" :items="filiais" item-title="nome" item-value="id" label="Filial" variant="outlined" density="compact" hide-details :disabled="loadingBranches || !auth.canViewOtherFiliais || loading" @update:model-value="load" />
        <v-btn variant="tonal" color="primary" prepend-icon="mdi-refresh" :loading="loading" :disabled="!filialId" @click="load">Atualizar</v-btn>
      </div>
    </div>
    <v-alert v-if="error" type="error" variant="tonal" class="mb-4">{{ error }} <v-btn variant="text" @click="initialize">Tentar novamente</v-btn></v-alert>
    <v-alert v-if="!loadingBranches && !filiais.length && !error" type="info" variant="tonal">Nenhuma filial disponível para o seu usuário.</v-alert>
    <v-progress-linear v-if="loading || loadingBranches" indeterminate color="primary" aria-label="Carregando painel" />
    <template v-if="data && !loading">
      <div class="dashboard-metrics">
        <button v-for="card in cards" :key="card.label" type="button" class="metric-card" :class="card.tone" @click="go(card.screen, card.context)">
          <div class="metric-top"><span>{{ card.label }}</span><v-icon :icon="card.icon" size="22" /></div>
          <strong>{{ card.value }}</strong><span class="metric-link">{{ card.description }} <v-icon icon="mdi-arrow-right" size="16" /></span>
        </button>
      </div>
      <div v-if="shortcuts.length" class="dashboard-shortcuts">
        <span>Acesso rápido</span>
        <v-btn v-for="shortcut in shortcuts" :key="shortcut.label" :prepend-icon="shortcut.icon" color="primary" variant="tonal" @click="go(shortcut.screen, shortcut.context)">{{ shortcut.label }}</v-btn>
      </div>
      <div class="dashboard-sections">
        <v-card v-if="data.estoque" variant="outlined" class="dashboard-section">
          <v-card-title>Insumos para reposição</v-card-title>
          <v-card-subtitle>Até 10 insumos, com prioridade para os críticos.</v-card-subtitle>
          <v-card-text>
            <v-table><thead><tr><th>Insumo</th><th>Saldo</th><th>Mínimo</th><th>Ideal</th><th>Indicador</th></tr></thead>
              <tbody><tr v-for="item in data.estoque.reposicao" :key="item.codigo"><td>{{ item.nome }}<small>Código {{ item.codigo }} · {{ item.unidade }}</small></td><td>{{ quantity(item.quantidadeAtual) }}</td><td>{{ quantity(item.estoqueMinimo) }}</td><td>{{ quantity(item.estoqueIdeal) }}</td><td><v-chip size="small" :color="item.statusId === 3 ? 'error' : 'warning'" variant="tonal">{{ item.statusId === 3 ? 'Crítico' : 'Atenção' }}</v-chip></td></tr>
                <tr v-if="!data.estoque.reposicao.length"><td colspan="5" class="dashboard-empty">Nenhum insumo precisa de reposição.</td></tr></tbody>
            </v-table>
          </v-card-text><v-card-actions><v-btn color="primary" @click="go('estoque')">Consultar estoque <v-icon icon="mdi-arrow-right" end /></v-btn></v-card-actions>
        </v-card>
        <v-card v-if="data.movimentos || data.compras || data.expedientes" variant="outlined" class="dashboard-section">
          <v-card-title>Pendências da filial</v-card-title><v-card-subtitle>Registros mais antigos primeiro em cada lista.</v-card-subtitle>
          <v-card-text>
            <template v-if="data.movimentos"><h3>Movimentos aguardando aprovação</h3>
              <button v-for="item in data.movimentos.itens" :key="`m${item.id}`" class="pending-card metric-primary" type="button" @click="go('movimentos', { status: 'Pendente', codigo: item.codigo })">
                <span class="pending-card-icon"><v-icon icon="mdi-clipboard-clock-outline" size="21" /></span>
                <span class="pending-card-content"><strong>Movimento {{ item.codigo }}</strong><small>{{ date(item.createdAt) }}</small></span>
                <v-icon class="pending-card-arrow" icon="mdi-chevron-right" size="20" />
                <span class="pending-card-footer"><v-chip size="x-small" color="warning" variant="tonal">Pendente</v-chip><span>Consultar movimento</span></span>
              </button>
              <p v-if="!data.movimentos.itens.length" class="dashboard-empty">Nenhum movimento pendente.</p>
            </template>
            <template v-if="data.compras"><h3 class="mt-4">Ordens de compra</h3>
              <button v-for="item in data.compras.itens" :key="`c${item.id}`" class="pending-card" :class="item.statusId === 1 ? 'metric-warning' : 'metric-info'" type="button" @click="go('compras', { id: item.id })">
                <span class="pending-card-icon"><v-icon :icon="item.statusId === 1 ? 'mdi-cart-outline' : 'mdi-package-variant-closed-check'" size="21" /></span>
                <span class="pending-card-content"><strong>Ordem de compra {{ item.codigo }}</strong><small>{{ date(item.createdAt) }}</small></span>
                <v-icon class="pending-card-arrow" icon="mdi-chevron-right" size="20" />
                <span class="pending-card-footer"><v-chip size="x-small" :color="item.statusId === 1 ? 'warning' : 'info'" variant="tonal">{{ item.statusId === 1 ? 'Pendente' : 'A Receber' }}</v-chip><span>{{ item.statusId === 1 ? 'Consultar ordem' : 'Consultar recebimento' }}</span></span>
              </button>
              <p v-if="!data.compras.itens.length" class="dashboard-empty">Nenhuma ordem de compra em aberto.</p>
              <v-btn color="primary" variant="text" class="mt-2" @click="go('compras', { statusId: 1 })">Aguardando aprovação: {{ data.compras.pendentes }}</v-btn>
            </template>
            <template v-if="data.expedientes"><h3 class="mt-4">Ordens de expediente</h3>
              <button v-for="item in data.expedientes.itens" :key="`e${item.id}`" class="pending-card" :class="item.statusId === 1 ? 'metric-warning' : 'metric-primary'" type="button" @click="go('expedientes', { id: item.id })">
                <span class="pending-card-icon"><v-icon icon="mdi-clipboard-text-outline" size="21" /></span>
                <span class="pending-card-content"><strong>OE {{ item.codigo }}</strong><small>{{ item.statusId === 1 ? 'Criada' : 'Iniciada' }} em {{ date(item.statusId === 1 ? item.createdAt : item.aprovadoAt) }}</small><small v-if="item.statusId === 2">{{ item.secoesConferidas }} de {{ item.totalSecoes }} seções com prestação de contas concluída</small></span>
                <v-icon class="pending-card-arrow" icon="mdi-chevron-right" size="20" />
                <span class="pending-card-footer"><v-chip size="x-small" :color="item.statusId === 1 ? 'warning' : 'primary'" variant="tonal">{{ item.statusId === 1 ? 'Pendente' : 'Em andamento' }}</v-chip><span>{{ item.statusId === 1 ? 'Consultar solicitação' : item.totalSecoes > 0 && item.secoesConferidas === item.totalSecoes ? 'Aguardando fechamento da filial' : 'Acompanhar seções' }}</span></span>
              </button>
              <p v-if="!data.expedientes.itens.length" class="dashboard-empty">Nenhuma ordem de expediente aberta.</p>
            </template>
          </v-card-text>
        </v-card>
      </div>
      <v-alert v-if="!cards.length" type="info" variant="tonal">Bem-vindo! Seu perfil possui acesso à Home. Os indicadores serão exibidos conforme as permissões de estoque, movimentos, compras e expedientes.</v-alert>
      <p class="dashboard-updated">Atualizado em {{ date(data.atualizadoEm) }} · Dados da filial selecionada</p>
    </template>
  </section>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useApiRequest } from '@/composables/useApiRequest'
import { SCREEN_KEYS, formatDecimalToPtBr as quantity } from '@/helpers'
import api from '@/stores/axios'

const emit = defineEmits(['navigate'])
const auth = useAuthStore()
const { requestApi } = useApiRequest()
const filiais = ref([]), filialId = ref(null), data = ref(null), error = ref(''), loading = ref(false), loadingBranches = ref(false)
const base = computed(() => `/api/Painel/tenant/${Number(auth.tenantId)}`)
const date = value => value ? new Date(value).toLocaleString('pt-BR') : '—'
function go(screen, context = {}) { emit('navigate', { screen, ...context, filialId: filialId.value }) }
const cards = computed(() => {
  const result = []
  if (data.value?.estoque) result.push(
    { label: 'Estoque crítico', value: data.value.estoque.criticos, icon: 'mdi-alert-circle-outline', tone: 'metric-error', description: 'Priorizar reposição', screen: 'estoque', context: { statusId: 3 } },
    { label: 'Estoque em atenção', value: data.value.estoque.atencao, icon: 'mdi-alert-outline', tone: 'metric-warning', description: 'Planejar reposição', screen: 'estoque', context: { statusId: 2 } })
  if (data.value?.movimentos) result.push({ label: 'Movimentos pendentes', value: data.value.movimentos.pendentes, icon: 'mdi-clipboard-clock-outline', tone: 'metric-primary', description: 'Consultar movimentos', screen: 'movimentos', context: { status: 'Pendente' } })
  if (data.value?.compras) result.push({ label: 'Compras a receber', value: data.value.compras.aReceber, icon: 'mdi-package-variant-closed-check', tone: 'metric-info', description: 'Consultar recebimentos', screen: 'compras', context: { statusId: 2 } })
  if (data.value?.expedientes) result.push(
    { label: 'OEs pendentes', value: data.value.expedientes.pendentes, icon: 'mdi-clipboard-clock-outline', tone: 'metric-warning', description: 'Aguardando aprovação', screen: 'expedientes', context: { statusId: 1, id: data.value.expedientes.itens.find(x => x.statusId === 1)?.id } },
    { label: 'Expediente em andamento', value: data.value.expedientes.emAndamento, icon: 'mdi-clipboard-text-outline', tone: 'metric-primary', description: 'Acompanhar seções', screen: 'expedientes', context: { statusId: 2, id: data.value.expedientes.itens.find(x => x.statusId === 2)?.id } })
  return result
})
const shortcuts = computed(() => {
  const result = []
  if (auth.hasScreenAccess(SCREEN_KEYS.CAD_MOVIMENTOS_ESTOQUE) && (auth.hasActionPermission(SCREEN_KEYS.CAD_MOVIMENTOS_ESTOQUE, 'Salvar') || auth.hasActionPermission(SCREEN_KEYS.CAD_MOVIMENTOS_ESTOQUE, 'Editar')))
    result.push({ label: 'Novo movimento', icon: 'mdi-plus', screen: 'movimentos', context: { criar: true } })
  if (auth.canApproveOC) result.push({ label: 'Nova ordem de compra', icon: 'mdi-cart-outline', screen: 'compras', context: { criar: true } })
  if (data.value?.expedientes && (auth.hasScreenAccess(SCREEN_KEYS.CAD_OE) || auth.canApproveOE)) {
    const aberta = data.value.expedientes.itens[0]
    result.push({ label: aberta ? 'Consultar OE' : 'Nova ordem de expediente', icon: 'mdi-clipboard-text-outline', screen: 'expedientes', context: aberta ? { id: aberta.id } : { criar: true } })
  }
  if (auth.hasScreenAccess(SCREEN_KEYS.CAD_ESTOQUE)) result.push({ label: 'Consultar estoque', icon: 'mdi-warehouse', screen: 'estoque', context: {} })
  return result
})
let requestVersion = 0
async function load() {
  const version = ++requestVersion
  data.value = null; error.value = ''
  if (!filialId.value) return
  loading.value = true
  const r = await requestApi(() => api.get(`${base.value}/filial/${filialId.value}`), { errorMessage: 'Não foi possível carregar o painel.' })
  if (version !== requestVersion) return
  loading.value = false
  if (r.ok) data.value = r.data
  else error.value = r.message
}
async function initialize() {
  error.value = ''; loadingBranches.value = true
  const r = await requestApi(() => api.get(`${base.value}/filiais`))
  loadingBranches.value = false
  if (!r.ok) { error.value = r.message; return }
  filiais.value = r.data
  const ownBranch = Number(auth.user?.filialId ?? auth.user?.FilialId ?? auth.permissionClaims?.FilialId)
  if (!filiais.value.some(x => x.id === filialId.value)) filialId.value = filiais.value.find(x => x.id === ownBranch)?.id ?? filiais.value[0]?.id ?? null
  await load()
}
onMounted(initialize)
</script>

<style scoped>
.dashboard { color: var(--primary); }
.dashboard-toolbar, .dashboard-filters, .dashboard-shortcuts { display: flex; align-items: center; gap: 16px; flex-wrap: wrap; }
.dashboard-toolbar { justify-content: space-between; margin-bottom: 24px; }
.dashboard-toolbar h2 { font-size: var(--content-title-font-size); margin-bottom: 4px; }
.dashboard-toolbar p, .dashboard-updated { color: var(--muted); }
.dashboard-filters { flex: 0 1 440px; }
.dashboard-filters .v-select { min-width: 190px; }
.dashboard-metrics { display: grid; grid-template-columns: repeat(auto-fit, minmax(180px, 1fr)); gap: 16px; margin-bottom: 20px; }
.metric-card { text-align: left; padding: 20px; border: 1px solid var(--metric-border); border-radius: 12px; background: var(--metric-bg); color: var(--primary); cursor: pointer; transition: box-shadow .15s; }
.metric-card:hover { box-shadow: 0 4px 12px #10264718; }
.metric-top { display: flex; justify-content: space-between; align-items: center; gap: 8px; }
.metric-top .v-icon { color: var(--metric-color); }
.metric-card > strong { display: block; font-size: 30px; line-height: 1.3; margin: 12px 0; }
.metric-link { font-size: var(--content-table-font-size); display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.metric-error { --metric-bg: #fff5f5; --metric-border: #f4d2d5; --metric-color: #c62828; }
.metric-warning { --metric-bg: #fffbf1; --metric-border: #eadfbc; --metric-color: #926800; }
.metric-primary { --metric-bg: #f3f6fb; --metric-border: #d4deeb; --metric-color: #102647; }
.metric-info { --metric-bg: #f0f8ff; --metric-border: #cce1f5; --metric-color: #1976d2; }
.dashboard-shortcuts { padding: 0 0 24px; gap: 10px; }
.dashboard-shortcuts > span { font-weight: 500; margin-right: 6px; }
.dashboard-sections { display: grid; grid-template-columns: minmax(0, 1.4fr) minmax(0, 1fr); gap: 20px; }
.dashboard-section { min-width: 0; border-color: #10264720; border-radius: 12px; }
.dashboard-section:only-child { grid-column: 1 / -1; }
.dashboard-section h3 { font-size: var(--content-font-size); margin-bottom: 8px; }
.pending-card { width: 100%; display: grid; grid-template-columns: 38px minmax(0, 1fr) 20px; align-items: center; gap: 10px 12px; margin-top: 10px; padding: 14px; text-align: left; border: 1px solid var(--metric-border); border-left: 3px solid var(--metric-color); border-radius: 10px; background: var(--metric-bg); color: var(--primary); cursor: pointer; transition: box-shadow .15s, border-color .15s; }
.pending-card:hover { border-color: var(--metric-color); box-shadow: 0 3px 10px #10264712; }
.pending-card:focus-visible { outline: 2px solid var(--metric-color); outline-offset: 3px; }
.pending-card-icon { display: flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; border: 1px solid var(--metric-border); background: #ffffffb3; color: var(--metric-color); }
.pending-card-content { min-width: 0; overflow-wrap: anywhere; }
.pending-card-content strong { display: block; font-size: var(--content-font-size); font-weight: 600; }
.pending-card-content small { font-size: var(--content-table-font-size); }
.pending-card-arrow { color: var(--metric-color); }
.pending-card-footer { grid-column: 2 / -1; display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 8px; font-size: var(--content-table-font-size); color: var(--metric-color); }
.dashboard small { display: block; color: var(--muted); margin-top: 4px; }
.dashboard-empty { padding: 18px 4px; color: var(--muted); text-align: center; }
.dashboard-updated { margin-top: 20px; font-size: var(--content-table-font-size); }
@media (max-width: 1100px) { .dashboard-sections { grid-template-columns: minmax(0, 1fr); } }
@media (max-width: 600px) { .dashboard-filters { flex-basis: 100%; } .dashboard-metrics { grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 10px; } .metric-card { padding: 14px; } .metric-top { align-items: flex-start; } }
</style>
