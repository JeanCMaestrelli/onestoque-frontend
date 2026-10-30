<template>
  <div class="empresa-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de empresas.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchEmpresas"
      >
        Atualizar lista
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="900" persistent>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CADASTRO" :title="formDialogTitle" icon="mdi-domain" />
        <v-card-text>
          <v-row>
            <v-col cols="12" md="6">
              <v-text-field v-model="razaoSocial" label="Razao Social" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="6">
              <v-text-field v-model="nomeFantasia" label="Nome Fantasia" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="6">
              <v-text-field v-model="cnpj" label="CNPJ" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="6">
              <v-text-field v-model="email" label="Email" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="6">
              <v-text-field v-model="celular" label="Celular" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="6">
              <v-text-field :model-value="isAccepted ? 'Aceito' : 'Pendente'" label="Status" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="4">
              <v-text-field v-model="cep" label="CEP" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="8">
              <v-text-field v-model="rua" label="Rua" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="3">
              <v-text-field v-model="numero" label="Numero" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="4">
              <v-text-field v-model="bairro" label="Bairro" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="5">
              <v-text-field v-model="cidade" label="Cidade" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="2">
              <v-text-field v-model="estado" label="UF" outlined dense readonly />
            </v-col>

            <v-col cols="12" md="10">
              <v-text-field v-model="complemento" label="Complemento" outlined dense readonly />
            </v-col>
          </v-row>

          <div class="actions-row">
            <v-btn variant="text" color="primary" @click="closeFormDialog">
              Fechar
            </v-btn>
          </div>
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
          <v-btn variant="text" color="primary" @click="cancelDeleteEmpresa">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDeleteEmpresa" @click="confirmDeleteEmpresa">Remover</v-btn>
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

    <v-card v-if="canRead" class="mt-6 empresas-card" elevation="4">
      <v-card-title class="table-title">Empresas cadastradas</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por razao social, nome fantasia, email ou login"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="4">
            <v-text-field
              v-model="filters.cnpj"
              label="Filtrar por CNPJ"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-select
              v-model="filters.status"
              :items="statusOptions"
              label="Status"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando empresas do backend...
        </v-alert>

        <div class="table-wrap desktop-only mt-4">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('razaoSocial')" class="sortable-col" role="button">Razao Social {{ sortIndicator('razaoSocial') }}</th>
                <th @click="setSort('nomeFantasia')" class="sortable-col" role="button">Nome Fantasia {{ sortIndicator('nomeFantasia') }}</th>
                <th @click="setSort('cnpj')" class="sortable-col" role="button">CNPJ {{ sortIndicator('cnpj') }}</th>
                <th @click="setSort('email')" class="sortable-col" role="button">Email {{ sortIndicator('email') }}</th>
                <th @click="setSort('login')" class="sortable-col" role="button">Login {{ sortIndicator('login') }}</th>
                <th @click="setSort('celular')" class="sortable-col" role="button">Celular {{ sortIndicator('celular') }}</th>
                <th @click="setSort('isAccepted')" class="sortable-col" role="button">Status {{ sortIndicator('isAccepted') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr
                v-for="item in filteredAndSortedEmpresas"
                :key="item.tenantId"
                class="clickable-row"
                @click="viewEmpresa(item)"
              >
                <td>{{ item.tenantId }}</td>
                <td>{{ item.razaoSocial || '-' }}</td>
                <td>{{ item.nomeFantasia || '-' }}</td>
                <td>{{ formatCnpj(item.cnpj) }}</td>
                <td>{{ item.email || '-' }}</td>
                <td>{{ item.login || '-' }}</td>
                <td>{{ formatCelular(item.celular) }}</td>
                <td>
                  <v-chip size="small" :color="item.isAccepted ? 'success' : 'warning'" variant="tonal">
                    {{ item.isAccepted ? 'Aceito' : 'Pendente' }}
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
                      aria-label="Excluir empresa"
                      @click.stop="openDeleteEmpresaDialog(item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedEmpresas.length">
                <td colspan="10" class="empty-cell">Nenhuma empresa encontrada com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedEmpresas" :key="`m-${item.tenantId}`">
              <v-card variant="outlined" class="mobile-item-card clickable-row" @click="viewEmpresa(item)">
                <v-card-title class="mobile-item-title">
                  {{ item.nomeFantasia || item.razaoSocial || `Tenant ${item.tenantId}` }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Tenant:</strong> {{ item.tenantId }}</div>
                  <div class="mobile-line"><strong>Razao social:</strong> {{ item.razaoSocial || '-' }}</div>
                  <div class="mobile-line"><strong>CNPJ:</strong> {{ formatCnpj(item.cnpj) }}</div>
                  <div class="mobile-line"><strong>Email:</strong> {{ item.email || '-' }}</div>
                  <div class="mobile-line"><strong>Login:</strong> {{ item.login || '-' }}</div>
                  <div class="mobile-line"><strong>Celular:</strong> {{ formatCelular(item.celular) }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isAccepted ? 'Aceito' : 'Pendente' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir empresa"
                      @click.stop="openDeleteEmpresaDialog(item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedEmpresas.length">
              <v-alert type="info" variant="tonal">Nenhuma empresa encontrada com os filtros atuais.</v-alert>
            </v-col>
          </v-row>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import {
  clean,
  onlyDigits,
  SCREEN_KEYS
} from '@/helpers'
import { useScreenPermissions } from '@/composables/useScreenPermissions'
import { useApiRequest } from '@/composables/useApiRequest'
import { useAuthStore } from '@/stores/auth'
import api from '@/stores/axios'

export default {
  name: 'EmpresaForm',
  setup() {
    const auth = useAuthStore()
    const { canRead, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_EMPRESA)
    const loading = ref(false)
    const loadingDeleteEmpresa = ref(false)
    const loadingList = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteTenantId = ref(null)
    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const razaoSocial = ref('')
    const nomeFantasia = ref('')
    const cnpj = ref('')
    const email = ref('')
    const celular = ref('')
    const cep = ref('')
    const rua = ref('')
    const numero = ref('')
    const bairro = ref('')
    const cidade = ref('')
    const estado = ref('')
    const complemento = ref('')
    const isAccepted = ref(true)
    const editingTenantId = ref(null)

    const empresas = ref([])
    const filters = ref({
      termo: '',
      cnpj: '',
      status: 'Todos'
    })
    const statusOptions = ['Todos', 'Aceitos', 'Pendentes']
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))

    const formDialogTitle = computed(() => 'Visualizar Cadastro')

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

    function normalizeRegister(item) {
      return {
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        razaoSocial: clean(item?.razaoSocial ?? item?.RazaoSocial ?? ''),
        nomeFantasia: clean(item?.nomeFantasia ?? item?.NomeFantasia ?? ''),
        cnpj: onlyDigits(item?.cnpj ?? item?.Cnpj ?? ''),
        cep: onlyDigits(item?.cep ?? item?.Cep ?? ''),
        rua: clean(item?.rua ?? item?.Rua ?? ''),
        numero: clean(item?.numero ?? item?.Numero ?? ''),
        bairro: clean(item?.bairro ?? item?.Bairro ?? ''),
        cidade: clean(item?.cidade ?? item?.Cidade ?? ''),
        estado: clean(item?.estado ?? item?.Estado ?? ''),
        complemento: clean(item?.complemento ?? item?.Complemento ?? ''),
        email: clean(item?.email ?? item?.Email ?? ''),
        login: clean(item?.login ?? item?.Login ?? ''),
        celular: onlyDigits(item?.celular ?? item?.Celular ?? ''),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        isAccepted: toBoolean(item?.isAccepted ?? item?.IsAccepted ?? true),
        acceptedAt: item?.acceptedAt ?? item?.AcceptedAt ?? null,
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    async function fetchEmpresas() {
      if (!canRead.value) return

      loadingList.value = true

      try {
        const result = await requestApi(
          () => api.get('/api/Registers'),
          { errorMessage: 'Nao foi possivel carregar as empresas do backend.' }
        )
        if (!result.ok) return

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : []

        const tenantId = Number(auth.tenantId || 0)
        const normalized = source.map(normalizeRegister)

        empresas.value = tenantId
          ? normalized.filter((item) => item.tenantId === tenantId)
          : normalized
      } finally {
        loadingList.value = false
      }
    }

    function clearForm() {
      razaoSocial.value = ''
      nomeFantasia.value = ''
      cnpj.value = ''
      cep.value = ''
      rua.value = ''
      numero.value = ''
      bairro.value = ''
      cidade.value = ''
      estado.value = ''
      complemento.value = ''
      email.value = ''
      celular.value = ''
      isAccepted.value = true
      editingTenantId.value = null
    }

    function closeFormDialog() {
      isFormDialogOpen.value = false
      clearForm()
    }

    function viewEmpresa(item) {
      editingTenantId.value = item.tenantId
      razaoSocial.value = item.razaoSocial
      nomeFantasia.value = item.nomeFantasia
      cnpj.value = formatCnpj(item.cnpj)
      cep.value = formatCep(item.cep)
      rua.value = item.rua
      numero.value = item.numero
      bairro.value = item.bairro
      cidade.value = item.cidade
      estado.value = item.estado
      complemento.value = item.complemento
      email.value = item.email
      celular.value = formatCelular(item.celular)
      isAccepted.value = item.isAccepted
      isFormDialogOpen.value = true
    }

    function openDeleteEmpresaDialog(tenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir empresas.', 'warning')
        return
      }

      pendingDeleteTenantId.value = Number(tenantId || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteEmpresa() {
      isDeleteDialogOpen.value = false
      pendingDeleteTenantId.value = null
    }

    async function confirmDeleteEmpresa() {
      const tenantId = Number(pendingDeleteTenantId.value || 0)

      if (!tenantId) {
        showSnackbar('Nao foi possivel identificar o TenantId da empresa para excluir.', 'warning')
        cancelDeleteEmpresa()
        return
      }

      loadingDeleteEmpresa.value = true
      try {
        await deleteEmpresa(tenantId)
      } finally {
        cancelDeleteEmpresa()
        loadingDeleteEmpresa.value = false
      }
    }

    async function deleteEmpresa(tenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir empresas.', 'warning')
        return
      }

      const usuarioId = sessionUserId.value
      if (!usuarioId) {
        showSnackbar('Nao foi possivel identificar o usuario logado para excluir a empresa.', 'warning')
        return
      }

      const normalizedTenantId = Number(tenantId || 0)
      if (!normalizedTenantId) {
        showSnackbar('Nao foi possivel identificar o TenantId da empresa para excluir.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/registers/tenant/${normalizedTenantId}/user/${usuarioId}`),
          {
            errorMessage: 'Nao foi possivel excluir o registro no backend.',
            showSuccess: true,
            successMessage: 'Registro excluido com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        clearForm()
        isFormDialogOpen.value = false
        empresas.value = []
        auth.logout()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao da empresa.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedEmpresas = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()
      const cnpjFilter = onlyDigits(filters.value.cnpj)

      const filtered = empresas.value.filter((item) => {
        const containsTerm = !termoFilter
          || item.razaoSocial.toLowerCase().includes(termoFilter)
          || item.nomeFantasia.toLowerCase().includes(termoFilter)
          || item.email.toLowerCase().includes(termoFilter)
          || item.login.toLowerCase().includes(termoFilter)
        const cnpjOk = !cnpjFilter || item.cnpj.includes(cnpjFilter)

        let statusOk = true
        if (filters.value.status === 'Aceitos') statusOk = item.isAccepted
        if (filters.value.status === 'Pendentes') statusOk = !item.isAccepted

        return containsTerm && cnpjOk && statusOk
      })

      const sorted = [...filtered].sort((a, b) => {
        const key = sortBy.value
        const dir = sortDirection.value === 'asc' ? 1 : -1

        if (key === 'isAccepted') return (Number(a.isAccepted) - Number(b.isAccepted)) * dir
        if (key === 'createdAt') {
          return (new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime()) * dir
        }

        if (key === 'tenantId') return (a.tenantId - b.tenantId) * dir

        return String(a[key] || '').localeCompare(String(b[key] || ''), 'pt-BR') * dir
      })

      return sorted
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

    function formatCnpj(value) {
      const digits = onlyDigits(value)
      if (digits.length !== 14) return value
      return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`
    }

    function formatCelular(value) {
      const rawDigits = onlyDigits(value)
      if (!rawDigits) return '-'

      let digits = rawDigits
      if ((digits.length === 12 || digits.length === 13) && digits.startsWith('55')) {
        digits = digits.slice(2)
      }

      if (digits.length > 11) {
        digits = digits.slice(-11)
      }

      if (digits.length === 11) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 7)}-${digits.slice(7)}`
      }

      if (digits.length === 10) {
        return `(${digits.slice(0, 2)}) ${digits.slice(2, 6)}-${digits.slice(6)}`
      }

      return value || '-'
    }

    function formatCep(value) {
      const digits = onlyDigits(value)
      if (digits.length !== 8) return value || '-'
      return `${digits.slice(0, 2)}.${digits.slice(2, 5)}-${digits.slice(5)}`
    }

    onMounted(fetchEmpresas)

    return {
      loading,
      loadingDeleteEmpresa,
      loadingList,
      isDeleteDialogOpen,
      snackbar,
      razaoSocial,
      nomeFantasia,
      cnpj,
      cep,
      rua,
      numero,
      bairro,
      cidade,
      estado,
      complemento,
      email,
      celular,
      isAccepted,
      editingTenantId,
      empresas,
      filters,
      statusOptions,
      canRead,
      canDelete,
      isFormDialogOpen,
      formDialogTitle,
      filteredAndSortedEmpresas,
      fetchEmpresas,
      clearForm,
      closeFormDialog,
      viewEmpresa,
      openDeleteEmpresaDialog,
      confirmDeleteEmpresa,
      cancelDeleteEmpresa,
      deleteEmpresa,
      setSort,
      sortIndicator,
      formatDate,
      formatCnpj,
      formatCelular,
      formatCep
    }
  }
}
</script>

<style scoped>
.empresa-form-wrap {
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

.clickable-row {
  cursor: pointer;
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
}
</style>