<template>
  <v-list nav dense aria-label="Menu lateral">
    <v-list-item @click="go('/')" role="link" tabindex="0">
      <v-list-item-icon>
        <v-icon aria-hidden="true">mdi-home</v-icon>
      </v-list-item-icon>
      <v-list-item-title>Home</v-list-item-title>
    </v-list-item>

    <v-list-item @click="go('/usuarios')" role="link" tabindex="0">
      <v-list-item-icon>
        <v-icon aria-hidden="true">mdi-account-multiple</v-icon>
      </v-list-item-icon>
      <v-list-item-title>Usuários</v-list-item-title>
    </v-list-item>

    <v-list-item @click="go('/telas')" role="link" tabindex="0">
      <v-list-item-icon>
        <v-icon aria-hidden="true">mdi-view-grid</v-icon>
      </v-list-item-icon>
      <v-list-item-title>Telas</v-list-item-title>
    </v-list-item>

    <v-divider class="my-2" />

    <v-list-item @click="logout" role="button" tabindex="0" aria-label="Sair da aplicação">
      <v-list-item-icon>
        <v-icon aria-hidden="true">mdi-logout</v-icon>
      </v-list-item-icon>
      <v-list-item-title>Sair</v-list-item-title>
    </v-list-item>
  </v-list>
</template>

<script>
import { useRouter } from 'vue-router'
import { useAuthStore } from '@/stores/auth'

export default {
  emits: ['navigate'],
  setup(_, { emit }) {
    const router = useRouter()
    const auth = useAuthStore()

    function go(path) {
      router.push(path)
      emit('navigate')
    }

    function logout() {
      auth.logout()
    }

    return { go, logout }
  }
}
</script>

<style scoped>
.v-list-item {
  cursor: pointer;
  min-height: 44px; /* área de toque mínima */
}
</style>
