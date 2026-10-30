<template>
  <div class="movimentos-estoque-form-wrap">
    <v-alert v-if="!canRead" type="warning" variant="tonal" class="mb-4">
      Voce nao tem permissao para visualizar o cadastro de movimentos de estoque.
    </v-alert>

    <template v-if="canRead">
      <div class="toolbar-row mb-4">
        <v-btn
          color="primary"
          :disabled="!canCreateMovimento"
          :title="canCreateMovimento ? 'Cadastrar novo movimento' : 'Sem permissao para cadastrar movimento'"
          @click="openMovimentoDialog"
        >
          Novo movimento
        </v-btn>

        <v-btn
          variant="tonal"
          color="primary"
          :loading="loadingMovimentos"
          @click="fetchMovimentos"
        >
          Atualizar lista
        </v-btn>
      </div>

      <v-row>
        <v-col cols="12" md="4">
          <v-select
            v-model="filters.filialId"
            :items="filialOptions"
            :disabled="!canViewOtherFiliais"
            item-title="title"
            item-value="value"
            label="Filial"
            density="comfortable"
            variant="outlined"
            no-data-text="Nenhuma filial encontrada"
            @update:model-value="onFilterFilialChanged"
          />
        </v-col>

        <v-col cols="12" md="4">
          <v-select
            v-model="filters.movimentoTipo"
            :items="movimentoTipoFilterOptions"
            item-title="title"
            item-value="value"
            label="Tipo de movimento"
            density="comfortable"
            variant="outlined"
            clearable
            no-data-text="Nenhum tipo encontrado"
          />
        </v-col>

        <v-col cols="12" md="4">
          <v-select
            v-model="filters.status"
            :items="statusFilterOptions"
            item-title="title"
            item-value="value"
            label="Status"
            density="comfortable"
            variant="outlined"
            clearable
            no-data-text="Nenhum status encontrado"
            @update:model-value="onPageChanged(1)"
          />
        </v-col>

      </v-row>

      <v-alert v-if="filters.codigo" type="info" variant="tonal" class="mb-4">
        Exibindo o movimento de código {{ filters.codigo }}.
        <v-btn variant="text" @click="filters.codigo = null; onPageChanged(1)">Exibir todos</v-btn>
      </v-alert>

      <v-alert v-if="!canApproveStockMove" type="info" variant="tonal" class="mb-4">
        Usuario sem permissao para aprovar ou reprovar movimentos (claim aprovaes).
      </v-alert>

      <v-card elevation="4">
        <v-card-title class="table-title">Movimentos de estoque</v-card-title>
        <v-card-text>
          <v-alert v-if="loadingMovimentos" type="info" variant="tonal" class="mb-4">
            Carregando movimentos...
          </v-alert>

          <div class="desktop-only">
            <v-table density="comfortable">
              <thead>
                <tr>
                  <th class="sortable-header" @click="toggleSort('id')">
                    <span>Id</span>
                    <span class="sort-icon">{{ getSortIcon('id') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('codigo')">
                    <span>Codigo</span>
                    <span class="sort-icon">{{ getSortIcon('codigo') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('movimentoTipo')">
                    <span>Tipo movimento</span>
                    <span class="sort-icon">{{ getSortIcon('movimentoTipo') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('filialOrigemDestino')">
                    <span>Filial origem/destino</span>
                    <span class="sort-icon">{{ getSortIcon('filialOrigemDestino') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('status')">
                    <span>Status</span>
                    <span class="sort-icon">{{ getSortIcon('status') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('motivo')">
                    <span>Motivo</span>
                    <span class="sort-icon">{{ getSortIcon('motivo') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('createdAt')">
                    <span>Criado em</span>
                    <span class="sort-icon">{{ getSortIcon('createdAt') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('usrCriacao')">
                    <span>Criado por</span>
                    <span class="sort-icon">{{ getSortIcon('usrCriacao') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('updatedAt')">
                    <span>Aprovado em</span>
                    <span class="sort-icon">{{ getSortIcon('updatedAt') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('usrAprov')">
                    <span>Aprovador</span>
                    <span class="sort-icon">{{ getSortIcon('usrAprov') }}</span>
                  </th>
                  <th class="sortable-header" @click="toggleSort('acoes')">
                    <span>Acoes</span>
                    <span class="sort-icon">{{ getSortIcon('acoes') }}</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                <template v-for="movimento in sortedMovimentos" :key="movimento.id">
                  <tr class="clickable-row" @click="toggleMovimentoExpanded(movimento)">
                    <td>{{ movimento.id }}</td>
                    <td>{{ formatCodigoMovimento(movimento.codigo) }}</td>
                    <td>{{ movimento.movimentoTipo || `Tipo ${movimento.movimentoTipoId || '-'}` }}</td>
                    <td>{{ movimento.filialOrigemDestino || '-' }}</td>
                    <td>
                      <v-chip
                        size="small"
                        :color="getStatusChipColor(movimento)"
                        variant="tonal"
                      >
                        {{ getStatusChipLabel(movimento) }}
                      </v-chip>
                    </td>
                    <td class="motivo-cell" :title="movimento.motivo || ''">{{ movimento.motivo || '-' }}</td>
                    <td>{{ formatDate(movimento.createdAt) }}</td>
                    <td>{{ movimento.usrCriacao || '-' }}</td>
                    <td>{{ formatDate(movimento.updatedAt) }}</td>
                    <td>{{ movimento.usrAprov || '-' }}</td>
                    <td>
                      <div class="action-buttons action-buttons-compact" @click.stop>
                        <v-btn
                          size="small"
                          icon
                          variant="text"
                          color="success"
                          aria-label="Aprovar movimento"
                          title="Aprovar movimento"
                          :disabled="!canApproveActions || !isMovimentoPendente(movimento) || loadingAprovacao"
                          @click="setMovimentoAprovacao(movimento, true)"
                        >
                          <v-icon size="18">mdi-check</v-icon>
                        </v-btn>
                        <v-btn
                          size="small"
                          icon
                          variant="text"
                          color="error"
                          aria-label="Reprovar movimento"
                          title="Reprovar movimento"
                          :disabled="!canApproveActions || !isMovimentoPendente(movimento) || isRetornoTransferencia(movimento) || loadingAprovacao"
                          @click="openMotivoDialog(movimento, 'rejeitar')"
                        >
                          <v-icon size="18">mdi-close</v-icon>
                        </v-btn>
                        <v-btn
                          size="small"
                          icon
                          variant="text"
                          color="warning"
                          aria-label="Cancelar movimento"
                          title="Cancelar movimento"
                          :disabled="!canApproveActions || !isMovimentoPendente(movimento) || isRetornoTransferencia(movimento) || loadingAprovacao"
                          @click="openMotivoDialog(movimento, 'cancelar')"
                        >
                          <v-icon size="18">mdi-cancel</v-icon>
                        </v-btn>
                      </div>
                    </td>
                  </tr>

                  <tr v-if="expandedMovimentoId === movimento.id">
                    <td colspan="11" class="nested-cell">
                      <div class="nested-title">Itens do movimento</div>

                      <v-alert
                        v-if="loadingMovimentoItensId === movimento.id"
                        type="info"
                        variant="tonal"
                        class="mb-3"
                      >
                        Carregando itens do movimento...
                      </v-alert>

                      <v-table v-else density="compact" class="nested-items-table">
                        <thead>
                          <tr>
                            <th>Fornecedor</th>
                            <th>Insumo</th>
                            <th>Quantidade</th>
                            <th>Unidade</th>
                            <th>Valor</th>
                          </tr>
                        </thead>
                        <tbody>
                          <tr v-for="item in getMovimentoItens(movimento.id)" :key="item.id || `${movimento.id}-${item.insumoId}`">
                            <td>{{ item.fornecedor || '-' }}</td>
                            <td>{{ item.insumo || getInsumoDescricao(item.insumoId) }}</td>
                            <td>{{ formatNumber(item.quantidade) }}</td>
                            <td>{{ item.unidade || '-' }}</td>
                            <td>{{ formatCurrency(item.valorUnitario) }}</td>
                          </tr>
                          <tr v-if="!getMovimentoItens(movimento.id).length">
                            <td colspan="5" class="empty-cell">Movimento sem itens.</td>
                          </tr>
                        </tbody>
                      </v-table>
                    </td>
                  </tr>
                </template>

                <tr v-if="!sortedMovimentos.length && !loadingMovimentos">
                  <td colspan="11" class="empty-cell">Nenhum movimento encontrado.</td>
                </tr>
              </tbody>
            </v-table>
          </div>

          <div class="mobile-only">
            <v-row>
              <v-col cols="12" v-for="movimento in sortedMovimentos" :key="`mov-mobile-${movimento.id}`">
                <v-card variant="outlined" class="mobile-item-card">
                  <v-card-title class="mobile-item-title">
                    {{ formatCodigoMovimento(movimento.codigo) }}
                  </v-card-title>
                  <v-card-text>
                    <div class="mobile-line"><strong>Id:</strong> {{ movimento.id }}</div>
                    <div class="mobile-line"><strong>Tipo movimento:</strong> {{ movimento.movimentoTipo || `Tipo ${movimento.movimentoTipoId || '-'}` }}</div>
                    <div class="mobile-line"><strong>Filial origem/destino:</strong> {{ movimento.filialOrigemDestino || '-' }}</div>
                    <div class="mobile-line">
                      <strong>Status:</strong>
                      <v-chip
                        size="small"
                        :color="getStatusChipColor(movimento)"
                        variant="tonal"
                      >
                        {{ getStatusChipLabel(movimento) }}
                      </v-chip>
                    </div>
                    <div class="mobile-line"><strong>Motivo:</strong> {{ movimento.motivo || '-' }}</div>
                    <div class="mobile-line"><strong>Criado em:</strong> {{ formatDate(movimento.createdAt) }}</div>
                    <div class="mobile-line"><strong>Criado por:</strong> {{ movimento.usrCriacao || '-' }}</div>
                    <div class="mobile-line"><strong>Aprovado em:</strong> {{ formatDate(movimento.updatedAt) }}</div>
                    <div class="mobile-line"><strong>Aprovador:</strong> {{ movimento.usrAprov || '-' }}</div>
                    <div class="action-buttons action-buttons-compact mt-3">
                      <v-btn
                        size="small"
                        icon
                        variant="tonal"
                        color="success"
                        aria-label="Aprovar movimento"
                        title="Aprovar movimento"
                        :disabled="!canApproveActions || !isMovimentoPendente(movimento) || loadingAprovacao"
                        @click="setMovimentoAprovacao(movimento, true)"
                      >
                        <v-icon size="18">mdi-check</v-icon>
                      </v-btn>
                      <v-btn
                        size="small"
                        icon
                        variant="tonal"
                        color="error"
                        aria-label="Reprovar movimento"
                        title="Reprovar movimento"
                        :disabled="!canApproveActions || !isMovimentoPendente(movimento) || isRetornoTransferencia(movimento) || loadingAprovacao"
                        @click="openMotivoDialog(movimento, 'rejeitar')"
                      >
                        <v-icon size="18">mdi-close</v-icon>
                      </v-btn>
                      <v-btn
                        size="small"
                        icon
                        variant="tonal"
                        color="warning"
                        aria-label="Cancelar movimento"
                        title="Cancelar movimento"
                        :disabled="!canApproveActions || !isMovimentoPendente(movimento) || isRetornoTransferencia(movimento) || loadingAprovacao"
                        @click="openMotivoDialog(movimento, 'cancelar')"
                      >
                        <v-icon size="18">mdi-cancel</v-icon>
                      </v-btn>
                    </div>

                    <v-btn
                      class="mt-3"
                      size="small"
                      variant="tonal"
                      color="primary"
                      block
                      @click="toggleMovimentoExpanded(movimento)"
                    >
                      {{ expandedMovimentoId === movimento.id ? 'Ocultar itens' : 'Ver itens' }}
                    </v-btn>

                    <div v-if="expandedMovimentoId === movimento.id" class="mt-3">
                      <v-alert
                        v-if="loadingMovimentoItensId === movimento.id"
                        type="info"
                        variant="tonal"
                      >
                        Carregando itens do movimento...
                      </v-alert>

                      <template v-else>
                        <div class="nested-title mb-2">Itens do movimento</div>
                        <v-card
                          v-for="item in getMovimentoItens(movimento.id)"
                          :key="item.id || `mob-${movimento.id}-${item.insumoId}`"
                          variant="outlined"
                          class="mb-2"
                        >
                          <v-card-text>
                            <div class="mobile-line"><strong>Fornecedor:</strong> {{ item.fornecedor || '-' }}</div>
                            <div class="mobile-line"><strong>Insumo:</strong> {{ item.insumo || getInsumoDescricao(item.insumoId) }}</div>
                            <div class="mobile-line"><strong>Quantidade:</strong> {{ formatNumber(item.quantidade) }}</div>
                            <div class="mobile-line"><strong>Unidade:</strong> {{ item.unidade || '-' }}</div>
                            <div class="mobile-line"><strong>Valor:</strong> {{ formatCurrency(item.valorUnitario) }}</div>
                          </v-card-text>
                        </v-card>
                        <v-alert v-if="!getMovimentoItens(movimento.id).length" type="info" variant="tonal">
                          Movimento sem itens.
                        </v-alert>
                      </template>
                    </div>
                  </v-card-text>
                </v-card>
              </v-col>

              <v-col cols="12" v-if="!sortedMovimentos.length && !loadingMovimentos">
                <v-alert type="info" variant="tonal">Nenhum movimento encontrado.</v-alert>
              </v-col>
            </v-row>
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
                :disabled="loadingMovimentos"
                @update:model-value="onPageSizeChanged"
              />

              <v-pagination
                :model-value="pagination.page"
                :length="pagination.totalPages"
                :total-visible="7"
                density="comfortable"
                :disabled="loadingMovimentos || pagination.totalPages <= 1"
                @update:model-value="onPageChanged"
              />
            </div>
          </div>
        </v-card-text>
      </v-card>
    </template>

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

            <v-col v-if="toIntId(movimentoForm.movimentoTipoId) === 4" cols="12" md="6">
              <v-text-field
                v-model="movimentoForm.valorUnitario"
                @update:model-value="onValorUnitarioInput"
                label="Valor unitario"
                :disabled="!isMovimentoTipoSelected"
                inputmode="numeric"
                density="comfortable"
                variant="outlined"
              />
            </v-col>

            <v-col cols="12">
              <div class="stock-quantity-label">
                Quantidade em estoque: <strong>{{ selectedMovimentoInsumoQuantidadeLabel }}</strong>
              </div>
            </v-col>
          </v-row>

          <div class="movement-actions mt-2">
            <v-btn color="primary" :disabled="!isMovimentoTipoSelected" @click="addMovimentoItem">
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
                      size="small"
                      variant="text"
                      color="error"
                      aria-label="Remover item"
                      @click="removeMovimentoItem(item.id)"
                    >
                      Remover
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

    <v-dialog v-model="isMotivoDialogOpen" max-width="600" persistent>
      <v-card class="motivo-dialog-card" rounded="xl">
        <div class="motivo-dialog-header" :class="`motivo-dialog-header--${motivoAction}`">
          <div class="motivo-dialog-icon">
            <v-icon size="25">{{ motivoAction === 'cancelar' ? 'mdi-cancel' : 'mdi-close-circle-outline' }}</v-icon>
          </div>
          <div class="motivo-dialog-heading">
            <div class="motivo-dialog-eyebrow">JUSTIFICATIVA OBRIGATÓRIA</div>
            <div class="motivo-dialog-title">
              {{ motivoAction === 'cancelar' ? 'Cancelar movimento' : 'Rejeitar movimento' }}
            </div>
          </div>
          <v-chip size="small" variant="tonal" color="white">
            {{ motivoAction === 'cancelar' ? 'Cancelamento' : 'Rejeição' }}
          </v-chip>
        </div>

        <v-card-text class="motivo-dialog-content">
          <p class="motivo-dialog-description">
            Explique o motivo desta decisão. A justificativa ficará registrada junto ao movimento.
          </p>

          <div v-if="movimentoMotivoAlvo" class="motivo-movement-summary">
            <v-icon size="20" color="primary">mdi-file-document-outline</v-icon>
            <div class="motivo-movement-details">
              <span class="motivo-movement-label">Movimento {{ formatCodigoMovimento(movimentoMotivoAlvo.codigo) }}</span>
              <span class="motivo-movement-type">
                {{ movimentoMotivoAlvo.movimentoTipo || `Tipo ${movimentoMotivoAlvo.movimentoTipoId || '-'}` }}
                <template v-if="movimentoMotivoAlvo.filialOrigemDestino"> · {{ movimentoMotivoAlvo.filialOrigemDestino }}</template>
              </span>
            </div>
          </div>

          <v-textarea
            v-model="motivoInput"
            class="motivo-textarea mt-5"
            label="Motivo da decisão"
            placeholder="Descreva de forma clara por que este movimento será alterado"
            variant="outlined"
            rows="4"
            auto-grow
            counter
            maxlength="1000"
            :disabled="loadingAprovacao"
            hide-details="auto"
            autofocus
          />
          <div class="motivo-dialog-hint">
            <v-icon size="15">mdi-information-outline</v-icon>
            Informe pelo menos um caractere para continuar.
          </div>
        </v-card-text>

        <v-divider />
        <v-card-actions class="motivo-dialog-actions">
          <v-btn variant="text" color="primary" :disabled="loadingAprovacao" @click="closeMotivoDialog">Voltar</v-btn>
          <v-btn
            :color="motivoAction === 'cancelar' ? 'warning' : 'error'"
            :class="`motivo-confirm-button motivo-confirm-button--${motivoAction}`"
            variant="flat"
            rounded="lg"
            :prepend-icon="motivoAction === 'cancelar' ? 'mdi-cancel' : 'mdi-close-circle-outline'"
            :loading="loadingAprovacao"
            :disabled="loadingAprovacao || !motivoValido"
            @click="confirmMotivoMovimento"
          >
            {{ motivoAction === 'cancelar' ? 'Confirmar cancelamento' : 'Confirmar rejeição' }}
          </v-btn>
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

function formatMoneyTyping(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (!digits) return ''

  const cents = digits.slice(-2).padStart(2, '0')
  const integerRaw = digits.slice(0, -2) || '0'
  const integerNormalized = integerRaw.replace(/^0+(?=\d)/, '') || '0'
  const integerFormatted = integerNormalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.')

  return `${integerFormatted},${cents}`
}

function resolveUserDisplayName(value) {
  if (!value) return ''
  if (typeof value === 'string' || typeof value === 'number') return clean(value)
  if (typeof value !== 'object') return ''

  return clean(
    value?.nome
    ?? value?.Nome
    ?? value?.name
    ?? value?.Name
    ?? value?.usuario
    ?? value?.Usuario
    ?? value?.username
    ?? value?.userName
    ?? ''
  )
}

export default {
  name: 'MovimentosEstoqueForm',
  props: { initialContext: { type: Object, default: () => ({}) } },
  setup(props) {
    const auth = useAuthStore()
    const { canRead, canSave, canEdit } = useScreenPermissions(SCREEN_KEYS.CAD_MOVIMENTOS_ESTOQUE)

    const loadingFiliais = ref(false)
    const loadingMovimentos = ref(false)
    const loadingMovimentoTipos = ref(false)
    const loadingMovimentoInsumos = ref(false)
    const loadingMovimentoFornecedores = ref(false)
    const loadingMovimentoSave = ref(false)
    const loadingAprovacao = ref(false)
    const isMovimentoDialogOpen = ref(false)
    const isMotivoDialogOpen = ref(false)
    const motivoAction = ref('rejeitar')
    const motivoInput = ref('')
    const movimentoMotivoAlvo = ref(null)
    const motivoValido = computed(() => Boolean(clean(motivoInput.value)))

    const snackbar = ref({
      show: false,
      text: '',
      color: 'error',
      timeout: 4000
    })

    const filiais = ref([])
    const items = ref([])
    const movimentos = ref([])
    const movimentoTipos = ref([])
    const movimentoInsumos = ref([])
    const movimentoFornecedores = ref([])
    const movimentoItensById = ref({})
    const expandedMovimentoId = ref(null)
    const loadingMovimentoItensId = ref(0)

    const filters = ref({
      filialId: null,
      movimentoTipo: null,
      status: props.initialContext.status || null,
      codigo: props.initialContext.codigo || null
    })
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
    const sortBy = ref('id')
    const sortDirection = ref('asc')

    const movimentoForm = ref({
      filialId: null,
      movimentoTipoId: null,
      filialTransferenciaId: null,
      insumoId: null,
      insumoUnidadeId: null,
      fornecedorId: null,
      quantidade: '',
      valorUnitario: ''
    })

    const movimentoItens = ref([])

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
    const canApproveStockMove = computed(() => toBoolean(auth.canApproveStockMove))
    const canCreateMovimento = computed(() => canSave.value || canEdit.value)
    const canApproveActions = computed(() => canApproveStockMove.value && (canSave.value || canEdit.value))

    const filialOptions = computed(() => filiais.value)
    const movimentoTipoOptions = computed(() => movimentoTipos.value)
    const movimentoInsumoOptions = computed(() => movimentoInsumos.value)
    const movimentoTipoSelecionadoId = computed(() => toIntId(movimentoForm.value.movimentoTipoId))
    const isTipoComControleEstoque = computed(() => movimentoTipoSelecionadoId.value === 2 || movimentoTipoSelecionadoId.value === 5)
    const isTipoSemFornecedor = computed(() => [2, 3, 4, 5].includes(movimentoTipoSelecionadoId.value))
    const isTipoQuantidadePermiteZero = computed(() => movimentoTipoSelecionadoId.value === 4)
    const quantidadeMin = computed(() => (isTipoQuantidadePermiteZero.value ? 0 : 0.01))
    const showFornecedorField = computed(() => !isTipoSemFornecedor.value)
    const isMovimentoTipoSelected = computed(() => movimentoTipoSelecionadoId.value > 0)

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
      return `Mostrando ${first}-${last} de ${total} movimentos`
    })
    const movimentoTipoFilterOptions = computed(() => {
      const unique = new Set()
      for (const item of movimentos.value) {
        const value = clean(item?.movimentoTipo)
        if (value) unique.add(value)
      }
      return [...unique].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((value) => ({ title: value, value }))
    })
    const statusFilterOptions = computed(() => {
      const unique = new Set()
      for (const item of movimentos.value) {
        const value = clean(item?.status)
        if (value) unique.add(value)
      }
      return [...unique].sort((a, b) => a.localeCompare(b, 'pt-BR')).map((value) => ({ title: value, value }))
    })
    const filteredMovimentos = computed(() => {
      const tipo = clean(filters.value.movimentoTipo)
      const status = clean(filters.value.status)

      return movimentos.value.filter((item) => {
        const matchTipo = !tipo || clean(item?.movimentoTipo) === tipo
        const matchStatus = !status || clean(item?.status) === status
        return matchTipo && matchStatus
      })
    })
    const sortedMovimentos = computed(() => {
      const source = [...filteredMovimentos.value]
      const key = clean(sortBy.value)
      const direction = sortDirection.value === 'desc' ? -1 : 1

      if (!key) return source

      source.sort((a, b) => {
        const av = getSortValue(a, key)
        const bv = getSortValue(b, key)

        if (typeof av === 'number' && typeof bv === 'number') {
          return (av - bv) * direction
        }

        const left = clean(av).toLocaleLowerCase('pt-BR')
        const right = clean(bv).toLocaleLowerCase('pt-BR')
        const compared = left.localeCompare(right, 'pt-BR', { numeric: true, sensitivity: 'base' })

        if (compared !== 0) return compared * direction
        return (Number(a?.id || 0) - Number(b?.id || 0)) * direction
      })

      return source
    })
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

    function showSnackbar(text, color = 'error', timeout = 4000) {
      snackbar.value = { show: true, text, color, timeout }
    }

    const { requestApi } = useApiRequest(showSnackbar)

    function extractItemsFromResponse(responseData, candidateKeys = []) {
      if (Array.isArray(responseData)) return responseData

      for (const key of candidateKeys) {
        if (Array.isArray(responseData?.[key])) return responseData[key]
      }

      if (Array.isArray(responseData?.items)) return responseData.items
      return []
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
        custoMedio: toDecimal(item?.custoMedio ?? item?.CustoMedio ?? 0)
      }
    }

    function normalizeMovimentoFornecedor(item) {
      const fornecedorId = Number(item?.fornecedorId ?? item?.fornecedorid ?? item?.FornecedorId ?? 0)
      if (!fornecedorId) return null

      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        fornecedorId,
        fornecedor: clean(
          item?.forncedor
          ?? item?.Forncedor
          ?? item?.fornecedor
          ?? item?.Fornecedor
          ?? item?.fornecedorNome
          ?? item?.FornecedorNome
          ?? ''
        ) || `Fornecedor ${fornecedorId}`,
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

    function normalizeMovimentoItem(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        movimentosEstoqueId: Number(item?.movimentosEstoqueId ?? item?.MovimentosEstoqueId ?? 0),
        insumoId: Number(item?.insumoId ?? item?.InsumoId ?? 0),
        insumo: clean(item?.insumo ?? item?.Insumo ?? item?.insumoNome ?? item?.InsumoNome ?? ''),
        fornecedorId: Number(item?.fornecedorId ?? item?.FornecedorId ?? 0),
        fornecedor: clean(item?.fornecedor ?? item?.Fornecedor ?? ''),
        unidadeId: toIntId(
          item?.unidadeId
          ?? item?.UnidadeId
          ?? item?.unidadeMedidaId
          ?? item?.UnidadeMedidaId
          ?? 0
        ),
        unidade: clean(item?.unidade ?? item?.Unidade ?? item?.unidadeMedida ?? item?.UnidadeMedida ?? ''),
        quantidade: toDecimal(item?.quantidade ?? item?.Quantidade ?? 0),
        quantidadeAtual: toDecimal(item?.quantidadeAtual ?? item?.QuantidadeAtual ?? 0),
        valorUnitario: toDecimal(item?.valorUnitario ?? item?.ValorUnitario ?? 0)
      }
    }

    function normalizeMovimento(item) {
      return {
        id: Number(item?.id ?? item?.Id ?? 0),
        codigo: Number(item?.codigo ?? item?.Codigo ?? 0),
        filialId: Number(item?.filialId ?? item?.FilialId ?? 0),
        filial: clean(item?.filial ?? item?.Filial ?? item?.filialNome ?? item?.FilialNome ?? ''),
        movimentoTipoId: Number(item?.movimentoTipoId ?? item?.MovimentoTipoId ?? 0),
        movimentoTipo: clean(item?.movimentoTipo ?? item?.MovimentoTipo ?? item?.tipoMovimento ?? item?.TipoMovimento ?? ''),
        filialOrigemDestino: clean(item?.filialOrigemDestino ?? item?.FilialOrigemDestino ?? item?.filialTransferencia ?? item?.FilialTransferencia ?? ''),
        motivo: clean(item?.motivo ?? item?.Motivo ?? ''),
        aprovStatusId: Number(item?.aprovStatusId ?? item?.AprovStatusId ?? 0),
        usuarioNome: clean(item?.usuarioNome ?? item?.UsuarioNome ?? ''),
        status: clean(item?.status ?? item?.Status ?? ''),
        aprovado: typeof item?.aprovado === 'boolean' ? item.aprovado : (typeof item?.Aprovado === 'boolean' ? item.Aprovado : null),
        createdAt: item?.createdAt ?? item?.CreatedAt ?? null,
        updatedAt: item?.updatedAt ?? item?.UpdatedAt ?? item?.updatedat ?? item?.Updatedat ?? null,
        usrAprov: resolveUserDisplayName(
          item?.usrAprov
          ?? item?.UsrAprov
          ?? item?.usraprov
          ?? item?.Usraprov
          ?? item?.usuarioAprovacao
          ?? item?.UsuarioAprovacao
          ?? ''
        ),
        usrCriacao: resolveUserDisplayName(
          item?.usrCriacao
          ?? item?.UsrCriacao
          ?? item?.usrcriacao
          ?? item?.Usrcriacao
          ?? item?.usuarioCriacao
          ?? item?.UsuarioCriacao
          ?? ''
        )
      }
    }

    function getFilialDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      return filialMap.value.get(key) || `Filial ${key}`
    }

    function getInsumoDescricao(value) {
      const key = Number(value || 0)
      if (!key) return '-'
      const fromItems = insumoDescricaoMap.value.get(key)
      return fromItems || `Insumo ${key}`
    }

    function formatDate(value) {
      if (!value) return '-'
      return new Date(value).toLocaleDateString('pt-BR')
    }

    function formatCodigoMovimento(value) {
      if (value === null || value === undefined || value === '') return '-'
      return String(value)
    }

    function getAprovacaoLabel(movimento) {
      if (movimento?.aprovado === true) return 'Aprovado'
      if (movimento?.aprovado === false) return 'Reprovado'

      const status = clean(movimento?.status).toLowerCase()
      if (!status) return 'Pendente'
      if (status.includes('reprov') || status.includes('cancel')) return 'Reprovado'
      if (status.includes('aprov')) return 'Aprovado'
      return 'Pendente'
    }

    function isMovimentoPendente(movimento) {
      const statusId = Number(movimento?.aprovStatusId ?? movimento?.AprovStatusId ?? 0)
      if (statusId > 0) return statusId === 1
      if (typeof movimento?.aprovado === 'boolean' || typeof movimento?.Aprovado === 'boolean') return false
      const status = clean(movimento?.status ?? movimento?.Status).toLowerCase()
      return status.includes('pend')
    }

    function isRetornoTransferencia(movimento) {
      const tipoId = Number(movimento?.movimentoTipoId ?? movimento?.MovimentoTipoId ?? 0)
      const tipo = clean(movimento?.movimentoTipo ?? movimento?.MovimentoTipo).toLowerCase()
      return tipoId === 10 || tipo.includes('retorno transf')
    }

    function getAprovacaoColor(movimento) {
      const label = getAprovacaoLabel(movimento)
      if (label === 'Aprovado') return 'success'
      if (label === 'Reprovado') return 'error'
      return 'warning'
    }

    function getStatusChipLabel(movimento) {
      const status = clean(movimento?.status)
      return status || '-'
    }

    function getStatusChipColor(movimento) {
      const label = clean(movimento?.status).toLowerCase()
      if (label.includes('aprov')) return 'success'
      if (label.includes('reprov') || label.includes('rejeit') || label.includes('cancel')) return 'error'
      if (label.includes('pend')) return 'warning'
      return 'info'
    }

    function getSortValue(movimento, key) {
      const normalizedKey = clean(key)

      if (normalizedKey === 'id') return Number(movimento?.id || 0)
      if (normalizedKey === 'codigo') return Number(movimento?.codigo || 0)
      if (normalizedKey === 'filial') return movimento?.filial || getFilialDescricao(movimento?.filialId)
      if (normalizedKey === 'movimentoTipo') return movimento?.movimentoTipo || ''
      if (normalizedKey === 'status') return movimento?.status || ''
      if (normalizedKey === 'motivo') return movimento?.motivo || ''
      if (normalizedKey === 'createdAt') return new Date(movimento?.createdAt || 0).getTime()
      if (normalizedKey === 'updatedAt') return new Date(movimento?.updatedAt || 0).getTime()
      if (normalizedKey === 'usrAprov') return movimento?.usrAprov || ''
      if (normalizedKey === 'usrCriacao') return movimento?.usrCriacao || ''
      if (normalizedKey === 'filialOrigemDestino') return movimento?.filialOrigemDestino || ''
      if (normalizedKey === 'aprovacao') return getAprovacaoLabel(movimento)
      if (normalizedKey === 'acoes') return Number(movimento?.id || 0)

      return ''
    }

    function getSortIcon(key) {
      if (sortBy.value !== key) return '↕'
      return sortDirection.value === 'asc' ? '↑' : '↓'
    }

    function toggleSort(key) {
      if (sortBy.value === key) {
        sortDirection.value = sortDirection.value === 'asc' ? 'desc' : 'asc'
        return
      }

      sortBy.value = key
      sortDirection.value = 'asc'
    }

    function formatNumber(value) {
      return Number(toDecimal(value)).toLocaleString('pt-BR', {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2
      })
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

    function getSelectedMovimentoFornecedorLink(fornecedorId) {
      const id = Number(fornecedorId || 0)
      if (!id) return null
      return movimentoFornecedores.value.find((item) => Number(item.fornecedorId) === id) || null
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

        const source = extractItemsFromResponse(result.data, ['filiais', 'Filiais'])
        filiais.value = source.map(normalizeFilial).filter((item) => item.value > 0)
      } finally {
        loadingFiliais.value = false
      }
    }

    async function fetchMovimentos() {
      const tenant = sessionTenantId.value
      const selectedFilial = toIntId(filters.value.filialId)
      const filial = canViewOtherFiliais.value
        ? selectedFilial
        : (loggedUserFilialId.value || selectedFilial)

      if (!tenant || !filial) {
        movimentos.value = []
        pagination.value.totalItems = 0
        pagination.value.totalPages = 1
        expandedMovimentoId.value = null
        movimentoItensById.value = {}
        return
      }

      loadingMovimentos.value = true
      try {
        const page = Math.max(1, Number(pagination.value.page || 1))
        const pageSize = Math.max(1, Number(pagination.value.pageSize || 20))

        const result = await requestApi(
          () => api.get(`/api/MovimentosEstoque/tenant/${tenant}/filial/${filial}/movimentos/page/${page}/size/${pageSize}`, { params: { statusId: filters.value.status === 'Pendente' ? 1 : null, codigo: filters.value.codigo } }),
          { errorMessage: 'Nao foi possivel carregar os movimentos de estoque.' }
        )
        if (!result.ok) {
          movimentos.value = []
          pagination.value.totalItems = 0
          pagination.value.totalPages = 1
          expandedMovimentoId.value = null
          movimentoItensById.value = {}
          return
        }

        const responseData = result.data
        const source = extractItemsFromResponse(responseData, ['items', 'Items', 'movimentosEstoque', 'MovimentosEstoque', 'movimentos', 'Movimentos'])
        movimentos.value = source.map(normalizeMovimento).filter((item) => item.id > 0)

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

        expandedMovimentoId.value = null
        movimentoItensById.value = {}
      } finally {
        loadingMovimentos.value = false
      }
    }

    async function fetchMovimentoItens(movimentoIdValue) {
      const tenantId = Number(sessionTenantId.value || 0)
      const movimentoId = Number(movimentoIdValue || 0)
      if (!tenantId || !movimentoId) return

      if (Array.isArray(movimentoItensById.value[movimentoId])) return

      loadingMovimentoItensId.value = movimentoId
      try {
        const result = await requestApi(
          () => api.get(`/api/MovimentosEstoque/tenant/${tenantId}/itens/${movimentoId}`),
          { errorMessage: 'Nao foi possivel carregar os itens do movimento.', errorColor: 'warning' }
        )

        if (!result.ok) {
          movimentoItensById.value = {
            ...movimentoItensById.value,
            [movimentoId]: []
          }
          return
        }

        const source = extractItemsFromResponse(result.data, ['itens', 'Itens', 'items', 'Items'])
        movimentoItensById.value = {
          ...movimentoItensById.value,
          [movimentoId]: source.map(normalizeMovimentoItem)
        }
      } finally {
        loadingMovimentoItensId.value = 0
      }
    }

    function getMovimentoItens(movimentoIdValue) {
      const movimentoId = Number(movimentoIdValue || 0)
      if (!movimentoId) return []
      return movimentoItensById.value[movimentoId] || []
    }

    async function toggleMovimentoExpanded(movimento) {
      const movimentoId = Number(movimento?.id || 0)
      if (!movimentoId) return

      if (expandedMovimentoId.value === movimentoId) {
        expandedMovimentoId.value = null
        return
      }

      expandedMovimentoId.value = movimentoId
      await fetchMovimentoItens(movimentoId)
    }

    async function fetchItensEstoqueByFilial(filialIdValue) {
      const tenant = sessionTenantId.value
      const filial = toIntId(filialIdValue)

      if (!tenant || !filial) {
        items.value = []
        return
      }

      const result = await requestApi(
        () => api.get(`/api/EstoquesFiliais/tenant/${tenant}/filial/${filial}/page/1/size/500`),
        { errorMessage: 'Nao foi possivel carregar os itens de estoque para lookup.', errorColor: 'warning' }
      )

      if (!result.ok) {
        items.value = []
        return
      }

      items.value = extractItemsFromResponse(result.data, ['estoquesFiliais', 'EstoquesFiliais', 'Items'])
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
        movimentoInsumos.value = source.map(normalizeMovimentoInsumo).filter((item) => item && item.value > 0)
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

    function resetMovimentoForm() {
      const defaultMovimentoFilialId = (canViewOtherFiliais.value ? toIntId(filters.value.filialId) : loggedUserFilialId.value)
        || loggedUserFilialId.value
        || resolveDefaultFilialId()
        || null

      movimentoForm.value = {
        filialId: defaultMovimentoFilialId,
        movimentoTipoId: null,
        filialTransferenciaId: null,
        insumoId: null,
        insumoUnidadeId: null,
        fornecedorId: null,
        quantidade: '',
        valorUnitario: ''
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
        fetchMovimentoInsumosLookup(movimentoForm.value.filialId),
        fetchItensEstoqueByFilial(movimentoForm.value.filialId)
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

    async function onFilterFilialChanged(value) {
      if (!canViewOtherFiliais.value) {
        filters.value.filialId = loggedUserFilialId.value || toIntId(value) || null
      } else {
        filters.value.filialId = toIntId(value) || null
      }
      filters.value.codigo = null
      pagination.value.page = 1
      expandedMovimentoId.value = null
      movimentoItensById.value = {}
      await fetchMovimentos()
    }

    async function onPageChanged(value) {
      const page = Number(value || 1)
      pagination.value.page = page > 0 ? page : 1
      expandedMovimentoId.value = null
      await fetchMovimentos()
    }

    async function onPageSizeChanged(value) {
      const pageSize = Number(value || pagination.value.pageSize)
      pagination.value.pageSize = pageSize > 0 ? pageSize : 20
      pagination.value.page = 1
      expandedMovimentoId.value = null
      await fetchMovimentos()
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
      movimentoForm.value.valorUnitario = ''
      movimentoFornecedores.value = []

      await Promise.all([
        fetchMovimentoTiposByFilial(filial),
        fetchMovimentoInsumosLookup(filial),
        fetchItensEstoqueByFilial(filial)
      ])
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
        movimentoForm.value.valorUnitario = ''
        movimentoFornecedores.value = []
      }

      if (tipo !== 4) {
        movimentoForm.value.valorUnitario = ''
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

    function onValorUnitarioInput(value) {
      movimentoForm.value.valorUnitario = formatMoneyTyping(value)
    }

    function addMovimentoItem() {
      const filialIdSelecionada = toIntId(movimentoForm.value.filialId)
      const movimentoTipoSelecionado = toIntId(movimentoForm.value.movimentoTipoId)
      const insumoIdSelecionado = toIntId(movimentoForm.value.insumoId)
      const fornecedorSelecionado = movimentoForm.value.fornecedorId
      const quantidade = toDecimal(movimentoForm.value.quantidade)
      const valorUnitarioInformado = toDecimal(movimentoForm.value.valorUnitario)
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

        if (!(valorUnitarioInformado > 0)) {
          showSnackbar('Para ajuste, informe o valor unitario do item.', 'warning')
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
          valorUnitario: movimentoTipoSelecionado === 4
            ? Number(valorUnitarioInformado)
            : Number(fornecedorLink?.custo ?? insumoLookup?.custoMedio ?? baseItem?.custoMedio ?? 0),
          custoMedio: Number(insumoLookup?.custoMedio ?? baseItem?.custoMedio ?? 0)
        }
      ]

      movimentoForm.value.insumoId = null
      movimentoForm.value.insumoUnidadeId = null
      movimentoForm.value.fornecedorId = null
      movimentoForm.value.quantidade = ''
      movimentoForm.value.valorUnitario = ''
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

        await fetchMovimentos()
        closeMovimentoDialog()
      } finally {
        loadingMovimentoSave.value = false
      }
    }

    function openMotivoDialog(movimento, action) {
      if (!canApproveActions.value) {
        showSnackbar('Usuario sem permissao para rejeitar ou cancelar movimentos.', 'warning')
        return
      }
      if (!isMovimentoPendente(movimento) || isRetornoTransferencia(movimento)) {
        showSnackbar('Somente movimentos pendentes podem ser alterados; Retorno Transf. permite apenas aprovar.', 'warning')
        return
      }
      movimentoMotivoAlvo.value = movimento
      motivoAction.value = action === 'cancelar' ? 'cancelar' : 'rejeitar'
      motivoInput.value = ''
      isMotivoDialogOpen.value = true
    }

    function closeMotivoDialog() {
      isMotivoDialogOpen.value = false
      movimentoMotivoAlvo.value = null
      motivoInput.value = ''
    }

    async function confirmMotivoMovimento() {
      const motivo = clean(motivoInput.value)
      if (!motivo) {
        showSnackbar('Informe o motivo antes de confirmar.', 'warning')
        return
      }
      if (!movimentoMotivoAlvo.value) {
        showSnackbar('Nao foi possivel identificar o movimento.', 'warning')
        return
      }

      if (motivoAction.value === 'cancelar')
        await cancelMovimento(movimentoMotivoAlvo.value, motivo)
      else
        await setMovimentoAprovacao(movimentoMotivoAlvo.value, false, motivo)
    }

    async function setMovimentoAprovacao(movimento, aprovado, motivo = null) {
      if (!canApproveActions.value) {
        showSnackbar('Usuario sem permissao para aprovar ou reprovar movimentos.', 'warning')
        return
      }

      if (!isMovimentoPendente(movimento) || (!aprovado && isRetornoTransferencia(movimento))) {
        showSnackbar('Somente movimentos pendentes podem ser alterados; Retorno Transf. permite apenas aprovar.', 'warning')
        return
      }
      if (!aprovado && !clean(motivo)) {
        showSnackbar('Informe o motivo antes de rejeitar o movimento.', 'warning')
        return
      }

      const tenantId = Number(sessionTenantId.value || 0)
      const usuarioId = Number(sessionUserId.value || 0)
      const movimentoId = Number(movimento?.id || 0)

      if (!tenantId || !usuarioId || !movimentoId) {
        showSnackbar('Nao foi possivel identificar os dados para aprovacao do movimento.', 'warning')
        return
      }

      const aprovadoValue = aprovado ? 1 : 0

      loadingAprovacao.value = true
      try {
        const result = await requestApi(
          () => api.put(`/api/MovimentosEstoque/tenant/${tenantId}/usuario/${usuarioId}/id/${movimentoId}/aprovado/${aprovadoValue}`, {
            motivo: aprovado ? null : clean(motivo)
          }),
          {
            errorMessage: 'Nao foi possivel atualizar a aprovacao do movimento.',
            showSuccess: true,
            successMessage: aprovado ? 'Movimento aprovado com sucesso.' : 'Movimento reprovado com sucesso.'
          }
        )

        if (!result.ok) return
        await fetchMovimentos()
        if (!aprovado) closeMotivoDialog()
      } finally {
        loadingAprovacao.value = false
      }
    }

    async function cancelMovimento(movimento, motivo = null) {
      if (!canApproveActions.value) {
        showSnackbar('Usuario sem permissao para cancelar movimentos.', 'warning')
        return
      }

      if (!isMovimentoPendente(movimento) || isRetornoTransferencia(movimento)) {
        showSnackbar('Somente movimentos pendentes podem ser alterados; Retorno Transf. permite apenas aprovar.', 'warning')
        return
      }
      if (!clean(motivo)) {
        showSnackbar('Informe o motivo antes de cancelar o movimento.', 'warning')
        return
      }

      const tenantId = Number(sessionTenantId.value || 0)
      const usuarioId = Number(sessionUserId.value || 0)
      const movimentoId = Number(movimento?.id || 0)

      if (!tenantId || !usuarioId || !movimentoId) {
        showSnackbar('Nao foi possivel identificar os dados para cancelamento do movimento.', 'warning')
        return
      }

      loadingAprovacao.value = true
      try {
        const result = await requestApi(
          () => api.put(`/api/MovimentosEstoque/tenant/${tenantId}/usuario/${usuarioId}/id/${movimentoId}/aprovado/2`, {
            motivo: clean(motivo)
          }),
          {
            errorMessage: 'Nao foi possivel cancelar o movimento.',
            showSuccess: true,
            successMessage: 'Movimento cancelado com sucesso.'
          }
        )

        if (!result.ok) return
        await fetchMovimentos()
        closeMotivoDialog()
      } finally {
        loadingAprovacao.value = false
      }
    }

    onMounted(async () => {
      await fetchFiliais()

      const defaultFilialId = canViewOtherFiliais.value
        ? (toIntId(props.initialContext.filialId) || resolveDefaultFilialId())
        : (loggedUserFilialId.value || resolveDefaultFilialId())

      if (defaultFilialId) {
        filters.value.filialId = defaultFilialId
      }

      await fetchMovimentos()
      if (props.initialContext.criar) await openMovimentoDialog()
      else if (props.initialContext.codigo) {
        const item = movimentos.value.find(x => x.codigo === props.initialContext.codigo)
        if (item) await toggleMovimentoExpanded(item)
      }
    })

    return {
      snackbar,
      canRead,
      canCreateMovimento,
      canViewOtherFiliais,
      canApproveStockMove,
      canApproveActions,
      motivoValido,
      isMotivoDialogOpen,
      motivoAction,
      motivoInput,
      isMovimentoPendente,
      isRetornoTransferencia,
      loadingFiliais,
      loadingMovimentos,
      loadingMovimentoTipos,
      loadingMovimentoInsumos,
      loadingMovimentoFornecedores,
      loadingMovimentoSave,
      loadingAprovacao,
      isMovimentoDialogOpen,
      filters,
      pagination,
      pageSizeOptions,
      paginationSummary,
      movimentoTipoFilterOptions,
      statusFilterOptions,
      sortBy,
      sortDirection,
      sortedMovimentos,
      filialOptions,
      movimentos,
      expandedMovimentoId,
      loadingMovimentoItensId,
      movimentoForm,
      movimentoItens,
      movimentoTipoOptions,
      movimentoInsumoOptions,
      movimentoFornecedorOptions,
      movimentoFilialTransferenciaOptions,
      showFornecedorField,
      isMovimentoTipoSelected,
      selectedMovimentoInsumoQuantidadeLabel,
      quantidadeMin,
      toIntId,
      openMovimentoDialog,
      closeMovimentoDialog,
      onFilterFilialChanged,
      onMovimentoFilialChanged,
      onMovimentoTipoChanged,
      onMovimentoInsumoChanged,
      onValorUnitarioInput,
      addMovimentoItem,
      removeMovimentoItem,
      saveMovimentoDraft,
      fetchMovimentos,
      getMovimentoItens,
      toggleMovimentoExpanded,
      onPageChanged,
      onPageSizeChanged,
      toggleSort,
      getSortIcon,
      setMovimentoAprovacao,
      openMotivoDialog,
      closeMotivoDialog,
      confirmMotivoMovimento,
      cancelMovimento,
      getFilialDescricao,
      getInsumoDescricao,
      getStatusChipLabel,
      getStatusChipColor,
      formatCodigoMovimento,
      getAprovacaoLabel,
      getAprovacaoColor,
      formatDate,
      formatCurrency,
      formatNumber
    }
  }
}
</script>

<style scoped>
.movimentos-estoque-form-wrap {
  width: 100%;
}

.toolbar-row {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.table-title,
.section-title,
.nested-title {
  color: var(--primary);
  font-weight: 700;
}

.section-title {
  margin-bottom: 8px;
}

.nested-cell {
  background: rgba(16, 38, 71, 0.03);
}

.clickable-row {
  cursor: pointer;
}

.clickable-row:hover {
  background: rgba(16, 38, 71, 0.04);
}

.sortable-header {
  cursor: pointer;
  user-select: none;
  white-space: nowrap;
}

.motivo-cell {
  max-width: 280px;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.sort-icon {
  display: inline-block;
  margin-left: 6px;
  color: var(--muted);
  font-size: 12px;
}

.nested-title {
  margin-top: 12px;
  margin-bottom: 8px;
  font-size: 13px;
}

.nested-items-table {
  margin-bottom: 12px;
}

.movement-actions,
.action-buttons {
  display: flex;
  gap: 8px;
  flex-wrap: wrap;
}

.action-buttons-compact {
  align-items: center;
  flex-wrap: nowrap;
  gap: 2px;
}

.action-buttons-compact .v-btn {
  flex-shrink: 0;
}

.stock-quantity-label {
  color: var(--muted);
  font-size: 14px;
}

.table-wrap {
  width: 100%;
  overflow-x: auto;
}

.mobile-item-card {
  border-color: rgba(16, 38, 71, 0.12);
}

.mobile-item-title {
  color: var(--primary);
  font-size: 15px;
}

.mobile-line {
  color: var(--muted);
  margin-bottom: 4px;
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

.empty-cell {
  text-align: center;
  color: var(--muted);
  padding: 12px 8px;
}

.motivo-dialog-card {
  overflow: hidden;
}

.motivo-dialog-header {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 22px 24px;
  color: #fff;
}

.motivo-dialog-header--rejeitar {
  background: linear-gradient(115deg, #8f2525, #c94c4c);
}

.motivo-dialog-header--cancelar {
  background: linear-gradient(115deg, #8a4c08, #d98a2b);
}

.motivo-dialog-icon {
  display: grid;
  width: 46px;
  height: 46px;
  flex: 0 0 46px;
  place-items: center;
  border: 1px solid rgba(255, 255, 255, 0.38);
  border-radius: 14px;
  background: rgba(255, 255, 255, 0.16);
}

.motivo-dialog-heading {
  flex: 1;
  min-width: 0;
}

.motivo-dialog-eyebrow {
  margin-bottom: 3px;
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 0.12em;
  opacity: 0.82;
}

.motivo-dialog-title {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.25;
}

.motivo-dialog-content {
  padding: 22px 24px 18px;
}

.motivo-dialog-description {
  margin: 0;
  color: var(--muted);
  line-height: 1.5;
}

.motivo-movement-summary {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-top: 18px;
  padding: 13px 15px;
  border: 1px solid rgba(16, 38, 71, 0.09);
  border-radius: 12px;
  background: rgba(16, 38, 71, 0.035);
}

.motivo-movement-details {
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}

.motivo-movement-label {
  color: var(--primary);
  font-size: 13px;
  font-weight: 700;
}

.motivo-movement-type {
  overflow: hidden;
  color: var(--muted);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.motivo-textarea :deep(textarea) {
  line-height: 1.55;
}

.motivo-dialog-hint {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 8px;
  color: var(--muted);
  font-size: 12px;
}

.motivo-dialog-actions {
  justify-content: flex-end;
  gap: 8px;
  padding: 14px 24px 18px;
}

.motivo-confirm-button {
  color: #fff !important;
}

.motivo-confirm-button--cancelar {
  background-color: #8a4c08 !important;
}

.motivo-confirm-button--rejeitar {
  background-color: #8f2525 !important;
}

@media (max-width: 600px) {
  .motivo-dialog-header {
    gap: 10px;
    padding: 18px;
  }

  .motivo-dialog-header .v-chip {
    display: none;
  }

  .motivo-dialog-title {
    font-size: 18px;
  }

  .motivo-dialog-content {
    padding: 18px;
  }

  .motivo-dialog-actions {
    flex-wrap: wrap;
    padding: 12px 18px 16px;
  }

  .toolbar-row {
    flex-direction: column;
  }

  .toolbar-row .v-btn,
  .movement-actions .v-btn,
  .action-buttons .v-btn {
    width: 100%;
    min-height: 44px;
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
