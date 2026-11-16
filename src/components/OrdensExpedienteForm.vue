<template>
  <div>
    <v-alert v-if="!canRead" type="warning" variant="tonal">Seu usuário não possui acesso às ordens de expediente.</v-alert>
    <template v-else>
      <div class="oe-toolbar mb-4"><v-btn color="primary" prepend-icon="mdi-plus" :disabled="busy || !filialId" @click="openCreate">Nova OE</v-btn><v-btn color="primary" variant="tonal" :loading="loading" @click="loadList">Atualizar lista</v-btn></div>
      <v-row><v-col cols="12" md="6"><v-select v-model="filialId" :items="filiais" item-title="nome" item-value="id" label="Filial" density="comfortable" variant="outlined" :disabled="!auth.canViewOtherFiliais || busy" @update:model-value="page = 1; refreshBranch()" /></v-col><v-col cols="12" md="6"><v-select v-model="statusId" :items="statuses" item-title="status" item-value="id" label="Status" clearable density="comfortable" variant="outlined" @update:model-value="page = 1; loadList()" /></v-col></v-row>
      <v-alert v-if="context?.aberta" type="info" variant="tonal" class="mb-4">A OE {{ context.aberta.codigo }} está aberta nesta filial. Conclua o expediente anterior antes de criar outro. <v-btn variant="text" @click="openDetail(context.aberta.id)">Consultar OE {{ context.aberta.codigo }}</v-btn></v-alert>
      <v-card elevation="4"><v-card-title>Ordens de expediente</v-card-title><v-card-text><v-progress-linear v-if="loading" indeterminate color="primary" /><v-table density="comfortable"><thead><tr><th>Código</th><th>Status</th><th>Criada em</th><th>Aprovada em</th><th>Encerrada em</th><th>Ações</th></tr></thead><tbody>
        <tr v-for="o in orders" :key="o.id" class="oe-clickable" @click="openDetail(o.id)"><td>{{ o.codigo }}</td><td><v-chip :color="statusColor(o.statusId)" size="small" variant="tonal">{{ statusLabel(o.statusId) }}</v-chip></td><td>{{ date(o.createdAt) }}</td><td>{{ date(o.aprovadoAt) }}</td><td>{{ date(o.fechadoAt) }}</td><td><div class="action-buttons" @click.stop><v-btn icon="mdi-eye-outline" size="small" variant="text" color="primary" title="Consultar expediente" aria-label="Consultar expediente" @click="openDetail(o.id)" /><v-btn v-if="o.statusId === 1 && (o.createdBy === actorId || auth.canApproveOE)" icon="mdi-pencil" size="small" variant="text" color="primary" title="Editar OE pendente" aria-label="Editar OE pendente" :disabled="busy" @click="editOrder(o.id)" /><v-btn v-if="o.statusId === 1 && auth.canApproveOE" icon="mdi-check" size="small" variant="text" color="success" title="Aprovar OE" aria-label="Aprovar OE" :disabled="busy" @click="prepareAction(o.id, 'aprovar')" /></div></td></tr>
        <tr v-if="!orders.length && !loading"><td colspan="6" class="text-center pa-4">Nenhuma OE encontrada.</td></tr>
      </tbody></v-table><div class="oe-pagination mt-4"><span>{{ total }} ordem(ns)</span><v-pagination v-model="page" :length="pages" :total-visible="5" density="compact" @update:model-value="loadList" /></div></v-card-text></v-card>
    </template>

    <v-dialog v-model="createOpen" max-width="1100" persistent scrollable><v-card class="generic-dialog-card"><GenericModalHeader eyebrow="ORDEM DE EXPEDIENTE" :title="draft.id ? `Editar OE ${draft.codigo}` : 'Nova ordem de expediente'" icon="mdi-clipboard-text-outline" /><v-card-text class="pt-6">
      <p class="mb-4">Selecione os abastecimentos iniciais. Os saldos que permaneceram nas seções serão incluídos automaticamente. O estoque só será movimentado na aprovação.</p>
      <v-select v-model="draft.filialId" :items="filiais" item-title="nome" item-value="id" label="Filial" variant="outlined" :disabled="!!draft.id || !auth.canViewOtherFiliais || locked" @update:model-value="changeDraftBranch" />
      <v-alert v-if="createContext?.aberta && createContext.aberta.id !== draft.id" type="warning" variant="tonal" class="mb-4">Já existe uma OE aberta nesta filial.</v-alert>
      <v-row><v-col cols="12" md="4"><v-select v-model="input.secaoId" :items="createContext?.secoes || []" item-title="descricao" item-value="id" label="Seção" variant="outlined" :disabled="locked" /></v-col><v-col cols="12" md="5"><v-autocomplete v-model="input.insumoId" :items="createContext?.insumos || []" item-title="nome" item-value="id" label="Insumo" variant="outlined" :disabled="locked" /></v-col><v-col cols="12" md="3"><v-text-field :model-value="input.quantidade" @update:model-value="input.quantidade = typing($event)" label="Quantidade solicitada" inputmode="decimal" placeholder="0,00" variant="outlined" :disabled="locked" /></v-col></v-row>
      <p v-if="input.insumoId" class="mb-3">Estoque da filial: <strong>{{ qty(createContext?.insumos.find(x => x.id === input.insumoId)?.quantidade || 0) }}</strong></p>
      <v-btn color="primary" variant="tonal" prepend-icon="mdi-plus" :disabled="locked" @click="addDraftItem">Adicionar abastecimento</v-btn>
      <v-alert v-if="hasUnaddedDraftItem" type="info" variant="tonal" density="compact" class="mt-3">O insumo preenchido ainda não faz parte da ordem. Clique em <strong>Adicionar abastecimento</strong> para incluí-lo na lista antes de salvar.</v-alert>
      <div class="mt-4">
        <v-card v-for="section in draftSections" :key="section.id" variant="outlined" class="oe-section mb-4">
          <v-card-title class="oe-section-head"><span>{{ sectionName(section.id, createContext) }}</span></v-card-title>
          <v-card-text><v-table density="comfortable"><thead><tr><th>Insumo</th><th>Solicitado</th><th>Ações</th></tr></thead><tbody>
            <tr v-for="i in section.itens" :key="`${i.secaoId}-${i.insumoId}`"><td>{{ supplyName(i.insumoId, createContext) }}</td><td>{{ qty(i.quantidade) }}</td><td><v-btn icon="mdi-delete-outline" size="small" variant="text" color="error" :disabled="locked" aria-label="Remover solicitação" @click="removeDraftItem(i)" /></td></tr>
          </tbody></v-table></v-card-text>
        </v-card>
        <p v-if="!draftSections.length" class="text-center pa-4">Sem novos abastecimentos solicitados.</p>
      </div>
      <v-alert v-if="!createContext?.secoes?.length" type="info" variant="tonal" class="mt-3">Cadastre uma seção ativa para esta filial no Cadastro de Seções.</v-alert>
      <h3 class="oe-subtitle mt-5 mb-3">Permanência do expediente anterior</h3>
      <v-card v-for="section in carrySections" :key="section.id" variant="outlined" class="oe-section mb-4">
        <v-card-title class="oe-section-head"><span>{{ section.itens[0].secao }}</span></v-card-title>
        <v-card-text><v-table density="comfortable"><thead><tr><th>Insumo</th><th>Saldo inicial</th></tr></thead><tbody>
          <tr v-for="s in section.itens" :key="`${s.secaoId}-${s.codigo}`"><td>{{ s.insumo }}</td><td>{{ qty(s.quantidade) }} {{ s.unidade }}</td></tr>
        </tbody></v-table></v-card-text>
      </v-card>
      <p v-if="!carrySections.length" class="text-center pa-3">Não há saldo anterior.</p>
      <v-textarea v-model="draft.observacao" label="Observação" variant="outlined" rows="2" maxlength="2000" class="mt-4" :disabled="locked" />
    </v-card-text><v-card-actions class="oe-modal-actions"><v-btn :disabled="locked" @click="createOpen = false">Fechar</v-btn><v-btn class="generic-dialog-primary" :loading="busy" :disabled="locked || !!createContext?.aberta && createContext.aberta.id !== draft.id" @click="saveDraft">Salvar OE pendente</v-btn></v-card-actions></v-card></v-dialog>

    <v-dialog v-model="detailOpen" max-width="1400" :fullscreen="focusedSectionId !== null" persistent scrollable><v-card class="generic-dialog-card"><GenericModalHeader eyebrow="ORDEM DE EXPEDIENTE" :title="focusedSectionId !== null ? `${sectionName(focusedSectionId)} · OE ${order.codigo}` : `OE ${order.codigo || ''}`" icon="mdi-clipboard-text-outline" :badge="statusLabel(order.ordemExpedienteStatusId)" /><v-card-text class="pt-5">
      <div v-if="focusedSectionId === null" class="oe-summary"><span><strong>Filial:</strong> {{ branchName(order.filialId) }}</span><span><strong>Criada por:</strong> {{ person(order.createdBy) }} · {{ date(order.createdAt) }}</span><span v-if="order.aprovadoAt"><strong>Aprovada por:</strong> {{ person(order.aprovadoBy) }} · {{ date(order.aprovadoAt) }}</span><span v-if="order.fechadoAt"><strong>Encerrada por:</strong> {{ person(order.fechadoBy) }} · {{ date(order.fechadoAt) }}</span></div>
      <p v-if="focusedSectionId === null && order.observacao" class="mt-3">{{ order.observacao }}</p>
      <div v-if="focusedSectionId === null" class="oe-toolbar my-4">
        <template v-if="order.ordemExpedienteStatusId === 1"><v-btn v-if="auth.canApproveOE" color="primary" :disabled="locked" @click="startAction('aprovar')">Aprovar e iniciar</v-btn><v-btn v-if="canEditPending" color="primary" variant="tonal" :disabled="locked" @click="openEdit">Editar solicitação</v-btn><v-btn v-if="canEditPending" color="error" variant="text" :disabled="locked" @click="startAction('cancelar')">Cancelar OE</v-btn></template>
        <template v-if="order.ordemExpedienteStatusId === 2"><v-btn color="primary" prepend-icon="mdi-plus" :disabled="locked" @click="startAction('abastecer')">Abastecer seção</v-btn><v-btn v-if="auth.canApproveOE" color="primary" variant="tonal" :disabled="locked || !allChecked" @click="startAction('fechar')">Fechar expediente da filial</v-btn></template>
        <v-btn v-if="order.ordemExpedienteStatusId === 3 && auth.canApproveOE" color="primary" variant="tonal" :disabled="locked" @click="startAction('ajustar')">Ajuste vinculado à OE</v-btn>
        <v-btn variant="text" color="primary" prepend-icon="mdi-refresh" :disabled="locked" @click="reloadDetail">Atualizar consulta</v-btn>
      </div>
      <v-alert v-if="focusedSectionId === null && order.ordemExpedienteStatusId === 2" type="info" variant="tonal" class="mb-4">O disponível é contábil. O consumo será calculado após a conferência física de todas as seções. Devoluções e perdas da conferência só serão efetivadas no fechamento.</v-alert>
      <v-alert v-if="focusedSectionId === null && order.ordemExpedienteStatusId === 3" type="success" variant="tonal" class="mb-4">Expediente fechado. A permanência ficou nas seções para o próximo expediente. Ajustes posteriores preservam este fechamento.</v-alert>
      <div v-if="focusedSectionId !== null" class="oe-toolbar mb-4"><span><strong>Filial:</strong> {{ branchName(order.filialId) }}</span><v-btn color="primary" variant="tonal" prepend-icon="mdi-arrow-collapse" :disabled="locked" @click="focusedSectionId = null">Mostrar todas as seções</v-btn><v-btn color="primary" variant="text" prepend-icon="mdi-refresh" :disabled="locked" @click="reloadDetail">Atualizar seção</v-btn></div>
      <v-tabs v-if="focusedSectionId === null" v-model="detailTab" color="primary"><v-tab value="secoes">Seções e insumos</v-tab><v-tab value="historico">Histórico</v-tab></v-tabs>
      <div v-if="focusedSectionId !== null || detailTab === 'secoes'" class="mt-4">
        <v-card v-for="s in visibleSections" :key="s.secaoId" variant="outlined" class="oe-section mb-4"><v-card-title class="oe-section-head"><span>{{ s.secao }}</span><v-chip size="small" :color="s.conferida ? 'success' : 'info'" variant="tonal">{{ s.conferida ? 'Conferência concluída' : 'Aberta' }}</v-chip><v-btn v-if="focusedSectionId === null" color="primary" variant="tonal" size="small" prepend-icon="mdi-arrow-expand" :disabled="locked" :aria-label="`Exibir somente a seção ${s.secao}`" @click="focusedSectionId = s.secaoId">Exibir somente esta seção</v-btn></v-card-title><v-card-subtitle v-if="s.conferida">Conferida em {{ date(s.conferidaAt) }} · {{ person(s.conferidaBy) }}</v-card-subtitle><v-card-text>
          <div v-if="order.ordemExpedienteStatusId === 2" class="oe-toolbar mb-3"><template v-if="!s.conferida"><v-btn size="small" variant="tonal" color="primary" :disabled="locked" @click="startAction('abastecer', s.secaoId)">Adicionar insumo</v-btn><v-btn size="small" color="primary" variant="tonal" :disabled="locked" @click="startAction('conferir', s.secaoId)">Prestar contas da seção</v-btn></template><v-btn v-else-if="auth.canApproveOE" size="small" color="primary" variant="tonal" :disabled="locked" @click="startAction('reabrir', s.secaoId)">Reabrir conferência</v-btn></div>
          <v-table v-if="focusedSectionId !== null" density="comfortable"><thead><tr><th>Insumo</th><th>Disponível</th><th>Ações</th></tr></thead><tbody>
            <template v-for="row in sectionItems(s.secaoId)" :key="row.item.id">
              <tr>
                <td><div class="oe-item-name"><v-btn :icon="expandedItemIds.includes(row.item.id) ? 'mdi-chevron-up' : 'mdi-chevron-down'" size="small" variant="text" color="primary" :aria-label="`Detalhes de ${row.insumo}`" :aria-expanded="expandedItemIds.includes(row.item.id)" @click="toggleItemDetails(row.item.id)" /><span>{{ row.insumo }}<small>{{ row.unidade }}</small></span></div></td>
                <td><strong>{{ qty(row.disponivel) }}</strong></td>
                <td><template v-if="order.ordemExpedienteStatusId === 2 && !s.conferida"><div class="action-buttons"><v-btn icon="mdi-plus" size="small" variant="text" color="primary" title="Abastecer" aria-label="Abastecer" :disabled="locked" @click="startAction('abastecer', s.secaoId, row.item.insumoId)" /><v-btn icon="mdi-swap-horizontal" size="small" variant="text" color="primary" title="Transferir para outra seção" aria-label="Transferir para outra seção" :disabled="locked || row.disponivel <= 0" @click="startAction('transferir', s.secaoId, row.item.insumoId)" /><v-btn icon="mdi-undo-variant" size="small" variant="text" color="primary" title="Devolver ao estoque" aria-label="Devolver ao estoque" :disabled="locked || row.disponivel <= 0" @click="startAction('devolver', s.secaoId, row.item.insumoId)" /><v-btn icon="mdi-alert-outline" size="small" variant="text" color="error" title="Registrar perda" aria-label="Registrar perda" :disabled="locked || row.disponivel <= 0" @click="startAction('perda', s.secaoId, row.item.insumoId)" /></div></template><span v-else class="text-medium-emphasis">{{ s.conferida ? 'Conferência concluída' : 'Somente consulta' }}</span></td>
              </tr>
              <tr v-if="expandedItemIds.includes(row.item.id)" class="oe-item-details"><td colspan="3"><dl class="oe-item-details-grid">
                <div v-for="field in itemDetails(row, s)" :key="field.label"><dt>{{ field.label }}</dt><dd>{{ field.value }}</dd></div>
              </dl></td></tr>
            </template>
          </tbody></v-table>
          <v-table v-else density="comfortable"><thead><tr><th>Insumo</th><th>Pedido / atendido / falta</th><th>Saldo inicial</th><th>Abastecimentos</th><th>Transferências + / −</th><th>Devoluções já feitas</th><th>Perdas já feitas</th><th>Ajustes</th><th>Disponível</th><template v-if="s.conferida || order.ordemExpedienteStatusId === 3"><th>Devolução final</th><th>Permanência</th><th>Perda final</th><th>Consumo</th></template><th v-if="order.ordemExpedienteStatusId === 2 && !s.conferida">Ações</th></tr></thead><tbody>
            <tr v-for="row in sectionItems(s.secaoId)" :key="row.item.id"><td>{{ row.insumo }}<small>{{ row.unidade }}</small></td><td>{{ qty(row.item.solicitado) }} / {{ qty(row.item.atendido) }} / {{ qty(row.item.falta) }}</td><td>{{ qty(row.item.saldoInicial) }}</td><td>{{ qty(row.item.abastecimentos) }}</td><td>+{{ qty(row.item.transferenciasRecebidas) }} / −{{ qty(row.item.transferenciasEnviadas) }}</td><td>{{ qty(row.item.devolucoes) }}</td><td>{{ qty(row.item.perdas) }}</td><td>{{ qty(row.item.ajustes) }}</td><td><strong>{{ qty(row.disponivel) }}</strong></td><template v-if="s.conferida || order.ordemExpedienteStatusId === 3"><td>{{ qty(row.item.devolucaoFinal) }}</td><td>{{ qty(row.item.permanencia) }}</td><td :title="row.item.motivoPerdaFinal">{{ qty(row.item.perdaFinal) }}</td><td><strong>{{ qty(row.item.consumo ?? estimatedConsumption(row)) }}</strong></td></template><td v-if="order.ordemExpedienteStatusId === 2 && !s.conferida"><div class="action-buttons"><v-btn icon="mdi-plus" size="small" variant="text" color="primary" title="Abastecer" aria-label="Abastecer" :disabled="locked" @click="startAction('abastecer', s.secaoId, row.item.insumoId)" /><v-btn icon="mdi-swap-horizontal" size="small" variant="text" color="primary" title="Transferir para outra seção" aria-label="Transferir para outra seção" :disabled="locked || row.disponivel <= 0" @click="startAction('transferir', s.secaoId, row.item.insumoId)" /><v-btn icon="mdi-undo-variant" size="small" variant="text" color="primary" title="Devolver ao estoque" aria-label="Devolver ao estoque" :disabled="locked || row.disponivel <= 0" @click="startAction('devolver', s.secaoId, row.item.insumoId)" /><v-btn icon="mdi-alert-outline" size="small" variant="text" color="error" title="Registrar perda" aria-label="Registrar perda" :disabled="locked || row.disponivel <= 0" @click="startAction('perda', s.secaoId, row.item.insumoId)" /></div></td></tr>
          </tbody></v-table>
        </v-card-text></v-card>
      </div>
      <div v-else class="mt-4"><v-expansion-panels><v-expansion-panel v-for="e in detail?.historico || []" :key="e.id"><v-expansion-panel-title>{{ eventLabel(e.tipo) }} · {{ date(e.createdAt) }} · {{ e.usuario }}<span v-if="e.movimentoCodigo != null" class="ml-2">· Movimento {{ e.movimentoCodigo }}</span><v-chip v-if="e.estornado" size="x-small" class="ml-2">Estornado</v-chip></v-expansion-panel-title><v-expansion-panel-text><p v-if="e.motivo" class="mb-3"><strong>Motivo:</strong> {{ e.motivo }}</p><p v-if="e.estornoDeId">Estorno vinculado à operação original.</p><div v-for="(op,i) in eventOps(e)" :key="i" class="mb-2">{{ supplyName(op.insumoId) }} · {{ sectionName(op.secaoId) }}<span v-if="op.destinoSecaoId"> → {{ sectionName(op.destinoSecaoId) }}</span> · {{ qty(op.quantidade) }}</div><v-table density="compact"><thead><tr><th>Seção</th><th>Insumo</th><th>Solicitado</th><th>Atendido</th><th>Falta</th><th>Permanência</th><th>Consumo</th></tr></thead><tbody><tr v-for="i in eventSnapshot(e).itens || []" :key="`${i.secaoId}-${i.insumoId}`"><td>{{ sectionName(i.secaoId) }}</td><td>{{ supplyName(i.insumoId) }}</td><td>{{ qty(i.solicitado) }}</td><td>{{ qty(i.atendido) }}</td><td>{{ qty(i.falta) }}</td><td>{{ i.permanencia == null ? '—' : qty(i.permanencia) }}</td><td>{{ i.consumo == null ? '—' : qty(i.consumo) }}</td></tr></tbody></v-table><v-btn v-if="canReverse(e)" color="error" variant="text" class="mt-3" :disabled="locked" @click="startAction('estornar', null, null, e)">Estornar operação</v-btn></v-expansion-panel-text></v-expansion-panel></v-expansion-panels></div>
    </v-card-text><v-card-actions class="oe-modal-actions"><v-btn :disabled="locked" @click="detailOpen = false">Fechar consulta</v-btn></v-card-actions></v-card></v-dialog>

    <v-dialog v-model="actionOpen" :max-width="action === 'aprovar' || action === 'conferir' || action === 'fechar' ? 1150 : 650" persistent scrollable><v-card class="generic-dialog-card"><GenericModalHeader eyebrow="ORDEM DE EXPEDIENTE" :title="actionTitle" icon="mdi-clipboard-check-outline" /><v-card-text class="pt-5">
      <v-alert v-if="retry" type="warning" variant="tonal" class="mb-4">A resposta não foi confirmada. Reenvie a mesma operação para consultar ou concluir o registro sem duplicar a movimentação.<v-btn variant="text" :loading="busy" @click="retryMutation">Tentar novamente</v-btn></v-alert>
      <template v-if="action === 'aprovar'">
        <p class="mb-4">Confira o estoque atual e distribua o disponível entre as seções. Quantidades não atendidas ficam registradas como falta de estoque. É permitido iniciar com todos os itens zerados.</p>
        <p class="mb-3">Linhas azuis: estoque suficiente para atender. Linhas amarelas: a soma a atender entre as seções supera o estoque.</p>
        <v-card v-for="section in approvalSections" :key="section.id" variant="outlined" class="oe-section mb-4">
          <v-card-title class="oe-section-head"><span>{{ sectionName(section.id) }}</span></v-card-title>
          <v-card-text>
        <v-table density="comfortable"><thead><tr><th>Insumo</th><th>Estoque da filial</th><th>Solicitado</th><th>Atender</th><th>Falta</th></tr></thead><tbody>
          <tr v-for="i in section.itens" :key="`${i.secaoId}-${i.insumoId}`" :class="approvalStock(i.insumoId).allocated > approvalStock(i.insumoId).available ? 'oe-approval-warning' : 'oe-approval-info'">
            <td>{{ supplyName(i.insumoId) }}</td>
            <td><v-icon :icon="approvalStock(i.insumoId).allocated > approvalStock(i.insumoId).available ? 'mdi-alert-circle-outline' : 'mdi-information-outline'" :color="approvalStock(i.insumoId).allocated > approvalStock(i.insumoId).available ? 'warning' : 'info'" size="small" class="mr-1" :title="`Total a atender entre as seções: ${qty(approvalStock(i.insumoId).allocated)}. ${approvalStock(i.insumoId).allocated > approvalStock(i.insumoId).available ? 'Estoque insuficiente.' : 'Estoque suficiente.'}`" />{{ qty(approvalStock(i.insumoId).available) }}</td>
            <td>{{ qty(i.solicitado) }}</td><td><v-text-field :model-value="i.quantidade" @update:model-value="i.quantidade = typing($event)" variant="outlined" density="compact" hide-details inputmode="decimal" :disabled="locked || i.solicitado === 0" aria-label="Quantidade atendida" class="oe-quantity" /></td><td>{{ qty(i.solicitado - number(i.quantidade)) }}</td>
          </tr>
        </tbody></v-table>
          </v-card-text>
        </v-card>
      </template>
      <template v-else-if="action === 'conferir'"><v-alert type="info" variant="tonal" class="mb-4">Informe apenas devoluções e perdas adicionais. As já registradas foram descontadas do disponível. Preencha todos os campos, inclusive zero. Ao concluir, a seção será bloqueada até eventual reabertura por aprovador.</v-alert><v-table density="comfortable"><thead><tr><th>Insumo</th><th>Disponível</th><th>Devolução adicional</th><th>Permanece na seção</th><th>Perda adicional</th><th>Consumo calculado</th><th>Motivo da perda</th></tr></thead><tbody><tr v-for="i in actionForm.conferencia" :key="i.itemId"><td>{{ i.nome }}<small>{{ i.unidade }}</small></td><td>{{ qty(i.disponivel) }}</td><td><v-text-field :model-value="i.devolucao" @update:model-value="i.devolucao = typing($event)" aria-label="Devolução adicional" inputmode="decimal" density="compact" variant="outlined" hide-details :disabled="locked" class="oe-quantity" /></td><td><v-text-field :model-value="i.permanencia" @update:model-value="i.permanencia = typing($event)" aria-label="Permanência" inputmode="decimal" density="compact" variant="outlined" hide-details :disabled="locked" class="oe-quantity" /></td><td><v-text-field :model-value="i.perda" @update:model-value="i.perda = typing($event)" aria-label="Perda adicional" inputmode="decimal" density="compact" variant="outlined" hide-details :disabled="locked" class="oe-quantity" /></td><td>{{ qty(i.disponivel - number(i.devolucao) - number(i.permanencia) - number(i.perda)) }}</td><td><v-text-field v-model="i.motivo" label="Motivo" variant="outlined" density="compact" hide-details maxlength="1000" :disabled="locked || number(i.perda) === 0" class="oe-reason" /></td></tr></tbody></v-table></template>
      <template v-else-if="action === 'fechar'"><v-alert type="warning" variant="tonal" class="mb-4">O expediente da filial inteira será encerrado. Devoluções e perdas finais serão efetivadas e o consumo ficará registrado. Esta OE não poderá ser reaberta.</v-alert><v-table density="comfortable"><thead><tr><th>Seção</th><th>Insumo</th><th>Devolução final</th><th>Permanência</th><th>Perda final</th><th>Consumo</th></tr></thead><tbody><tr v-for="i in detail.itens" :key="i.item.id"><td>{{ i.secao }}</td><td>{{ i.insumo }}</td><td>{{ qty(i.item.devolucaoFinal) }}</td><td>{{ qty(i.item.permanencia) }}</td><td>{{ qty(i.item.perdaFinal) }}</td><td><strong>{{ qty(estimatedConsumption(i)) }}</strong></td></tr></tbody></v-table></template>
      <template v-else-if="['cancelar', 'reabrir', 'estornar'].includes(action)"><p class="mb-4">{{ action === 'cancelar' ? 'A OE pendente será cancelada sem movimentar o estoque.' : action === 'reabrir' ? 'A seção voltará a receber operações e precisará prestar contas novamente. Os valores finais ainda não efetivados serão limpos.' : 'A operação original será preservada e um estorno será registrado. A OE e as seções envolvidas precisam estar abertas e ter saldo suficiente.' }}</p></template>
      <template v-else>
        <v-alert v-if="action === 'ajustar'" type="info" variant="tonal" class="mb-4">O ajuste altera o saldo atual e fica vinculado a esta OE. O fechamento original permanece inalterado. Se houver outra OE em andamento, o ajuste da seção também será registrado nela.</v-alert>
        <v-select v-if="action === 'ajustar'" v-model="actionForm.local" :items="[{title:'Saldo da seção',value:'Secao'}, {title:'Estoque da filial',value:'Estoque'}]" label="Local do ajuste" variant="outlined" :disabled="locked" @update:model-value="actionForm.insumoId = null" />
        <v-select v-if="actionForm.local !== 'Estoque'" v-model="actionForm.secaoId" :items="operationSections" item-title="descricao" item-value="id" label="Seção de origem" variant="outlined" :disabled="locked" @update:model-value="actionForm.insumoId = null" />
        <v-autocomplete v-model="actionForm.insumoId" :items="operationSupplies" item-title="nome" item-value="id" label="Insumo" variant="outlined" :disabled="locked" />
        <v-select v-if="action === 'transferir'" v-model="actionForm.destinoSecaoId" :items="openSections.filter(x => x.id !== actionForm.secaoId)" item-title="descricao" item-value="id" label="Seção de destino" variant="outlined" :disabled="locked" />
        <v-select v-if="action === 'ajustar'" v-model="actionForm.direcao" :items="[{title:'Aumentar saldo',value:1}, {title:'Reduzir saldo',value:-1}]" label="Tipo de ajuste" variant="outlined" :disabled="locked" />
        <p class="mb-3">{{ action === 'abastecer' || actionForm.local === 'Estoque' ? 'Saldo no estoque' : 'Disponível na seção' }}: <strong>{{ qty(operationAvailable) }}</strong></p>
        <v-text-field :model-value="actionForm.quantidade" @update:model-value="actionForm.quantidade = typing($event)" label="Quantidade" placeholder="0,00" inputmode="decimal" variant="outlined" :disabled="locked" />
      </template>
      <v-textarea v-if="['perda','cancelar','reabrir','estornar','ajustar'].includes(action)" v-model="actionForm.motivo" label="Motivo obrigatório" maxlength="1000" counter rows="2" variant="outlined" class="mt-4" :disabled="locked" />
    </v-card-text><v-card-actions class="oe-modal-actions"><v-btn :disabled="locked" @click="actionOpen = false">Voltar</v-btn><v-btn class="generic-dialog-primary" :loading="busy" :disabled="locked" @click="submitAction">{{ action === 'conferir' ? 'Concluir conferência' : 'Confirmar' }}</v-btn></v-card-actions></v-card></v-dialog>
    <v-alert v-if="retry && !actionOpen" type="warning" variant="tonal" class="mt-3">Há uma operação aguardando confirmação. <v-btn :loading="busy" @click="retryMutation">Tentar novamente</v-btn></v-alert>
    <v-snackbar v-model="snackbar.show" :color="snackbar.color" :timeout="6500">{{ snackbar.text }}</v-snackbar>
  </div>
</template>

<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuthStore } from '@/stores/auth'
import { useApiRequest } from '@/composables/useApiRequest'
import { SCREEN_KEYS, formatDecimalToPtBr as qty, formatDecimalTyping as typing, toDecimal as number } from '@/helpers'
import api from '@/stores/axios'
const props = defineProps({ initialContext: { type: Object, default: () => ({}) } })
const auth = useAuthStore()
const canRead = computed(() => auth.hasScreenAccess(SCREEN_KEYS.CAD_OE) || auth.canApproveOE)
const actorId = computed(() => Number(auth.permissionClaims?.UserId ?? auth.user?.id ?? auth.user?.Id))
const base = computed(() => `/api/OrdensExpediente/tenant/${Number(auth.tenantId)}`)
const filiais = ref([]), statuses = ref([]), filialId = ref(null), statusId = ref(null), page = ref(1), pages = ref(1), total = ref(0), orders = ref([])
const context = ref(null), createContext = ref(null), detail = ref(null), detailContext = ref(null)
const loading = ref(false), busy = ref(false), retry = ref(null), createOpen = ref(false), detailOpen = ref(false), actionOpen = ref(false), detailTab = ref('secoes')
const draft = ref({ itens: [] }), input = ref({}), action = ref(''), actionForm = ref({}), snackbar = ref({ show:false })
const hasUnaddedDraftItem = computed(() => !!input.value.insumoId || String(input.value.quantidade ?? '').trim() !== '')
const locked = computed(() => busy.value || !!retry.value)
const order = computed(() => detail.value?.ordem || {})
const focusedSectionId = ref(null)
const expandedItemIds = ref([])
function toggleItemDetails(id) {
  expandedItemIds.value = expandedItemIds.value.includes(id) ? expandedItemIds.value.filter(x => x !== id) : [...expandedItemIds.value, id]
}
function itemDetails(row, section) {
  const i = row.item
  const fields = [
    { label: 'Pedido / atendido / falta', value: `${qty(i.solicitado)} / ${qty(i.atendido)} / ${qty(i.falta)}` },
    { label: 'Saldo inicial', value: qty(i.saldoInicial) },
    { label: 'Abastecimentos', value: qty(i.abastecimentos) },
    { label: 'Transferências recebidas / enviadas', value: `${qty(i.transferenciasRecebidas)} / ${qty(i.transferenciasEnviadas)}` },
    { label: 'Devoluções já feitas', value: qty(i.devolucoes) },
    { label: 'Perdas já feitas', value: qty(i.perdas) },
    { label: 'Ajustes', value: qty(i.ajustes) }
  ]
  if(section.conferida || order.value.ordemExpedienteStatusId === 3) fields.push(
    { label: 'Devolução final', value: qty(i.devolucaoFinal) },
    { label: 'Permanência', value: qty(i.permanencia) },
    { label: 'Perda final', value: qty(i.perdaFinal) },
    { label: 'Consumo', value: qty(i.consumo ?? estimatedConsumption(row)) },
    ...(i.motivoPerdaFinal ? [{ label: 'Motivo da perda final', value: i.motivoPerdaFinal }] : [])
  )
  return fields
}
const visibleSections = computed(() => (detail.value?.conferencias || []).filter(s => focusedSectionId.value === null || s.secaoId === focusedSectionId.value))
function updateDetail(data) {
  if(detail.value?.ordem.id !== data.ordem.id) expandedItemIds.value = []
  if(detail.value?.ordem.id !== data.ordem.id || !data.conferencias.some(s => s.secaoId === focusedSectionId.value)) focusedSectionId.value = null
  detail.value = data
}
const canEditPending = computed(() => order.value.ordemExpedienteStatusId === 1 && (order.value.createdBy === actorId.value || auth.canApproveOE))
const allChecked = computed(() => !!detail.value?.conferencias?.length && detail.value.conferencias.every(x => x.conferida))
const openSections = computed(() => (detailContext.value?.secoes || []).filter(s => !detail.value?.conferencias.find(c => c.secaoId === s.id)?.conferida))
const operationSections = computed(() => action.value === 'ajustar' ? (detailContext.value?.secoes || []).filter(x => detail.value?.itens.some(i => i.item.secaoId === x.id)) : openSections.value)
const operationSupplies = computed(() => {
  if(action.value === 'abastecer') return detailContext.value?.insumos || []
  const rows = (detail.value?.itens || []).filter(x => (actionForm.value.local === 'Estoque' || x.item.secaoId === actionForm.value.secaoId) && (action.value === 'ajustar' || x.disponivel > 0))
  return [...new Map(rows.map(x => [x.item.insumoId, {id:x.item.insumoId, nome:x.insumo}])).values()]
})
const operationAvailable = computed(() => {
  if(action.value === 'abastecer' || actionForm.value.local === 'Estoque') return detailContext.value?.insumos.find(x => x.id === actionForm.value.insumoId)?.quantidade || 0
  if(action.value === 'ajustar') return detailContext.value?.saldos.find(x => x.secaoId === actionForm.value.secaoId && x.codigo === detail.value?.itens.find(i => i.item.insumoId === actionForm.value.insumoId)?.codigo)?.quantidade || 0
  return detail.value?.itens.find(x => x.item.secaoId === actionForm.value.secaoId && x.item.insumoId === actionForm.value.insumoId)?.disponivel || 0
})
const actionTitle = computed(() => ({aprovar:'Aprovar e iniciar expediente', abastecer:'Abastecer seção', transferir:'Transferir entre seções', devolver:'Devolver ao estoque', perda:'Registrar perda', conferir:'Conferência da seção', reabrir:'Reabrir conferência', fechar:'Fechar expediente da filial', cancelar:'Cancelar OE pendente', estornar:'Estornar operação', ajustar:'Ajuste vinculado à OE fechada'}[action.value] || 'Ordem de expediente'))
const approvalStocks = computed(() => [...new Set(actionForm.value.itens?.filter(x => x.solicitado > 0).map(x => x.insumoId) || [])].map(id => ({ id, name: supplyName(id), available: detailContext.value?.insumos.find(x => x.id === id)?.quantidade || 0, allocated: actionForm.value.itens.filter(x => x.insumoId === id).reduce((t,x) => t + number(x.quantidade),0) })))
function groupSectionItems(items) {
  const sections = new Map()
  for (const item of items || []) {
    if (!sections.has(item.secaoId)) sections.set(item.secaoId, { id: item.secaoId, itens: [] })
    sections.get(item.secaoId).itens.push(item)
  }
  return [...sections.values()]
}
const draftSections = computed(() => groupSectionItems(draft.value.itens))
const carrySections = computed(() => groupSectionItems(createContext.value?.saldos))
const approvalSections = computed(() => groupSectionItems(actionForm.value.itens))
const approvalStock = id => approvalStocks.value.find(s => s.id === id) || { available: 0, allocated: 0 }
function notify(text, color='error') { snackbar.value = { show:true, text, color } }
const {requestApi} = useApiRequest(notify)
const date = value => value ? new Date(value).toLocaleString('pt-BR') : '—'
const statusLabel = id => statuses.value.find(x => x.id === id)?.status || ({1:'Pendente',2:'Aberto',3:'Fechado',4:'Cancelado'}[id] ?? '—')
const statusColor = id => ({1:'warning',2:'info',3:'success',4:'error'}[id] || 'default')
const branchName = id => filiais.value.find(x => x.id === id)?.nome || '—'
const person = id => detail.value?.pessoas.find(x => x.id === id)?.nome || (id === actorId.value ? auth.user?.nome || auth.user?.login : 'Usuário registrado no histórico')
const sectionItems = id => (detail.value?.itens || []).filter(x => x.item.secaoId === id)
const sectionName = (id,ctx=detailContext.value) => id === 0 ? 'Estoque da filial' : ctx?.secoes?.find(x => x.id === id)?.descricao || detail.value?.conferencias.find(x => x.secaoId === id)?.secao || 'Seção registrada'
const supplyName = (id,ctx=detailContext.value) => ctx?.insumos?.find(x => x.id === id)?.nome || detail.value?.itens.find(x => x.item.insumoId === id)?.insumo || 'Insumo registrado'
const estimatedConsumption = row => row.disponivel - (row.item.devolucaoFinal || 0) - (row.item.permanencia || 0) - (row.item.perdaFinal || 0)
const eventLabel = type => ({Criacao:'Criação', Edicao:'Edição', Aprovacao:'Aprovação', Abastecimento:'Abastecimento adicional', Transferencia:'Transferência entre seções', Devolucao:'Devolução ao estoque', Perda:'Perda', Conferencia:'Conferência concluída', Reabertura:'Reabertura de conferência', Cancelamento:'Cancelamento', Fechamento:'Fechamento', Estorno:'Estorno', Ajuste:'Ajuste vinculado', AjusteSaldoAnterior:'Correção vinculada a expediente anterior'}[type] || type)
function parse(value) { try{return JSON.parse(value)}catch{return {}} }
const eventSnapshot = e => parse(e.snapshot)
const eventOps = e => parse(e.dados).operacoes || []
function canReverse(e) { return auth.canApproveOE && order.value.ordemExpedienteStatusId === 2 && !e.estornado && ['Abastecimento','Transferencia','Devolucao','Perda'].includes(e.tipo) && eventOps(e).every(op => !detail.value?.conferencias.find(c => c.secaoId === op.secaoId)?.conferida && (!op.destinoSecaoId || !detail.value?.conferencias.find(c => c.secaoId === op.destinoSecaoId)?.conferida)) }
let listSequence = 0
async function loadList() {
  if(!filialId.value || !canRead.value) return
  const seq = ++listSequence; loading.value = true
  const r = await requestApi(() => api.get(`${base.value}/filial/${filialId.value}`, {params:{page:page.value,pageSize:20,statusId:statusId.value}}))
  if(seq !== listSequence) return
  loading.value = false
  orders.value = r.ok ? r.data.items : []; total.value = r.ok ? r.data.totalItems : 0; pages.value = r.ok ? r.data.totalPages : 1
}
async function getContext(filial) { const r = await requestApi(() => api.get(`${base.value}/filial/${filial}/contexto`)); return r.ok ? r.data : null }
async function refreshBranch() { context.value = null; await loadList(); context.value = await getContext(filialId.value) }
async function openDetail(id) {
  if(locked.value) return false
  const r = await requestApi(() => api.get(`${base.value}/${id}`)); if(!r.ok) return false
  updateDetail(r.data); detailContext.value = await getContext(r.data.ordem.filialId); detailTab.value = 'secoes'; detailOpen.value = true; return true
}
async function reloadDetail() { if(order.value.id) await openDetail(order.value.id) }
async function openCreate() {
  if(locked.value) return
  const ctx = await getContext(filialId.value); if(!ctx) return; context.value = ctx
  if(ctx.aberta) { notify(`A OE ${ctx.aberta.codigo} ainda está aberta. Consulte e encerre o expediente anterior.`, 'warning'); return }
  createContext.value = ctx; draft.value = { filialId:filialId.value, itens:[], observacao:'' }; input.value = {}; createOpen.value = true
}
async function changeDraftBranch() { if(locked.value) return; draft.value.itens = []; input.value = {}; createContext.value = null; createContext.value = await getContext(draft.value.filialId) }
function addDraftItem() {
  if(locked.value) return
  const i = input.value, quantidade = number(i.quantidade)
  if(!i.secaoId || !i.insumoId || quantidade <= 0) { notify('Selecione a seção, o insumo e uma quantidade positiva.'); return }
  if(draft.value.itens.some(x => x.secaoId === i.secaoId && x.insumoId === i.insumoId)) { notify('O insumo já foi solicitado para esta seção. Remova a linha para corrigir a quantidade.'); return }
  draft.value.itens.push({secaoId:i.secaoId, insumoId:i.insumoId, quantidade}); input.value = {secaoId:i.secaoId}
}
function removeDraftItem(item) {
  if(locked.value) return
  const index = draft.value.itens.indexOf(item)
  if(index >= 0) draft.value.itens.splice(index, 1)
}
async function editOrder(id) { if(await openDetail(id)) openEdit() }
function openEdit() {
  if(locked.value || !canEditPending.value) return
  createContext.value = detailContext.value; draft.value = {id:order.value.id,codigo:order.value.codigo,versao:order.value.versao,filialId:order.value.filialId,observacao:order.value.observacao || '',itens:detail.value.itens.filter(x => x.item.solicitado > 0).map(x => ({secaoId:x.item.secaoId,insumoId:x.item.insumoId,quantidade:x.item.solicitado}))}; input.value = {}; createOpen.value = true
}
async function saveDraft() {
  if(locked.value) return
  if(hasUnaddedDraftItem.value) { notify('Há um insumo preenchido que ainda não foi adicionado à ordem. Clique em Adicionar abastecimento ou limpe os campos antes de salvar.', 'warning'); return }
  if(!draft.value.itens.length && !createContext.value?.saldos.length) { notify('Inclua um insumo ou utilize uma seção com saldo anterior.'); return }
  const payload = {operacaoId:crypto.randomUUID(),versao:draft.value.versao || 0,filialId:draft.value.filialId,observacao:draft.value.observacao,itens:draft.value.itens}
  await mutate({url:draft.value.id ? `${base.value}/${draft.value.id}/editar` : base.value,payload})
}
async function prepareAction(id,kind) { if(await openDetail(id)) await startAction(kind) }
async function startAction(kind, secaoId=null, insumoId=null, event=null) {
  if(locked.value) return
  detailContext.value = await getContext(order.value.filialId); if(!detailContext.value) return
  action.value = kind
  actionForm.value = {secaoId,insumoId,quantidade:'',motivo:'',local:'Secao',direcao:1,eventoId:event?.id}
  if(kind === 'aprovar') actionForm.value.itens = detail.value.itens.map(x => ({secaoId:x.item.secaoId,insumoId:x.item.insumoId,solicitado:x.item.solicitado,quantidade:qty(x.item.solicitado)}))
  if(kind === 'conferir') actionForm.value.conferencia = sectionItems(secaoId).map(x => ({itemId:x.item.id,nome:x.insumo,unidade:x.unidade,disponivel:x.disponivel,devolucao:'',permanencia:'',perda:'',motivo:''}))
  if(!secaoId && ['abastecer','transferir','devolver','perda'].includes(kind)) actionForm.value.secaoId = openSections.value[0]?.id || null
  if(kind === 'ajustar') actionForm.value.secaoId = operationSections.value[0]?.id || null
  actionOpen.value = true
}
async function submitAction() {
  if(locked.value) return
  const f = actionForm.value, kind = action.value
  if(['cancelar','reabrir','estornar','perda','ajustar'].includes(kind) && !f.motivo?.trim()) { notify('Informe o motivo obrigatório.'); return }
  const payload = {operacaoId:crypto.randomUUID(),versao:order.value.versao,filialId:order.value.filialId,motivo:f.motivo,secaoId:f.secaoId || 0,insumoId:f.insumoId || 0,destinoSecaoId:f.destinoSecaoId || null,eventoId:f.eventoId || null}
  if(kind === 'aprovar') {
    if(f.itens.some(x => x.quantidade === '' || number(x.quantidade) > x.solicitado) || approvalStocks.value.some(x => x.allocated > x.available)) { notify('Distribua entre as seções até o saldo disponível, sem superar o solicitado.'); return }
    payload.itens = f.itens.map(x => ({secaoId:x.secaoId,insumoId:x.insumoId,quantidade:number(x.quantidade)}))
  }
  if(kind === 'conferir') {
    if(f.conferencia.some(x => x.devolucao === '' || x.permanencia === '' || x.perda === '' || number(x.devolucao)+number(x.permanencia)+number(x.perda)>x.disponivel || number(x.perda)>0 && !x.motivo?.trim())) { notify('Confira todos os campos, inclusive zero. Respeite o disponível e informe o motivo de cada perda.'); return }
    payload.conferencia = f.conferencia.map(x => ({itemId:x.itemId,devolucao:number(x.devolucao),permanencia:number(x.permanencia),perda:number(x.perda),motivo:x.motivo}))
  }
  if(['abastecer','transferir','devolver','perda','ajustar'].includes(kind)) {
    if(!f.insumoId || (f.local !== 'Estoque' && !f.secaoId) || number(f.quantidade)<=0 || kind === 'transferir' && !f.destinoSecaoId) { notify('Selecione o insumo, as seções e uma quantidade positiva.'); return }
    payload.quantidade = number(f.quantidade) * (kind === 'ajustar' ? f.direcao : 1); payload.local = f.local
  }
  await mutate({url:`${base.value}/${order.value.id}/${kind}`,payload})
}
async function mutate(operation) {
  if(busy.value) return
  busy.value = true; retry.value = operation
  const r = await requestApi(() => api.post(operation.url,operation.payload), {showSuccess:true})
  busy.value = false
  if(!r.ok) {
    const status = r.error?.response?.status
    if(status && status < 500) { retry.value = null; if(status === 409) { actionOpen.value = false; createOpen.value = false; if(order.value.id) await reloadDetail(); await refreshBranch() } }
    return
  }
  retry.value = null; actionOpen.value = false; createOpen.value = false; updateDetail(r.data); detailOpen.value = true
  detailContext.value = await getContext(r.data.ordem.filialId)
  await refreshBranch()
}
async function retryMutation() { if(retry.value && !busy.value) await mutate(retry.value) }
onMounted(async () => {
  if(!canRead.value) return
  const r = await requestApi(() => api.get(`${base.value}/opcoes`)); if(!r.ok) return
  filiais.value = r.data.filiais; statuses.value = r.data.status
  const own = Number(auth.user?.filialId ?? auth.user?.FilialId ?? auth.permissionClaims?.FilialId)
  const initialBranch = Number(props.initialContext.filialId)
  filialId.value = filiais.value.find(x => x.id === initialBranch)?.id ?? filiais.value.find(x => x.id === own)?.id ?? filiais.value[0]?.id ?? null
  const initialStatus = Number(props.initialContext.statusId)
  if(statuses.value.some(x => x.id === initialStatus)) statusId.value = initialStatus
  await refreshBranch()
  if(props.initialContext.id) await openDetail(props.initialContext.id)
  else if(props.initialContext.criar && filialId.value) await openCreate()
})
</script>
<style scoped>
.oe-toolbar, .oe-summary { display:flex; align-items:center; flex-wrap:wrap; gap:12px; }
.oe-summary { gap:8px 20px; color:var(--muted); }
.oe-clickable { cursor:pointer; }
.oe-clickable:hover { background:#10264706; }
.oe-pagination, .oe-section-head { display:flex; justify-content:space-between; align-items:center; flex-wrap:wrap; gap:10px; }
.oe-section { border-color:#10264724; border-radius:12px; }
.oe-subtitle { font-size:var(--content-font-size); }
.oe-modal-actions { justify-content:flex-end; gap:8px; padding:16px 24px; }
.oe-approval-info > td { background-color:rgba(var(--v-theme-info), .12); }
.oe-approval-warning > td { background-color:rgba(var(--v-theme-warning), .12); }
.oe-item-name { display:flex; align-items:center; gap:8px; }
.oe-item-details > td { background:rgba(var(--v-theme-primary), .04); }
.oe-item-details-grid { display:grid; grid-template-columns:repeat(auto-fit, minmax(180px, 1fr)); gap:16px; padding:16px 8px; }
.oe-item-details-grid dt { color:var(--muted); margin-bottom:4px; }
.oe-item-details-grid dd { margin:0; font-weight:600; overflow-wrap:anywhere; }
.oe-quantity { min-width:120px; }
.oe-reason { min-width:180px; }
.action-buttons { display:flex; flex-wrap:nowrap; gap:2px; }
.v-card-title { font-weight:700; }
small { display:block; color:var(--muted); }
@media (max-width:600px) { .oe-modal-actions { padding:12px; flex-wrap:wrap; } }
</style>
