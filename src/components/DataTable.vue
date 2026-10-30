<template>
  <v-card>
    <v-card-title>
      <slot name="title">Tabela</slot>
      <v-spacer />
      <slot name="actions" />
    </v-card-title>

    <v-data-table
      density="comfortable"
      :items="items"
      :headers="headers"
      :items-per-page="10"
      class="elevation-1"
      :mobile-breakpoint="600"
      show-select
      aria-label="Tabela de dados"
    >
      <!-- Linha customizada -->
      <template #item="{ item, index }">
        <tr>
          <td v-if="showSelect">
            <v-checkbox
              v-model="selectedMap[index]"
              :aria-label="'Selecionar linha ' + (index+1)"
              hide-details
              density="comfortable"
            />
          </td>
          <td v-for="(col, i) in cols" :key="i">
            <span :aria-label="headers[i]?.text || 'Coluna ' + (i+1)">
              {{ getValue(item, col) }}
            </span>
          </td>
        </tr>
      </template>

      <!-- Mensagem quando não há dados -->
      <template #no-data>
        <v-card-text role="status" aria-live="polite">
          Nenhum registro encontrado.
        </v-card-text>
      </template>
    </v-data-table>

    <v-card-actions>
      <v-spacer />
      <v-btn
        color="primary"
        @click="emitRefresh"
        class="ma-2"
        aria-label="Atualizar tabela"
      >
        Atualizar
      </v-btn>
    </v-card-actions>
  </v-card>
</template>

<script>
export default {
  name: "DataTable",
  props: {
    headers: { type: Array, default: () => [] },
    cols: { type: Array, default: () => [] },
    items: { type: Array, default: () => [] },
    showSelect: { type: Boolean, default: false }
  },
  data() {
    return {
      selectedMap: {}
    };
  },
  methods: {
    getValue(item, col) {
      if (!item || !col) return "";
      return col.split(".").reduce((acc, k) => (acc ? acc[k] : ""), item) ?? "";
    },
    emitRefresh() {
      this.$emit("refresh");
    }
  }
};
</script>

<style scoped>
.v-data-table table td {
  vertical-align: middle;
  min-height: 44px; /* área mínima de toque */
  padding: 8px;
}
.v-checkbox {
  min-width: 44px;
  min-height: 44px;
}
</style>
