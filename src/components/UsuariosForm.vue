<template>
  <div class="usuarios-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de usuarios.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Novo usuario
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchUsuarios"
      >
        Atualizar lista
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="980" persistent>
      <v-card class="usuario-dialog-card generic-dialog-card" rounded="xl">
        <div class="usuario-dialog-header">
          <div class="usuario-dialog-icon">
            <v-icon size="25">{{ editingId ? 'mdi-account-edit-outline' : 'mdi-account-plus-outline' }}</v-icon>
          </div>
          <div class="usuario-dialog-heading">
            <div class="usuario-dialog-eyebrow">CADASTRO DE USUÁRIO</div>
            <div class="usuario-dialog-title">{{ formDialogTitle }}</div>
          </div>
          <v-chip size="small" variant="tonal" color="white">
            {{ editingId ? 'Edição' : 'Novo cadastro' }}
          </v-chip>
        </div>
        <v-card-text class="usuario-dialog-content">
          <p class="usuario-dialog-description">
            Informe os dados de acesso, perfil e filial do usuário.
          </p>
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
                  type="number"
                  :rules="codigoRules"
                  density="comfortable"
                  variant="outlined"
                  readonly
                  hint="Gerado por sequencia do tenant"
                  persistent-hint
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-select
                  v-model="perfilId"
                  :items="perfilOptions"
                  label="Perfil"
                  :rules="perfilIdRules"
                  :loading="loadingPerfis"
                  density="comfortable"
                  variant="outlined"
                  item-title="title"
                  item-value="value"
                  no-data-text="Nenhum perfil encontrado"
                  required
                />
              </v-col>

              <v-col cols="12" md="8">
                <v-text-field
                  v-model="nome"
                  label="Nome"
                  :rules="nomeRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="login"
                  label="Login"
                  :rules="loginRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-select
                  v-model="filialId"
                  :items="filialOptions"
                  label="Filial"
                  :rules="filialIdRules"
                  :loading="loadingFiliais"
                  density="comfortable"
                  variant="outlined"
                  item-title="title"
                  item-value="value"
                  no-data-text="Nenhuma filial encontrada"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="senha"
                  :type="showPassword ? 'text' : 'password'"
                  :append-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                  @click:append="showPassword = !showPassword"
                  label="Senha"
                  :rules="senhaRules"
                  density="comfortable"
                  variant="outlined"
                  :required="isPasswordRequired"
                  :hint="editingId ? 'Deixe em branco para manter a senha atual' : ''"
                  :persistent-hint="!!editingId"
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-switch
                  v-model="verOutrasFiliais"
                  label="Ver outras filiais"
                  color="primary"
                  inset
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-switch
                  v-model="aprovaES"
                  label="Aprova movimento de estoque"
                  color="primary"
                  inset
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-switch
                  v-model="aprovaOC"
                  label="Aprova ordem de compra"
                  color="primary"
                  inset
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-switch
                  v-model="aprovaOE"
                  label="Aprova ordem de expediente"
                  color="primary"
                  inset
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
                class="usuario-save-button"
                variant="flat"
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
          <v-btn variant="text" color="primary" @click="cancelDeleteUsuario">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDeleteUsuario" @click="confirmDeleteUsuario">Remover</v-btn>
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

    <v-card v-if="canRead" class="mt-6 usuarios-card" elevation="4">
      <v-card-title class="table-title">Usuarios Cadastrados</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por nome ou login"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-text-field
              v-model="filters.perfilId"
              label="Filtrar por PerfilId"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando usuarios do backend...
        </v-alert>

        <div class="table-wrap desktop-only mt-4">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('nome')" class="sortable-col" role="button">Nome {{ sortIndicator('nome') }}</th>
                <th @click="setSort('login')" class="sortable-col" role="button">Login {{ sortIndicator('login') }}</th>
                <th @click="setSort('perfilId')" class="sortable-col" role="button">Perfil {{ sortIndicator('perfilId') }}</th>
                <th @click="setSort('filialId')" class="sortable-col" role="button">Filial {{ sortIndicator('filialId') }}</th>
                <th @click="setSort('verOutrasFiliais')" class="sortable-col" role="button">Outras filiais {{ sortIndicator('verOutrasFiliais') }}</th>
                <th @click="setSort('aprovaES')" class="sortable-col" role="button">Mov. estoque {{ sortIndicator('aprovaES') }}</th>
                <th @click="setSort('aprovaOC')" class="sortable-col" role="button">Ordem compra {{ sortIndicator('aprovaOC') }}</th>
                <th @click="setSort('aprovaOE')" class="sortable-col" role="button">Ordem expediente {{ sortIndicator('aprovaOE') }}</th>
                <th @click="setSort('isActive')" class="sortable-col" role="button">Ativo {{ sortIndicator('isActive') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAndSortedUsuarios" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.tenantId }}</td>
                <td>{{ item.codigo }}</td>
                <td>{{ item.nome || '-' }}</td>
                <td>{{ item.login || '-' }}</td>
                <td>{{ getPerfilDescricao(item.perfilId) }}</td>
                <td>{{ getFilialDescricao(item.filialId) }}</td>
                <td>
                  <v-chip size="small" :color="item.verOutrasFiliais ? 'info' : 'default'" variant="tonal">
                    {{ item.verOutrasFiliais ? 'Sim' : 'Nao' }}
                  </v-chip>
                </td>
                <td>
                  <v-chip size="small" :color="item.aprovaES ? 'info' : 'default'" variant="tonal">
                    {{ item.aprovaES ? 'Sim' : 'Nao' }}
                  </v-chip>
                </td>
                <td>
                  <v-chip size="small" :color="item.aprovaOC ? 'info' : 'default'" variant="tonal">
                    {{ item.aprovaOC ? 'Sim' : 'Nao' }}
                  </v-chip>
                </td>
                <td>
                  <v-chip size="small" :color="item.aprovaOE ? 'info' : 'default'" variant="tonal">
                    {{ item.aprovaOE ? 'Sim' : 'Nao' }}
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
                      aria-label="Editar usuario"
                      @click="editUsuario(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir usuario"
                      @click="openDeleteUsuarioDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedUsuarios.length">
                <td colspan="14" class="empty-cell">Nenhum usuario encontrado com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedUsuarios" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ item.nome || item.login || `Usuario ${item.id}` }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Tenant:</strong> {{ item.tenantId }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>Login:</strong> {{ item.login || '-' }}</div>
                  <div class="mobile-line"><strong>Perfil:</strong> {{ getPerfilDescricao(item.perfilId) }}</div>
                  <div class="mobile-line"><strong>Filial:</strong> {{ getFilialDescricao(item.filialId) }}</div>
                  <div class="mobile-line"><strong>Outras filiais:</strong> {{ item.verOutrasFiliais ? 'Sim' : 'Nao' }}</div>
                  <div class="mobile-line"><strong>Mov. estoque:</strong> {{ item.aprovaES ? 'Sim' : 'Nao' }}</div>
                  <div class="mobile-line"><strong>Ordem compra:</strong> {{ item.aprovaOC ? 'Sim' : 'Nao' }}</div>
                  <div class="mobile-line"><strong>Ordem expediente:</strong> {{ item.aprovaOE ? 'Sim' : 'Nao' }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isActive ? 'Ativo' : 'Inativo' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar usuario"
                      @click="editUsuario(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir usuario"
                      @click="openDeleteUsuarioDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedUsuarios.length">
              <v-alert type="info" variant="tonal">Nenhum usuario encontrado com os filtros atuais.</v-alert>
            </v-col>
          </v-row>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { clean, normalizeEmail, SCREEN_KEYS } from '@/helpers'
import { useScreenPermissions } from '@/composables/useScreenPermissions'
import { useApiRequest } from '@/composables/useApiRequest'
import { useAuthStore } from '@/stores/auth'
import api from '@/stores/axios'

export default {
  name: 'UsuariosForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_USUARIOS)

    const form = ref(null)
    const valid = ref(false)
    const loading = ref(false)
    const loadingDeleteUsuario = ref(false)
    const loadingList = ref(false)
    const loadingPerfis = ref(false)
    const loadingFiliais = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteUsuarioId = ref(null)
    const pendingDeleteUsuarioTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const filialId = ref('')
    const perfilId = ref(null)
    const nome = ref('')
    const login = ref('')
    const senha = ref('')
    const showPassword = ref(false)
    const verOutrasFiliais = ref(false)
    const aprovaES = ref(false)
    const aprovaOC = ref(false)
    const aprovaOE = ref(false)

    const editingId = ref(null)
    const usuarios = ref([])
    const perfis = ref([])
    const filiais = ref([])

    const filters = ref({
      termo: '',
      perfilId: ''
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const isTenantFromSession = computed(() => sessionTenantId.value > 0)

    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const isPasswordRequired = computed(() => !editingId.value)
    const formDialogTitle = computed(() => (editingId.value ? 'Editar Usuario' : 'Novo Usuario'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))

    const perfilOptions = computed(() => (editingId.value
      ? perfis.value
      : perfis.value.filter((item) => item.isActive)))
    const filialOptions = computed(() => (editingId.value
      ? filiais.value
      : filiais.value.filter((item) => item.isActive)))
    const perfilMap = computed(() => new Map(perfis.value.map((item) => [Number(item.value), item.title])))
    const filialMap = computed(() => new Map(filiais.value.map((item) => [Number(item.value), item.title])))

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const perfilIdRules = [
      (v) => Number(v) > 0 || 'PerfilId e obrigatorio'
    ]

    const nomeRules = [
      (v) => !!clean(v) || 'Nome e obrigatorio',
      (v) => clean(v).length >= 3 || 'Nome deve ter no minimo 3 caracteres'
    ]

    const loginRules = [
      (v) => !!clean(v) || 'Login e obrigatorio',
      (v) => clean(v).length >= 3 || 'Login deve ter no minimo 3 caracteres'
    ]

    const senhaRules = [
      (v) => !isPasswordRequired.value || !!clean(v) || 'Senha e obrigatoria no cadastro',
      (v) => !clean(v) || clean(v).length >= 6 || 'Senha deve ter ao menos 6 caracteres'
    ]

    const filialIdRules = [
      (v) => !!clean(v) || 'FilialId e obrigatorio',
      (v) => Number(v) > 0 || 'FilialId deve ser maior que zero'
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

    function getPerfilDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return perfilMap.value.get(key) || `Perfil ${key}`
    }

    function getFilialDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return filialMap.value.get(key) || `Filial ${key}`
    }

    function normalizeUsuario(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false),
        filialId: toNullableInt(item?.filialId ?? item?.FilialId),
        perfilId: Number(item?.perfilId ?? item?.PerfilId ?? 0),
        nome: clean(item?.nome ?? item?.Nome ?? ''),
        login: clean(item?.login ?? item?.Login ?? ''),
        senha: item?.senha ?? item?.Senha ?? '',
        verOutrasFiliais: toBoolean(item?.verOutrasFiliais ?? item?.VerOutrasFiliais ?? false),
        aprovaES: toBoolean(item?.aprovaES ?? item?.AprovaES ?? false),
        aprovaOC: toBoolean(item?.aprovaOC ?? item?.AprovaOC ?? false),
        aprovaOE: toBoolean(item?.aprovaOE ?? item?.AprovaOE ?? false)
      }
    }

    function normalizePerfil(item) {
      const value = Number(item?.id ?? item?.Id ?? item?.perfilId ?? item?.PerfilId ?? item?.codigo ?? item?.Codigo ?? 0)
      const nomePerfil = clean(item?.nomePerfil ?? item?.NomePerfil ?? item?.nome ?? item?.Nome ?? item?.descricao ?? item?.Descricao ?? item?.perfil ?? item?.Perfil ?? '')
      const isActive = toBoolean(item?.isActive ?? item?.IsActive ?? true)

      return {
        value,
        isActive,
        title: nomePerfil || `Perfil ${value}`
      }
    }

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

    async function fetchPerfis() {
      const tenant = sessionTenantId.value

      if (!tenant) {
        perfis.value = []
        return
      }

      loadingPerfis.value = true
      try {
        const result = await requestApi(
          () => api.get(`/api/Perfis/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os perfis do backend.', errorColor: 'warning' }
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
            : []

        perfis.value = source
          .map(normalizePerfil)
          .filter((item) => item.value > 0)
      } finally {
        loadingPerfis.value = false
      }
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
          { errorMessage: 'Nao foi possivel carregar as filiais do backend.', errorColor: 'warning' }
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
              : Array.isArray(responseData?.tenant?.filiais)
                ? responseData.tenant.filiais
                : Array.isArray(responseData?.Tenant?.Filiais)
                  ? responseData.Tenant.Filiais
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

    async function fetchUsuarios() {
      if (!canRead.value) return

      loadingList.value = true
      try {
        const tenant = sessionTenantId.value

        if (!tenant) {
          usuarios.value = []
          showSnackbar('Nao foi possivel identificar o TenantId para carregar usuarios.', 'warning')
          return
        }

        const result = await requestApi(
          () => api.get(`/api/Usuarios/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar os usuarios do backend.' }
        )
        if (!result.ok) {
          usuarios.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : []

        const normalized = source.map(normalizeUsuario)
        usuarios.value = normalized
      } finally {
        loadingList.value = false
      }
    }

    async function handleSubmit() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar usuarios.'
            : 'Voce nao tem permissao para salvar usuarios.',
          'warning'
        )
        return
      }

      if (!form.value) return

      const validationResult = await form.value.validate()
      const isFormValid = typeof validationResult === 'boolean'
        ? validationResult
        : !!validationResult?.valid

      const tenantIdSanitizado = Number(tenantId.value || 0)
      const codigoSanitizado = Number(codigo.value || 0)
      const filialIdSanitizado = toNullableInt(filialId.value)
      const perfilIdSanitizado = Number(perfilId.value || 0)
      const nomeSanitizado = clean(nome.value)
      const loginSanitizado = normalizeEmail(login.value)
      const senhaSanitizada = clean(senha.value)

      const hasRequiredFields = tenantIdSanitizado > 0
        && !!filialIdSanitizado
        && perfilIdSanitizado > 0
        && !!nomeSanitizado
        && !!loginSanitizado
        && (!isPasswordRequired.value || !!senhaSanitizada)

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar o usuario.', 'warning')
        return
      }

      loading.value = true
      try {
        const nowIso = new Date().toISOString()
        const existingItem = editingId.value
          ? usuarios.value.find((item) => item.id === editingId.value)
          : null

        const payload = {
          id: editingId.value || undefined,
          tenantId: tenantIdSanitizado,
          codigo: codigoSanitizado || existingItem?.codigo || 0,
          createdAt: existingItem?.createdAt || nowIso,
          createdBy: existingItem?.createdBy || sessionUserId.value || null,
          updatedAt: nowIso,
          updatedBy: sessionUserId.value || null,
          isActive: isActive.value,
          deleted: existingItem?.deleted ?? false,
          filialId: filialIdSanitizado,
          perfilId: perfilIdSanitizado,
          nome: nomeSanitizado,
          login: loginSanitizado,
          verOutrasFiliais: verOutrasFiliais.value,
          aprovaES: aprovaES.value,
          aprovaOC: aprovaOC.value,
          aprovaOE: aprovaOE.value
        }

        if (senhaSanitizada) {
          payload.senha = senhaSanitizada
        }

        const saveResult = editingId.value
          ? await requestApi(
            () => api.put(`/api/usuarios/tenant/${tenantIdSanitizado}/id/${editingId.value}`, payload),
            {
              errorMessage: 'Nao foi possivel atualizar o usuario no backend.',
              showSuccess: true,
              successMessage: 'Usuario atualizado com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(`/api/usuarios/tenant/${tenantIdSanitizado}`, payload),
            {
              errorMessage: 'Nao foi possivel salvar o usuario no backend.',
              showSuccess: true,
              successMessage: 'Usuario salvo com sucesso!'
            }
          )

        if (!saveResult.ok) return

        await fetchUsuarios()
        emit('saved', payload)
        clearForm()
        isFormDialogOpen.value = false
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de salvar usuario.', 'error')
      } finally {
        loading.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      createdAt.value = null
      createdBy.value = ''
      updatedAt.value = null
      updatedBy.value = ''
      isActive.value = true
      filialId.value = null
      perfilId.value = null
      nome.value = ''
      login.value = ''
      senha.value = ''
      showPassword.value = false
      verOutrasFiliais.value = false
      aprovaES.value = false
      aprovaOC.value = false
      aprovaOE.value = false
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

    function editUsuario(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar usuarios.', 'warning')
        return
      }

      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      filialId.value = item.filialId ?? null
      perfilId.value = item.perfilId || null
      nome.value = item.nome
      login.value = item.login
      senha.value = ''
      verOutrasFiliais.value = item.verOutrasFiliais
      aprovaES.value = item.aprovaES
      aprovaOC.value = item.aprovaOC
      aprovaOE.value = item.aprovaOE
      isFormDialogOpen.value = true
    }

    function openDeleteUsuarioDialog(usuarioId, usuarioTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir usuarios.', 'warning')
        return
      }

      pendingDeleteUsuarioId.value = Number(usuarioId || 0)
      pendingDeleteUsuarioTenantId.value = Number(usuarioTenantId || sessionTenantId.value || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteUsuario() {
      isDeleteDialogOpen.value = false
      pendingDeleteUsuarioId.value = null
      pendingDeleteUsuarioTenantId.value = null
    }

    async function confirmDeleteUsuario() {
      const usuarioId = Number(pendingDeleteUsuarioId.value || 0)
      const usuarioTenantId = Number(pendingDeleteUsuarioTenantId.value || 0)

      if (!usuarioId || !usuarioTenantId) {
        showSnackbar('Nao foi possivel identificar os dados do usuario para exclusao.', 'warning')
        cancelDeleteUsuario()
        return
      }

      loadingDeleteUsuario.value = true
      try {
        await deleteUsuario(usuarioId, usuarioTenantId)
      } finally {
        cancelDeleteUsuario()
        loadingDeleteUsuario.value = false
      }
    }

    async function deleteUsuario(usuarioId, usuarioTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir usuarios.', 'warning')
        return
      }

      const tenantIdForDelete = Number(usuarioTenantId || sessionTenantId.value || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)
      if (!tenantIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados para excluir o usuario.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/usuarios/tenant/${tenantIdForDelete}/id/${usuarioId}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir o usuario no backend.',
            showSuccess: true,
            successMessage: 'Usuario excluido com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchUsuarios()
        if (editingId.value === usuarioId) clearForm()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao do usuario.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedUsuarios = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()
      const perfilFilter = Number(clean(filters.value.perfilId) || 0)

      const filtered = usuarios.value.filter((item) => {
        const containsTerm = !termoFilter
          || item.nome.toLowerCase().includes(termoFilter)
          || item.login.toLowerCase().includes(termoFilter)

        const perfilOk = !perfilFilter || item.perfilId === perfilFilter

        return containsTerm && perfilOk
      })

      return [...filtered].sort((a, b) => {
        const key = sortBy.value
        const dir = sortDirection.value === 'asc' ? 1 : -1

        if (key === 'createdAt') {
          return (new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()) * dir
        }

        if (['isActive', 'verOutrasFiliais', 'aprovaES', 'aprovaOC', 'aprovaOE'].includes(key)) {
          return (Number(a[key]) - Number(b[key])) * dir
        }

        if (['id', 'tenantId', 'codigo', 'perfilId', 'filialId'].includes(key)) {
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

    onMounted(() => {
      clearForm()
      fetchPerfis()
      fetchFiliais()
      fetchUsuarios()
    })

    return {
      form,
      valid,
      loading,
      loadingDeleteUsuario,
      loadingList,
      loadingPerfis,
      loadingFiliais,
      isDeleteDialogOpen,
      snackbar,
      codigo,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      filialId,
      perfilId,
      nome,
      login,
      senha,
      showPassword,
      verOutrasFiliais,
      aprovaES,
      aprovaOC,
      aprovaOE,
      editingId,
      usuarios,
      perfis,
      filiais,
      filters,
      perfilOptions,
      filialOptions,
      perfilMap,
      filialMap,
      canRead,
      canSave,
      canEdit,
      canDelete,
      canSubmitCurrentMode,
      isPasswordRequired,
      isFormDialogOpen,
      isTenantFromSession,
      formDialogTitle,
      submitButtonLabel,
      filteredAndSortedUsuarios,
      codigoRules,
      perfilIdRules,
      nomeRules,
      loginRules,
      senhaRules,
      filialIdRules,
      fetchUsuarios,
      handleSubmit,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      openDeleteUsuarioDialog,
      confirmDeleteUsuario,
      cancelDeleteUsuario,
      editUsuario,
      deleteUsuario,
      getPerfilDescricao,
      getFilialDescricao,
      setSort,
      sortIndicator,
      formatDate
    }
  }
}
</script>

<style scoped>
.usuarios-form-wrap {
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

.usuario-dialog-card {
  overflow: hidden;
}

.usuario-dialog-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 22px 24px;
  color: #fff;
  background: linear-gradient(115deg, var(--primary), #244a7d);
}

.usuario-dialog-icon {
  display: grid;
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.38);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.16);
}

.usuario-dialog-heading {
  flex: 1;
  min-width: 0;
}

.usuario-dialog-eyebrow {
  margin-bottom: 3px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  opacity: 0.82;
}

.usuario-dialog-title {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
}

.usuario-dialog-content {
  padding: 22px 24px 18px;
}

.usuario-dialog-description {
  margin: 0 0 18px;
  color: var(--muted);
  line-height: 1.5;
}

.usuario-save-button {
  color: #fff !important;
  background-color: var(--primary) !important;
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
  .usuario-dialog-header {
    gap: 10px;
    padding: 18px;
  }

  .usuario-dialog-header .v-chip {
    display: none;
  }

  .usuario-dialog-title {
    font-size: 18px;
  }

  .usuario-dialog-content {
    padding: 18px;
  }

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
