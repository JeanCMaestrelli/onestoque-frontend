<template>
  <div>
    <v-alert v-if="!canRead" type="warning" variant="tonal">Seu perfil não permite consultar seções.</v-alert>
    <template v-else>
      <div class="section-toolbar mb-4"><v-btn color="primary" prepend-icon="mdi-plus" :disabled="!canSave || !filialId || busy" @click="openForm()">Nova seção</v-btn><v-btn color="primary" variant="tonal" :loading="loading" @click="load">Atualizar lista</v-btn></div>
      <v-select v-model="filialId" :items="filiais" item-title="nome" item-value="id" label="Filial" variant="outlined" density="comfortable" :disabled="!auth.canViewOtherFiliais || busy" @update:model-value="load" />
      <v-card elevation="4"><v-card-title>Seções da filial</v-card-title><v-card-text>
        <v-table density="comfortable"><thead><tr><th>Código</th><th>Descrição</th><th>Situação</th><th>Saldo</th><th>Expediente</th><th>Ações</th></tr></thead><tbody>
          <tr v-for="item in items" :key="item.id"><td>{{ item.codigo }}</td><td>{{ item.descricao }}</td><td><v-chip size="small" :color="item.isActive ? 'success' : 'warning'" variant="tonal">{{ item.isActive ? 'Ativa' : 'Inativa' }}</v-chip></td><td>{{ item.temSaldo ? 'Possui insumos' : 'Sem saldo' }}</td><td>{{ item.emExpediente ? 'OE aberta' : '—' }}</td><td><div class="action-buttons"><v-btn v-if="canEdit" icon="mdi-pencil" size="small" color="primary" variant="text" title="Editar seção" aria-label="Editar seção" :disabled="busy" @click="openForm(item)" /><v-btn v-if="canDelete" icon="mdi-delete-outline" size="small" color="error" variant="text" title="Excluir seção" aria-label="Excluir seção" :disabled="busy || item.temSaldo || item.emExpediente" @click="deleteTarget = item" /></div></td></tr>
          <tr v-if="!items.length"><td colspan="6" class="text-center pa-4">Nenhuma seção cadastrada nesta filial.</td></tr>
        </tbody></v-table>
      </v-card-text></v-card>
      <v-card class="mt-5" variant="outlined"><v-card-title>Insumos nas seções</v-card-title><v-card-subtitle>Saldo registrado; o consumo do expediente é apurado na conferência.</v-card-subtitle><v-card-text>
        <v-table density="comfortable"><thead><tr><th>Seção</th><th>Insumo</th><th>Quantidade</th><th>Unidade</th></tr></thead><tbody><tr v-for="item in saldos" :key="`${item.secaoId}-${item.codigo}`"><td>{{ item.secao }}</td><td>{{ item.insumo }}</td><td>{{ quantity(item.quantidade) }}</td><td>{{ item.unidade }}</td></tr><tr v-if="!saldos.length"><td colspan="4" class="text-center pa-4">Nenhum saldo nas seções.</td></tr></tbody></v-table>
      </v-card-text></v-card>
    </template>
    <v-dialog v-model="formOpen" max-width="650" persistent><v-card class="generic-dialog-card"><GenericModalHeader eyebrow="SEÇÕES" :title="draft.id ? 'Editar seção' : 'Nova seção'" icon="mdi-view-grid-outline" /><v-card-text class="pt-6"><v-select v-model="draft.filialId" :items="filiais" item-title="nome" item-value="id" label="Filial" variant="outlined" :disabled="!!draft.id || !auth.canViewOtherFiliais || busy" /><v-text-field v-model="draft.descricao" label="Descrição da seção" maxlength="120" counter variant="outlined" :disabled="busy" /><v-switch v-model="draft.isActive" color="primary" label="Seção ativa" :disabled="busy || !!draft.id && (draft.temSaldo || draft.emExpediente)" hide-details /><v-alert v-if="draft.temSaldo || draft.emExpediente" class="mt-3" type="info" variant="tonal">A seção não pode ser inativada enquanto tiver saldo ou participar de uma OE aberta.</v-alert></v-card-text><v-card-actions class="justify-end pa-4"><v-btn :disabled="busy" @click="formOpen = false">Fechar</v-btn><v-btn class="generic-dialog-primary" :loading="busy" :disabled="!draft.descricao?.trim()" @click="save">Salvar seção</v-btn></v-card-actions></v-card></v-dialog>
    <v-dialog :model-value="!!deleteTarget" max-width="500" persistent><v-card><GenericModalHeader eyebrow="CONFIRMAÇÃO" title="Excluir seção" icon="mdi-delete-outline" /><v-card-text class="pt-5">Excluir a seção {{ deleteTarget?.descricao }}? O histórico será preservado.</v-card-text><v-card-actions class="justify-end pa-4"><v-btn :disabled="busy" @click="deleteTarget = null">Voltar</v-btn><v-btn class="generic-dialog-primary" :loading="busy" @click="remove">Confirmar exclusão</v-btn></v-card-actions></v-card></v-dialog>
    <v-snackbar v-model="snackbar.show" :color="snackbar.color">{{ snackbar.text }}</v-snackbar>
  </div>
</template>
<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useApiRequest } from '@/composables/useApiRequest'
import { SCREEN_KEYS, formatDecimalToPtBr as quantity } from '@/helpers'
import api from '@/stores/axios'
const auth = useAuthStore(), key = SCREEN_KEYS.CAD_SECOES
const canRead = computed(() => auth.hasScreenAccess(key)), canSave = computed(() => auth.hasActionPermission(key, 'Salvar')), canEdit = computed(() => auth.hasActionPermission(key, 'Editar')), canDelete = computed(() => auth.hasActionPermission(key, 'Excluir'))
const base = computed(() => `/api/Secoes/tenant/${auth.tenantId}`)
const filiais = ref([]), filialId = ref(null), items = ref([]), saldos = ref([]), loading = ref(false), busy = ref(false), formOpen = ref(false), draft = ref({}), deleteTarget = ref(null), snackbar = ref({show: false})
function notify(text, color='error') { snackbar.value = { show: true, text, color } }
const { requestApi } = useApiRequest(notify)
let sequence = 0
async function load() { if (!filialId.value) return; const seq = ++sequence; loading.value = true; const r = await requestApi(() => api.get(`${base.value}/filial/${filialId.value}`)); if(seq !== sequence) return; loading.value = false; items.value = r.ok ? r.data.itens : []; saldos.value = r.ok ? r.data.saldos : [] }
function openForm(item) { draft.value = item ? {...item} : { filialId: filialId.value, descricao: '', isActive: true }; formOpen.value = true }
async function save() { if (busy.value || !(draft.value.id ? canEdit.value : canSave.value)) return; busy.value = true; const r = await requestApi(() => draft.value.id ? api.put(`${base.value}/${draft.value.id}`, draft.value) : api.post(base.value, draft.value), { showSuccess: true }); busy.value = false; if(r.ok) { formOpen.value = false; await load() } }
async function remove() { if(busy.value || !canDelete.value) return; busy.value = true; const r = await requestApi(() => api.delete(`${base.value}/${deleteTarget.value.id}`), {showSuccess: true}); busy.value = false; if(r.ok) { deleteTarget.value = null; await load() } }
onMounted(async () => { if(!canRead.value) return; const r = await requestApi(() => api.get(`${base.value}/opcoes`)); if(!r.ok) return; filiais.value = r.data.filiais; const own = Number(auth.user?.filialId ?? auth.user?.FilialId ?? auth.permissionClaims?.FilialId); filialId.value = filiais.value.find(x => x.id === own)?.id ?? filiais.value[0]?.id; await load() })
</script>
<style scoped>.section-toolbar { display:flex; gap:12px; flex-wrap:wrap; } .v-card-title { font-weight:700; } .action-buttons { display:flex; gap:2px; flex-wrap:nowrap; }</style>
