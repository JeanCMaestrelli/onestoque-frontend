<template>
  <div class="perfis-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de perfis.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Novo perfil
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingPerfis"
        @click="fetchPerfis"
      >
        Atualizar lista
      </v-btn>

      <v-btn
        v-if="canManagePermissoes"
        color="primary"
        :loading="loadingPermissoesSave"
        :disabled="!selectedPerfilId || !permissoes.length"
        @click="savePermissoes"
      >
        Salvar permissoes
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="860" persistent>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CADASTRO" :title="formDialogTitle" icon="mdi-shield-account-outline" />
        <v-card-text>
          <v-form :key="formRenderKey" ref="form" v-model="valid" lazy-validation>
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
                  density="comfortable"
                  variant="outlined"
                  readonly
                  hint="Gerado por sequencia do tenant"
                  persistent-hint
                />
              </v-col>

              <v-col cols="12" md="9">
                <v-text-field
                  ref="nomePerfilField"
                  v-model="nomePerfil"
                  label="Nome do Perfil"
                  :rules="nomePerfilRules"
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
                :loading="loadingSavePerfil"
                :disabled="!canSubmitCurrentMode"
                @click="handleSubmitPerfil"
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
          <v-btn variant="text" color="primary" @click="cancelDeletePerfil">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDeletePerfil" @click="confirmDeletePerfil">Remover</v-btn>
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
      <v-card-title class="table-title">Perfis cadastrados</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="6">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por nome do perfil"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingPerfis" type="info" variant="tonal" class="mt-4">
          Carregando perfis do backend...
        </v-alert>

        <div class="table-wrap desktop-only mt-4">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('nomePerfil')" class="sortable-col" role="button">Perfil {{ sortIndicator('nomePerfil') }}</th>
                <th @click="setSort('isActive')" class="sortable-col" role="button">Ativo {{ sortIndicator('isActive') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAndSortedPerfis" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.tenantId }}</td>
                <td>{{ item.codigo }}</td>
                <td>{{ item.nomePerfil || '-' }}</td>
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
                      aria-label="Editar perfil"
                      @click="editPerfil(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir perfil"
                      @click="openDeletePerfilDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedPerfis.length">
                <td colspan="7" class="empty-cell">Nenhum perfil encontrado com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedPerfis" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ item.nomePerfil || `Perfil ${item.id}` }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Tenant:</strong> {{ item.tenantId }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isActive ? 'Ativo' : 'Inativo' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar perfil"
                      @click="editPerfil(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir perfil"
                      @click="openDeletePerfilDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedPerfis.length">
              <v-alert type="info" variant="tonal">Nenhum perfil encontrado com os filtros atuais.</v-alert>
            </v-col>
          </v-row>
        </div>
      </v-card-text>
    </v-card>

    <v-card v-if="canRead" class="mt-6" elevation="4">
      <v-card-title class="table-title">Permissoes por perfil</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="8">
            <v-select
              v-model="selectedPerfilId"
              :items="perfilOptions"
              label="Selecione o perfil"
              density="comfortable"
              variant="outlined"
              item-title="title"
              item-value="value"
              no-data-text="Nenhum perfil cadastrado"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="4">
            <v-btn
              variant="tonal"
              color="primary"
              block
              :loading="loadingPermissoes"
              :disabled="!selectedPerfilId"
              @click="fetchPermissoesByPerfil"
            >
              Atualizar permissoes
            </v-btn>
          </v-col>
        </v-row>

        <v-alert v-if="loadingPermissoes" type="info" variant="tonal" class="mt-4">
          Carregando permissoes do perfil...
        </v-alert>

        <div class="table-wrap desktop-only mt-4" v-if="selectedPerfilId">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th>Tela</th>
                <th>Ler</th>
                <th>Salvar</th>
                <th>Editar</th>
                <th>Excluir</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="perm in permissoes" :key="perm.localKey">
                <td>
                  <strong>{{ perm.tela || perm.codTela || '-' }}</strong>
                  <div class="mobile-line">{{ perm.codTela || '-' }}</div>
                </td>
                <td>
                  <v-switch
                    v-model="perm.ler"
                    color="primary"
                    inset
                    hide-details
                    density="compact"
                    :disabled="!canManagePermissoes"
                  />
                </td>
                <td>
                  <v-switch
                    v-model="perm.salvar"
                    color="primary"
                    inset
                    hide-details
                    density="compact"
                    :disabled="!canManagePermissoes"
                  />
                </td>
                <td>
                  <v-switch
                    v-model="perm.editar"
                    color="primary"
                    inset
                    hide-details
                    density="compact"
                    :disabled="!canManagePermissoes"
                  />
                </td>
                <td>
                  <v-switch
                    v-model="perm.excluir"
                    color="primary"
                    inset
                    hide-details
                    density="compact"
                    :disabled="!canManagePermissoes"
                  />
                </td>
              </tr>

              <tr v-if="!permissoes.length">
                <td colspan="5" class="empty-cell">Nenhuma permissao encontrada para o perfil selecionado.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4" v-if="selectedPerfilId">
          <v-row>
            <v-col cols="12" v-for="perm in permissoes" :key="`m-${perm.localKey}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">{{ perm.tela || perm.codTela || '-' }}</v-card-title>
                <v-card-text>
                  <div class="permission-row">
                    <span>Ler</span>
                    <v-switch v-model="perm.ler" color="primary" hide-details density="compact" :disabled="!canManagePermissoes" />
                  </div>
                  <div class="permission-row">
                    <span>Salvar</span>
                    <v-switch v-model="perm.salvar" color="primary" hide-details density="compact" :disabled="!canManagePermissoes" />
                  </div>
                  <div class="permission-row">
                    <span>Editar</span>
                    <v-switch v-model="perm.editar" color="primary" hide-details density="compact" :disabled="!canManagePermissoes" />
                  </div>
                  <div class="permission-row">
                    <span>Excluir</span>
                    <v-switch v-model="perm.excluir" color="primary" hide-details density="compact" :disabled="!canManagePermissoes" />
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!permissoes.length">
              <v-alert type="info" variant="tonal">Nenhuma permissao encontrada para o perfil selecionado.</v-alert>
            </v-col>
          </v-row>
        </div>

        <v-alert v-if="!selectedPerfilId" type="info" variant="tonal" class="mt-4">
          Selecione um perfil para visualizar e editar permissoes.
        </v-alert>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
import { computed, nextTick, onMounted, ref, watch } from 'vue'
import { clean, SCREEN_KEYS, ensureApiSuccess, extractApiErrorMessage } from '@/helpers'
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

function formatScreenLabel(codTela) {
  const normalized = clean(codTela)
  if (!normalized) return 'Tela sem nome'

  if (normalized === 'HOME') return 'Home'
  if (normalized.startsWith('CAD_')) {
    return normalized
      .replace('CAD_', 'Cadastro_')
      .split('_')
      .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
      .join(' ')
  }

  return normalized
    .split('_')
    .map((part) => part.charAt(0).toUpperCase() + part.slice(1).toLowerCase())
    .join(' ')
}

const TELA_ID_BY_COD = Object.freeze({
  HOME: 1,
  CAD_EMPRESA: 2,
  CAD_FILIAL: 3,
  CAD_FORNECEDOR: 4,
  CAD_INSUMOS: 5,
  CAD_ESTOQUE: 15,
  CAD_MOVIMENTOS_ESTOQUE: 16,
  CAD_OC: 6,
  CAD_OE: 7,
  CAD_PERMISSOES: 8,
  CAD_USUARIOS: 9,
  CAD_UNIDADE_MEDIDA: 10,
  CAD_STATUS_OC: 11,
  CAD_STATUS_OE: 12,
  CAD_TIPO_MOVIMENTO: 13,
  CAD_INSUMOS_FORNECEDOR: 14
})

function resolveTelaId(codTela, fallbackIndex = 0) {
  const normalized = clean(codTela)
  return Number(TELA_ID_BY_COD[normalized] || fallbackIndex + 1)
}

export default {
  name: 'PerfisForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_PERMISSOES)

    const form = ref(null)
    const valid = ref(false)
    const isFormDialogOpen = ref(false)

    const loadingPerfis = ref(false)
    const loadingSavePerfil = ref(false)
    const loadingPermissoes = ref(false)
    const loadingPermissoesSave = ref(false)
    const loadingDeletePerfil = ref(false)
    const formRenderKey = ref(0)
    const nomePerfilField = ref(null)
    const isDeleteDialogOpen = ref(false)
    const pendingDeletePerfilId = ref(null)
    const pendingDeletePerfilTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const nomePerfil = ref('')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const editingId = ref(null)
    const perfis = ref([])
    const permissoes = ref([])
    const selectedPerfilId = ref(null)

    const filters = ref({
      termo: ''
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const canManagePermissoes = computed(() => canSave.value || canEdit.value)
    const formDialogTitle = computed(() => (editingId.value ? 'Editar perfil' : 'Novo perfil'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))

    const perfilOptions = computed(() => perfis.value.map((item) => ({
      value: item.id,
      title: `${item.nomePerfil} (Codigo ${item.codigo})`
    })))

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const nomePerfilRules = [
      (v) => !!clean(v) || 'Nome do perfil e obrigatorio',
      (v) => clean(v).length >= 3 || 'Nome do perfil deve ter no minimo 3 caracteres'
    ]

    function showSnackbar(text, color = 'error', timeout = 4000) {
      snackbar.value = {
        show: true,
        text,
        color,
        timeout
      }
    }

    function resetBusyStates() {
      loadingPerfis.value = false
      loadingSavePerfil.value = false
      loadingPermissoes.value = false
      loadingPermissoesSave.value = false
      loadingDeletePerfil.value = false
    }

    function refreshFormInstance() {
      resetBusyStates()
      formRenderKey.value += 1
    }

    async function focusNomePerfilField() {
      await nextTick()

      if (typeof nomePerfilField.value?.focus === 'function') {
        nomePerfilField.value.focus()
        return
      }

      const nativeInput = nomePerfilField.value?.$el?.querySelector?.('input')
      if (nativeInput && typeof nativeInput.focus === 'function') {
        nativeInput.focus()
      }
    }

    const { requestApi } = useApiRequest(showSnackbar)

    function defaultPermissoesForPerfil(perfilId) {
      const screenKeys = Object.values(SCREEN_KEYS).filter((key) => key)

      return screenKeys.map((codTela, index) => ({
        localKey: `new-${codTela}-${index}`,
        id: 0,
        tenantId: sessionTenantId.value,
        telaId: resolveTelaId(codTela, index),
        idPerfil: Number(perfilId || 0),
        codTela,
        tela: formatScreenLabel(codTela),
        ler: false,
        salvar: false,
        editar: false,
        excluir: false,
        createdAt: null,
        createdBy: null,
        updatedAt: null,
        updatedBy: null,
        isActive: true
      }))
    }

    function normalizePerfil(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        nomePerfil: clean(item?.nomePerfil ?? item?.NomePerfil ?? item?.nome ?? item?.Nome ?? ''),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    function normalizePermissao(item, index = 0) {
      const id = Number(item?.id ?? item?.Id ?? 0)
      const codTela = clean(item?.codTela ?? item?.CodTela ?? '')
      const telaIdFromApi = Number(item?.telaId ?? item?.TelaId ?? 0)

      return {
        localKey: id ? `id-${id}` : `new-${codTela || 'tela'}-${index}`,
        id,
        tenantId: Number((item?.tenantId ?? item?.TenantId ?? sessionTenantId.value) || 0),
        telaId: telaIdFromApi || resolveTelaId(codTela, index),
        idPerfil: Number((item?.idPerfil ?? item?.IdPerfil ?? selectedPerfilId.value) || 0),
        codTela,
        tela: clean(item?.tela ?? item?.Tela ?? formatScreenLabel(codTela)),
        ler: toBoolean(item?.ler ?? item?.Ler ?? false),
        salvar: toBoolean(item?.salvar ?? item?.Salvar ?? false),
        editar: toBoolean(item?.editar ?? item?.Editar ?? false),
        excluir: toBoolean(item?.excluir ?? item?.Excluir ?? false),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    function mergeWithDefaultPermissoes(basePermissoes, perfilId) {
      const defaults = defaultPermissoesForPerfil(perfilId)
      const map = new Map()

      defaults.forEach((item) => {
        map.set(item.codTela, item)
      })

      basePermissoes.forEach((item, index) => {
        const normalized = normalizePermissao(item, index)
        if (normalized.codTela) {
          map.set(normalized.codTela, { ...map.get(normalized.codTela), ...normalized })
        } else {
          map.set(`sem-cod-${index}`, normalized)
        }
      })

      return Array.from(map.values())
    }

    async function fetchPerfis() {
      if (!canRead.value) return

      loadingPerfis.value = true
      try {
        const tenant = sessionTenantId.value

        if (!tenant) {
          perfis.value = []
          showSnackbar('Nao foi possivel identificar o TenantId para carregar perfis.', 'warning')
          return
        }

        const result = await requestApi(
          () => api.get(`/api/perfis/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os perfis do backend.' }
        )
        if (!result.ok) {
          perfis.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData?.perfis)
              ? responseData.perfis
              : Array.isArray(responseData?.Perfis)
                ? responseData.Perfis
                : []

        perfis.value = source.map(normalizePerfil)

        if (!perfis.value.some((item) => item.id === selectedPerfilId.value)) {
          selectedPerfilId.value = null
          permissoes.value = []
        }
      } finally {
        loadingPerfis.value = false
      }
    }

    async function fetchPermissoesFrom(url, fallbackMessage) {
      const { data } = await api.get(url)
      const payload = ensureApiSuccess(data, fallbackMessage)

      if (Array.isArray(payload)) return payload
      if (Array.isArray(payload?.items)) return payload.items
      if (Array.isArray(payload?.permissoes)) return payload.permissoes
      if (Array.isArray(payload?.Permissoes)) return payload.Permissoes
      return []
    }

    async function fetchPermissoesByPerfil() {
      const tenant = sessionTenantId.value
      const perfilId = Number(selectedPerfilId.value || 0)

      if (!tenant || !perfilId) {
        permissoes.value = []
        return
      }

      loadingPermissoes.value = true
      try {
        const source = await fetchPermissoesFrom(
          `/api/permissoes/tenant/${tenant}/perfil/${perfilId}`,
          'Nao foi possivel carregar as permissoes do perfil.'
        )

        permissoes.value = mergeWithDefaultPermissoes(source, perfilId)
      } catch (error) {
        permissoes.value = defaultPermissoesForPerfil(perfilId)
        showSnackbar(extractApiErrorMessage(error, 'Nao foi possivel carregar as permissoes do perfil.'), 'warning')
      } finally {
        loadingPermissoes.value = false
      }
    }

    async function handleSubmitPerfil() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar perfis.'
            : 'Voce nao tem permissao para salvar perfis.',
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
      const nomePerfilSanitizado = clean(nomePerfil.value)

      const hasRequiredFields = tenantIdSanitizado > 0 && !!nomePerfilSanitizado

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar o perfil.', 'warning')
        return
      }

      loadingSavePerfil.value = true
      try {
        const nowIso = new Date().toISOString()
        const existingItem = editingId.value
          ? perfis.value.find((item) => item.id === editingId.value)
          : null

        const payload = {
          id: editingId.value || undefined,
          tenantId: tenantIdSanitizado,
          codigo: codigoSanitizado || existingItem?.codigo || 0,
          nomePerfil: nomePerfilSanitizado,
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
            () => api.put(`/api/perfis/tenant/${tenantIdSanitizado}/id/${endpointId}`, payload),
            {
              errorMessage: 'Nao foi possivel atualizar o perfil no backend.',
              showSuccess: true,
              successMessage: 'Perfil atualizado com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(`/api/perfis/tenant/${tenantIdSanitizado}/id/0`, payload),
            {
              errorMessage: 'Nao foi possivel salvar o perfil no backend.',
              showSuccess: true,
              successMessage: 'Perfil salvo com sucesso!'
            }
          )

        if (!saveResult.ok) return

        await fetchPerfis()
        emit('saved', payload)
        clearForm()
        isFormDialogOpen.value = false
      } finally {
        loadingSavePerfil.value = false
      }
    }

    async function savePermissoes() {
      if (!canManagePermissoes.value) {
        showSnackbar('Voce nao tem permissao para salvar permissoes.', 'warning')
        return
      }

      const tenant = sessionTenantId.value
      const perfilId = Number(selectedPerfilId.value || 0)

      if (!tenant || !perfilId) {
        showSnackbar('Selecione um perfil para salvar as permissoes.', 'warning')
        return
      }

      loadingPermissoesSave.value = true
      try {
        const nowIso = new Date().toISOString()

        for (const perm of permissoes.value) {
          const codTelaSanitizado = encodeURIComponent(clean(perm.codTela))
          const telaIdSanitizado = Number(perm.telaId || 0)

          if (!codTelaSanitizado || !telaIdSanitizado) {
            showSnackbar('Nao foi possivel salvar permissao com CodTela ou TelaId invalidos.', 'warning')
            return
          }

          const payload = {
            id: perm.id || 0,
            tenantId: tenant,
            telaId: telaIdSanitizado,
            idPerfil: perfilId,
            codTela: clean(perm.codTela),
            tela: clean(perm.tela),
            ler: !!perm.ler,
            salvar: !!perm.salvar,
            editar: !!perm.editar,
            excluir: !!perm.excluir,
            createdAt: perm.createdAt || nowIso,
            createdBy: perm.createdBy || sessionUserId.value || null,
            updatedAt: nowIso,
            updatedBy: sessionUserId.value || null,
            isActive: !!perm.isActive,
            deleted: !!perm.deleted
          }

          let saveResult = null

          if (perm.id) {
            saveResult = await requestApi(
              () => api.put(
                `/api/permissoes/tenant/${tenant}/id/${perm.id}/CodTela/${codTelaSanitizado}/telaId/${telaIdSanitizado}/perfil/${perfilId}`,
                payload
              ),
              { errorMessage: `Nao foi possivel atualizar a permissao da tela ${payload.codTela || payload.tela}.` }
            )
          } else {
            saveResult = await requestApi(
              () => api.post(
                `/api/permissoes/tenant/${tenant}/CodTela/${codTelaSanitizado}/telaId/${telaIdSanitizado}/perfil/${perfilId}`,
                payload
              ),
              { errorMessage: `Nao foi possivel salvar a permissao da tela ${payload.codTela || payload.tela}.` }
            )
          }

          if (!saveResult.ok) return
        }

        showSnackbar('Permissoes salvas com sucesso!', 'success', 3500)
        await fetchPermissoesByPerfil()
      } finally {
        loadingPermissoesSave.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      nomePerfil.value = ''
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

    async function openCreateDialog() {
      if (!canSave.value) return
      refreshFormInstance()
      clearForm()
      isFormDialogOpen.value = true
      await focusNomePerfilField()
    }

    function editPerfil(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar perfis.', 'warning')
        return
      }

      refreshFormInstance()
      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      nomePerfil.value = item.nomePerfil
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      isFormDialogOpen.value = true
      void focusNomePerfilField()
    }

    function openDeletePerfilDialog(perfilId, perfilTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir perfis.', 'warning')
        return
      }

      pendingDeletePerfilId.value = Number(perfilId || 0)
      pendingDeletePerfilTenantId.value = Number(perfilTenantId || sessionTenantId.value || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeletePerfil() {
      isDeleteDialogOpen.value = false
      pendingDeletePerfilId.value = null
      pendingDeletePerfilTenantId.value = null
    }

    async function confirmDeletePerfil() {
      const perfilId = Number(pendingDeletePerfilId.value || 0)
      const perfilTenantId = Number(pendingDeletePerfilTenantId.value || 0)

      if (!perfilId || !perfilTenantId) {
        showSnackbar('Nao foi possivel identificar os dados do perfil para exclusao.', 'warning')
        cancelDeletePerfil()
        return
      }

      loadingDeletePerfil.value = true
      try {
        await deletePerfil(perfilId, perfilTenantId)
      } finally {
        cancelDeletePerfil()
        loadingDeletePerfil.value = false
      }
    }

    async function deletePerfil(perfilId, perfilTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir perfis.', 'warning')
        return
      }

      const tenantIdForDelete = Number(perfilTenantId || sessionTenantId.value || 0)
      const perfilIdForDelete = Number(perfilId || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)

      if (!tenantIdForDelete || !perfilIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados do perfil para exclusao.', 'warning')
        return
      }

      try {
        const result = await requestApi(
          () => api.delete(`/api/perfis/tenant/${tenantIdForDelete}/id/${perfilIdForDelete}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir o perfil no backend.',
            showSuccess: true,
            successMessage: 'Perfil excluido com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchPerfis()
        if (editingId.value === perfilIdForDelete) clearForm()
        if (Number(selectedPerfilId.value || 0) === perfilIdForDelete) {
          selectedPerfilId.value = null
          permissoes.value = []
        }
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao do perfil.', 'error')
      } finally {
        resetBusyStates()
      }
    }

    const filteredAndSortedPerfis = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()

      const filtered = perfis.value.filter((item) => {
        const containsTerm = !termoFilter || item.nomePerfil.toLowerCase().includes(termoFilter)

        return containsTerm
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

    watch(selectedPerfilId, (newValue) => {
      if (!newValue) {
        permissoes.value = []
        return
      }

      fetchPermissoesByPerfil()
    })

    onMounted(async () => {
      clearForm()
      await fetchPerfis()
    })

    return {
      form,
      valid,
      isFormDialogOpen,
      loadingPerfis,
      loadingSavePerfil,
      loadingPermissoes,
      loadingPermissoesSave,
      loadingDeletePerfil,
      formRenderKey,
      snackbar,
      codigo,
      nomePerfil,
      nomePerfilField,
      isDeleteDialogOpen,
      openDeletePerfilDialog,
      confirmDeletePerfil,
      cancelDeletePerfil,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      editingId,
      perfis,
      permissoes,
      selectedPerfilId,
      perfilOptions,
      filters,
      canRead,
      canSave,
      canEdit,
      canDelete,
      canManagePermissoes,
      canSubmitCurrentMode,
      formDialogTitle,
      submitButtonLabel,
      filteredAndSortedPerfis,
      codigoRules,
      nomePerfilRules,
      fetchPerfis,
      fetchPermissoesByPerfil,
      handleSubmitPerfil,
      savePermissoes,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      editPerfil,
      deletePerfil,
      setSort,
      sortIndicator,
      formatDate
    }
  }
}
</script>

<style scoped>
.perfis-form-wrap {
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

.permission-row {
  display: flex;
  justify-content: space-between;
  align-items: center;
  min-height: 32px;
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
