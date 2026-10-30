<template>
  <div class="filiais-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de filiais.
    </v-alert>

    <div v-if="canRead" class="toolbar-row mb-4">
      <v-btn
        v-if="canSave"
        color="primary"
        prepend-icon="mdi-plus"
        @click="openCreateDialog"
      >
        Nova Filial
      </v-btn>

      <v-btn
        variant="tonal"
        color="primary"
        :loading="loadingList"
        @click="fetchFiliais"
      >
        Atualizar Lista
      </v-btn>
    </div>

    <v-dialog v-model="isFormDialogOpen" max-width="980" persistent>
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CADASTRO" :title="formDialogTitle" icon="mdi-office-building" />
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

              <v-switch
                v-model="matriz"
                label="Matriz"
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
                <v-text-field
                  v-model="cnpj"
                  label="CNPJ"
                  :rules="cnpjRules"
                  v-mask="[MASKS.CNPJ]"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="5">
                <v-text-field
                  v-model="nomeFantasia"
                  label="Nome Fantasia"
                  :rules="nomeFantasiaRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12">
                <v-text-field
                  v-model="razaoSocial"
                  label="Razao Social"
                  :rules="razaoSocialRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="9">
                <v-text-field
                  v-model="cep"
                  label="CEP"
                  :rules="cepRules"
                  v-mask="[MASKS.CEP]"
                  inputmode="numeric"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="3" class="cep-button-col">
                <v-btn
                  color="primary"
                  variant="tonal"
                  block
                  :loading="loadingCep"
                  :disabled="loadingCep"
                  @click="buscarCep"
                >
                  Buscar CEP
                </v-btn>
              </v-col>

              <v-col cols="12" md="8">
                <v-text-field
                  v-model="rua"
                  label="Rua"
                  :rules="ruaRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="numero"
                  label="Numero"
                  :rules="numeroRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="4">
                <v-text-field
                  v-model="bairro"
                  label="Bairro"
                  :rules="bairroRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="5">
                <v-text-field
                  v-model="cidade"
                  label="Cidade"
                  :rules="cidadeRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="2">
                <v-text-field
                  v-model="estado"
                  label="UF"
                  :rules="estadoRules"
                  density="comfortable"
                  variant="outlined"
                  required
                />
              </v-col>

              <v-col cols="12" md="5">
                <v-text-field
                  v-model="complemento"
                  label="Complemento"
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
      <v-card class="generic-dialog-card">
        <GenericModalHeader eyebrow="CONFIRMAÇÃO" title="Confirmar exclusão" icon="mdi-alert-circle-outline" />
        <v-card-text>
          Tem certeza que deseja remover este item?
        </v-card-text>
        <v-card-actions class="justify-end">
          <v-btn variant="text" color="primary" @click="cancelDeleteFilial">Cancelar</v-btn>
          <v-btn color="error" :loading="loadingDeleteFilial" @click="confirmDeleteFilial">Remover</v-btn>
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

    <v-card v-if="canRead" class="mt-6 filiais-card" elevation="4">
      <v-card-title class="table-title">Filiais cadastradas</v-card-title>
      <v-card-text>
        <v-row>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="filters.termo"
              label="Filtrar por nome ou cidade"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-text-field
              v-model="filters.cnpj"
              label="Filtrar por CNPJ"
              density="comfortable"
              variant="outlined"
              hide-details
            />
          </v-col>
        </v-row>

        <v-alert v-if="loadingList" type="info" variant="tonal" class="mt-4">
          Carregando filiais do backend...
        </v-alert>

        <div class="table-wrap desktop-only mt-4">
          <v-table density="comfortable">
            <thead>
              <tr>
                <th @click="setSort('id')" class="sortable-col" role="button">Id {{ sortIndicator('id') }}</th>
                <th @click="setSort('tenantId')" class="sortable-col" role="button">Tenant {{ sortIndicator('tenantId') }}</th>
                <th @click="setSort('codigo')" class="sortable-col" role="button">Codigo {{ sortIndicator('codigo') }}</th>
                <th @click="setSort('nomeFantasia')" class="sortable-col" role="button">Nome Fantasia {{ sortIndicator('nomeFantasia') }}</th>
                <th @click="setSort('razaoSocial')" class="sortable-col" role="button">Razao Social {{ sortIndicator('razaoSocial') }}</th>
                <th @click="setSort('cnpj')" class="sortable-col" role="button">CNPJ {{ sortIndicator('cnpj') }}</th>
                <th @click="setSort('matriz')" class="sortable-col" role="button">Matriz {{ sortIndicator('matriz') }}</th>
                <th @click="setSort('cidade')" class="sortable-col" role="button">Cidade {{ sortIndicator('cidade') }}</th>
                <th @click="setSort('estado')" class="sortable-col" role="button">UF {{ sortIndicator('estado') }}</th>
                <th @click="setSort('isActive')" class="sortable-col" role="button">Ativo {{ sortIndicator('isActive') }}</th>
                <th @click="setSort('createdAt')" class="sortable-col" role="button">Criado em {{ sortIndicator('createdAt') }}</th>
                <th>Acoes</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="item in filteredAndSortedFiliais" :key="item.id">
                <td>{{ item.id }}</td>
                <td>{{ item.tenantId }}</td>
                <td>{{ item.codigo }}</td>
                <td>{{ item.nomeFantasia || '-' }}</td>
                <td>{{ item.razaoSocial || '-' }}</td>
                <td>{{ formatCnpj(item.cnpj) }}</td>
                <td>
                  <v-chip size="small" :color="item.matriz ? 'info' : 'default'" variant="tonal">
                    {{ item.matriz ? 'Sim' : 'Nao' }}
                  </v-chip>
                </td>
                <td>{{ item.cidade || '-' }}</td>
                <td>{{ item.estado || '-' }}</td>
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
                      aria-label="Editar filial"
                      @click="editFilial(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir filial"
                      @click="openDeleteFilialDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </td>
              </tr>

              <tr v-if="!filteredAndSortedFiliais.length">
                <td colspan="12" class="empty-cell">Nenhuma filial encontrada com os filtros atuais.</td>
              </tr>
            </tbody>
          </v-table>
        </div>

        <div class="mobile-only mt-4">
          <v-row>
            <v-col cols="12" v-for="item in filteredAndSortedFiliais" :key="`m-${item.id}`">
              <v-card variant="outlined" class="mobile-item-card">
                <v-card-title class="mobile-item-title">
                  {{ item.nomeFantasia || item.razaoSocial || `Filial ${item.id}` }}
                </v-card-title>
                <v-card-text>
                  <div class="mobile-line"><strong>Id:</strong> {{ item.id }}</div>
                  <div class="mobile-line"><strong>Tenant:</strong> {{ item.tenantId }}</div>
                  <div class="mobile-line"><strong>Codigo:</strong> {{ item.codigo }}</div>
                  <div class="mobile-line"><strong>CNPJ:</strong> {{ formatCnpj(item.cnpj) }}</div>
                  <div class="mobile-line"><strong>Razao:</strong> {{ item.razaoSocial || '-' }}</div>
                  <div class="mobile-line"><strong>Matriz:</strong> {{ item.matriz ? 'Sim' : 'Nao' }}</div>
                  <div class="mobile-line"><strong>Cidade/UF:</strong> {{ item.cidade || '-' }} / {{ item.estado || '-' }}</div>
                  <div class="mobile-line"><strong>Status:</strong> {{ item.isActive ? 'Ativo' : 'Inativo' }}</div>
                  <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(item.createdAt) }}</div>
                  <div class="action-buttons mt-2">
                    <v-btn
                      v-if="canEdit"
                      icon="mdi-pencil"
                      size="small"
                      variant="text"
                      color="primary"
                      aria-label="Editar filial"
                      @click="editFilial(item)"
                    >
                    </v-btn>
                    <v-btn
                      v-if="canDelete"
                      icon="mdi-delete"
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Excluir filial"
                      @click="openDeleteFilialDialog(item.id, item.tenantId)"
                    >
                    </v-btn>
                  </div>
                </v-card-text>
              </v-card>
            </v-col>

            <v-col cols="12" v-if="!filteredAndSortedFiliais.length">
              <v-alert type="info" variant="tonal">Nenhuma filial encontrada com os filtros atuais.</v-alert>
            </v-col>
          </v-row>
        </div>
      </v-card-text>
    </v-card>
  </div>
</template>

<script>
import { computed, onMounted, ref } from 'vue'
import { clean, onlyDigits, SCREEN_KEYS, MASKS } from '@/helpers'
import { useScreenPermissions } from '@/composables/useScreenPermissions'
import { useApiRequest } from '@/composables/useApiRequest'
import { useAuthStore } from '@/stores/auth'
import api from '@/stores/axios'

export default {
  name: 'FiliaisForm',
  emits: ['saved'],
  setup(_, { emit }) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit, canDelete } = useScreenPermissions(SCREEN_KEYS.CAD_FILIAL)

    const form = ref(null)
    const valid = ref(false)
    const loading = ref(false)
    const loadingDeleteFilial = ref(false)
    const loadingList = ref(false)
    const loadingCep = ref(false)
    const isFormDialogOpen = ref(false)
    const isDeleteDialogOpen = ref(false)
    const pendingDeleteFilialId = ref(null)
    const pendingDeleteFilialTenantId = ref(null)

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const id = ref('')
    const tenantId = ref('')
    const codigo = ref('')
    const cnpj = ref('')
    const nomeFantasia = ref('')
    const razaoSocial = ref('')
    const matriz = ref(false)
    const cep = ref('')
    const rua = ref('')
    const numero = ref('')
    const bairro = ref('')
    const cidade = ref('')
    const estado = ref('')
    const complemento = ref('')
    const createdAt = ref(null)
    const createdBy = ref('')
    const updatedAt = ref(null)
    const updatedBy = ref('')
    const isActive = ref(true)

    const editingId = ref(null)
    const filiais = ref([])

    const filters = ref({
      termo: '',
      cnpj: ''
    })
    const sortBy = ref('createdAt')
    const sortDirection = ref('desc')

    const sessionTenantId = computed(() => Number(auth.tenantId || 0))
    const sessionUserId = computed(() => Number(auth.user?.id ?? auth.user?.Id ?? 0))
    const canSubmitCurrentMode = computed(() => (editingId.value ? canEdit.value : canSave.value))
    const formDialogTitle = computed(() => (editingId.value ? 'Editar Filial' : 'Nova Filial'))
    const submitButtonLabel = computed(() => (editingId.value ? 'Atualizar Registro' : 'Salvar Registro'))

    const codigoRules = [
      (v) => !clean(v) || Number(v) > 0 || 'Codigo deve ser maior que zero'
    ]

    const cnpjRules = [
      (v) => !!clean(v) || 'CNPJ e obrigatorio',
      (v) => onlyDigits(v).length === 14 || 'CNPJ deve ter 14 digitos'
    ]

    const nomeFantasiaRules = [
      (v) => !!clean(v) || 'Nome fantasia e obrigatorio'
    ]

    const razaoSocialRules = [
      (v) => !!clean(v) || 'Razao social e obrigatoria'
    ]

    const cepRules = [
      (v) => !!clean(v) || 'CEP e obrigatorio',
      (v) => onlyDigits(v).length === 8 || 'CEP deve ter 8 digitos'
    ]

    const ruaRules = [
      (v) => !!clean(v) || 'Rua e obrigatoria'
    ]

    const numeroRules = [
      (v) => !!clean(v) || 'Numero e obrigatorio'
    ]

    const bairroRules = [
      (v) => !!clean(v) || 'Bairro e obrigatorio'
    ]

    const cidadeRules = [
      (v) => !!clean(v) || 'Cidade e obrigatoria'
    ]

    const estadoRules = [
      (v) => !!clean(v) || 'UF e obrigatoria',
      (v) => clean(v).length === 2 || 'UF deve ter 2 letras'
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

    function normalizeFilial(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        tenantId: Number(item?.tenantId ?? item?.TenantId ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        cnpj: clean(item?.cnpj ?? item?.Cnpj ?? ''),
        nomeFantasia: clean(item?.nomeFantasia ?? item?.NomeFantasia ?? ''),
        razaoSocial: clean(item?.razaoSocial ?? item?.RazaoSocial ?? ''),
        matriz: toBoolean(item?.matriz ?? item?.Matriz ?? false),
        cep: clean(item?.cep ?? item?.Cep ?? ''),
        rua: clean(item?.rua ?? item?.Rua ?? ''),
        numero: clean(item?.numero ?? item?.Numero ?? ''),
        bairro: clean(item?.bairro ?? item?.Bairro ?? ''),
        cidade: clean(item?.cidade ?? item?.Cidade ?? ''),
        estado: clean(item?.estado ?? item?.Estado ?? ''),
        complemento: clean(item?.complemento ?? item?.Complemento ?? ''),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        createdBy: toNullableInt(item?.createdBy ?? item?.CreatedBy),
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? null,
        updatedBy: toNullableInt(item?.updatedBy ?? item?.UpdatedBy),
        isActive: toBoolean(item?.isActive ?? item?.IsActive ?? true),
        deleted: toBoolean(item?.deleted ?? item?.Deleted ?? false)
      }
    }

    async function fetchFiliais() {
      if (!canRead.value) return

      loadingList.value = true
      try {
        const tenant = sessionTenantId.value

        if (!tenant) {
          filiais.value = []
          showSnackbar('Nao foi possivel identificar o TenantId para carregar filiais.', 'warning')
          return
        }

        const result = await requestApi(
          () => api.get(`/api/filiais/tenant/${tenant}`),
          { errorMessage: 'Nao foi possivel carregar as filiais do backend.' }
        )
        if (!result.ok) {
          filiais.value = []
          return
        }

        const responseData = result.data
        const source = Array.isArray(responseData)
          ? responseData
          : Array.isArray(responseData?.items)
            ? responseData.items
            : Array.isArray(responseData?.filiais)
              ? responseData.filiais
              : Array.isArray(responseData?.Filiais)
                ? responseData.Filiais
                : []

        filiais.value = source.map(normalizeFilial)
      } finally {
        loadingList.value = false
      }
    }

    async function buscarCep() {
      const cepLimpo = onlyDigits(cep.value)

      if (cepLimpo.length !== 8) {
        showSnackbar('Informe um CEP valido com 8 digitos.', 'warning', 3500)
        return
      }

      loadingCep.value = true
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`, {
          method: 'GET',
          credentials: 'omit'
        })

        if (!response.ok) {
          throw new Error('Falha ao consultar ViaCEP')
        }

        const data = await response.json()

        if (data?.erro) {
          showSnackbar('CEP nao encontrado na ViaCEP.', 'warning', 3500)
          return
        }

        rua.value = clean(data?.logradouro)
        bairro.value = clean(data?.bairro)
        cidade.value = clean(data?.localidade)
        estado.value = clean(data?.uf).toUpperCase()
        complemento.value = clean(data?.complemento)
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel consultar o CEP na ViaCEP.', 'error', 4000)
      } finally {
        loadingCep.value = false
      }
    }

    async function handleSubmit() {
      if (!canSubmitCurrentMode.value) {
        showSnackbar(
          editingId.value
            ? 'Voce nao tem permissao para editar filiais.'
            : 'Voce nao tem permissao para salvar filiais.',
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
      const cnpjSanitizado = onlyDigits(cnpj.value)
      const nomeFantasiaSanitizado = clean(nomeFantasia.value)
      const razaoSocialSanitizada = clean(razaoSocial.value)
      const cepSanitizado = onlyDigits(cep.value)
      const ruaSanitizada = clean(rua.value)
      const numeroSanitizado = clean(numero.value)
      const bairroSanitizado = clean(bairro.value)
      const cidadeSanitizada = clean(cidade.value)
      const estadoSanitizado = clean(estado.value).toUpperCase()
      const complementoSanitizado = clean(complemento.value)

      const hasRequiredFields = tenantIdSanitizado > 0
        && cnpjSanitizado.length === 14
        && !!nomeFantasiaSanitizado
        && !!razaoSocialSanitizada
        && cepSanitizado.length === 8
        && !!ruaSanitizada
        && !!numeroSanitizado
        && !!bairroSanitizado
        && !!cidadeSanitizada
        && estadoSanitizado.length === 2

      if (!isFormValid || !hasRequiredFields) {
        showSnackbar('Preencha os campos obrigatorios para salvar a filial.', 'warning')
        return
      }

      loading.value = true
      try {
        const nowIso = new Date().toISOString()
        const existingItem = editingId.value
          ? filiais.value.find((item) => item.id === editingId.value)
          : null

        const payload = {
          id: editingId.value || undefined,
          tenantId: tenantIdSanitizado,
          codigo: codigoSanitizado || existingItem?.codigo || 0,
          cnpj: cnpjSanitizado || null,
          nomeFantasia: nomeFantasiaSanitizado || null,
          razaoSocial: razaoSocialSanitizada || null,
          matriz: matriz.value,
          cep: cepSanitizado || null,
          rua: ruaSanitizada || null,
          numero: numeroSanitizado || null,
          bairro: bairroSanitizado || null,
          cidade: cidadeSanitizada || null,
          estado: estadoSanitizado || null,
          complemento: complementoSanitizado || null,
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
            () => api.put(`/api/filiais/tenant/${tenantIdSanitizado}/id/${endpointId}`, payload),
            {
              errorMessage: 'Nao foi possivel atualizar a filial no backend.',
              showSuccess: true,
              successMessage: 'Filial atualizada com sucesso!'
            }
          )
          : await requestApi(
            () => api.post(`/api/filiais/tenant/${tenantIdSanitizado}/id/0`, payload),
            {
              errorMessage: 'Nao foi possivel salvar a filial no backend.',
              showSuccess: true,
              successMessage: 'Filial salva com sucesso!'
            }
          )

        if (!saveResult.ok) return

        await fetchFiliais()
        emit('saved', payload)
        clearForm()
        isFormDialogOpen.value = false
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de salvar filial.', 'error')
      } finally {
        loading.value = false
      }
    }

    function clearForm() {
      id.value = ''
      tenantId.value = sessionTenantId.value ? String(sessionTenantId.value) : ''
      codigo.value = ''
      cnpj.value = ''
      nomeFantasia.value = ''
      razaoSocial.value = ''
      matriz.value = false
      cep.value = ''
      rua.value = ''
      numero.value = ''
      bairro.value = ''
      cidade.value = ''
      estado.value = ''
      complemento.value = ''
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

    function editFilial(item) {
      if (!canEdit.value) {
        showSnackbar('Voce nao tem permissao para editar filiais.', 'warning')
        return
      }

      editingId.value = item.id
      id.value = String(item.id)
      tenantId.value = String(item.tenantId)
      codigo.value = item.codigo ? String(item.codigo) : ''
      cnpj.value = item.cnpj
      nomeFantasia.value = item.nomeFantasia
      razaoSocial.value = item.razaoSocial
      matriz.value = item.matriz
      cep.value = item.cep
      rua.value = item.rua
      numero.value = item.numero
      bairro.value = item.bairro
      cidade.value = item.cidade
      estado.value = item.estado
      complemento.value = item.complemento
      createdAt.value = item.createdAt
      createdBy.value = item.createdBy ? String(item.createdBy) : ''
      updatedAt.value = item.updatedAt
      updatedBy.value = item.updatedBy ? String(item.updatedBy) : ''
      isActive.value = item.isActive
      isFormDialogOpen.value = true
    }

    function openDeleteFilialDialog(filialId, filialTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir filiais.', 'warning')
        return
      }

      pendingDeleteFilialId.value = Number(filialId || 0)
      pendingDeleteFilialTenantId.value = Number(filialTenantId || sessionTenantId.value || 0)
      isDeleteDialogOpen.value = true
    }

    function cancelDeleteFilial() {
      isDeleteDialogOpen.value = false
      pendingDeleteFilialId.value = null
      pendingDeleteFilialTenantId.value = null
    }

    async function confirmDeleteFilial() {
      const filialId = Number(pendingDeleteFilialId.value || 0)
      const filialTenantId = Number(pendingDeleteFilialTenantId.value || 0)

      if (!filialId || !filialTenantId) {
        showSnackbar('Nao foi possivel identificar os dados da filial para exclusao.', 'warning')
        cancelDeleteFilial()
        return
      }

      loadingDeleteFilial.value = true
      try {
        await deleteFilial(filialId, filialTenantId)
      } finally {
        cancelDeleteFilial()
        loadingDeleteFilial.value = false
      }
    }

    async function deleteFilial(filialId, filialTenantId) {
      if (!canDelete.value) {
        showSnackbar('Voce nao tem permissao para excluir filiais.', 'warning')
        return
      }

      const tenantIdForDelete = Number(filialTenantId || sessionTenantId.value || 0)
      const filialIdForDelete = Number(filialId || 0)
      const usuarioIdForDelete = Number(sessionUserId.value || 0)

      if (!tenantIdForDelete || !filialIdForDelete || !usuarioIdForDelete) {
        showSnackbar('Nao foi possivel identificar os dados da filial para exclusao.', 'warning')
        return
      }

      loading.value = true
      try {
        const result = await requestApi(
          () => api.delete(`/api/filiais/tenant/${tenantIdForDelete}/id/${filialIdForDelete}/user/${usuarioIdForDelete}`),
          {
            errorMessage: 'Nao foi possivel excluir a filial no backend.',
            showSuccess: true,
            successMessage: 'Filial excluida com sucesso.',
            successTimeout: 3000
          }
        )
        if (!result.ok) return

        await fetchFiliais()
        if (editingId.value === filialIdForDelete) clearForm()
      } catch (error) {
        console.error(error)
        showSnackbar('Nao foi possivel concluir a operacao de exclusao da filial.', 'error')
      } finally {
        loading.value = false
      }
    }

    const filteredAndSortedFiliais = computed(() => {
      const termoFilter = clean(filters.value.termo).toLowerCase()
      const cnpjFilter = onlyDigits(filters.value.cnpj)

      const filtered = filiais.value.filter((item) => {
        const nomeFantasiaLower = item.nomeFantasia.toLowerCase()
        const razaoSocialLower = item.razaoSocial.toLowerCase()
        const cidadeLower = item.cidade.toLowerCase()
        const containsTerm = !termoFilter
          || nomeFantasiaLower.includes(termoFilter)
          || razaoSocialLower.includes(termoFilter)
          || cidadeLower.includes(termoFilter)

        const cnpjOk = !cnpjFilter || onlyDigits(item.cnpj).includes(cnpjFilter)

        return containsTerm && cnpjOk
      })

      return [...filtered].sort((a, b) => {
        const key = sortBy.value
        const dir = sortDirection.value === 'asc' ? 1 : -1

        if (key === 'createdAt') {
          return (new Date(a.createdAt || 0).getTime() - new Date(b.createdAt || 0).getTime()) * dir
        }

        if (key === 'isActive' || key === 'matriz') {
          return (Number(a[key]) - Number(b[key])) * dir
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

    function formatCnpj(value) {
      const digits = onlyDigits(value)
      if (digits.length !== 14) return value || '-'
      return `${digits.slice(0, 2)}.${digits.slice(2, 5)}.${digits.slice(5, 8)}/${digits.slice(8, 12)}-${digits.slice(12)}`
    }

    onMounted(() => {
      clearForm()
      fetchFiliais()
    })

    return {
      MASKS,
      form,
      valid,
      loading,
      loadingDeleteFilial,
      loadingList,
      loadingCep,
      isDeleteDialogOpen,
      snackbar,
      codigo,
      cnpj,
      nomeFantasia,
      razaoSocial,
      matriz,
      cep,
      rua,
      numero,
      bairro,
      cidade,
      estado,
      complemento,
      createdAt,
      createdBy,
      updatedAt,
      updatedBy,
      isActive,
      editingId,
      filiais,
      filters,
      canRead,
      canSave,
      canEdit,
      canDelete,
      canSubmitCurrentMode,
      isFormDialogOpen,
      formDialogTitle,
      submitButtonLabel,
      filteredAndSortedFiliais,
      codigoRules,
      cnpjRules,
      nomeFantasiaRules,
      razaoSocialRules,
      cepRules,
      ruaRules,
      numeroRules,
      bairroRules,
      cidadeRules,
      estadoRules,
      fetchFiliais,
      buscarCep,
      handleSubmit,
      clearForm,
      closeFormDialog,
      openCreateDialog,
      openDeleteFilialDialog,
      confirmDeleteFilial,
      cancelDeleteFilial,
      editFilial,
      deleteFilial,
      setSort,
      sortIndicator,
      formatDate,
      formatCnpj
    }
  }
}
</script>

<style scoped>
.filiais-form-wrap {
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
  gap: 10px;
  margin-bottom: 4px;
}

.dialog-title {
  color: var(--primary);
  font-weight: 700;
}

.cep-button-col {
  display: flex;
  align-items: center;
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

  .top-switch-row {
    justify-content: flex-start;
  }

  .cep-button-col {
    margin-top: -6px;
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
