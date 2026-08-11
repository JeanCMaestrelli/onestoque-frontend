<template>
  <div style="display:flex; align-items:center; gap:8px;">
    <v-btn
      icon
      @click="toggleTheme"
      aria-label="Alternar tema claro/escuro"
    >
      <v-icon aria-hidden="true">mdi-theme-light-dark</v-icon>
    </v-btn>

    <v-menu offset-y>
      <template #activator="{ props }">
        <v-btn
          v-bind="props"
          icon
          aria-label="Abrir menu de usuário"
        >
          <v-icon aria-hidden="true">mdi-account-circle</v-icon>
        </v-btn>
      </template>

      <v-list aria-label="Menu de usuário">
        <v-list-item @click="profile" role="link" tabindex="0">
          <v-list-item-title>Perfil</v-list-item-title>
        </v-list-item>
        <v-list-item @click="logout" role="button" tabindex="0" aria-label="Sair da aplicação">
          <v-list-item-title>Sair</v-list-item-title>
        </v-list-item>
      </v-list>
    </v-menu>
  </div>
</template>

<script>
import { useAuthStore } from '@/stores/auth'
import { useVuetify } from 'vuetify'
import { useRouter } from 'vue-router'

export default {
  setup() {
    const auth = useAuthStore()
    const vuetify = useVuetify()
    const router = useRouter()

    function logout() {
      auth.logout()
    }

    function profile() {
      router.push('/perfil').catch(() => {})
    }

    function toggleTheme() {
      const current = vuetify.theme.global.name.value
      vuetify.theme.global.name.value =
        current === 'lightTheme' ? 'darkTheme' : 'lightTheme'
    }

    return { logout, profile, toggleTheme }
  }
}
</script>

<style scoped>
.v-btn {
  min-width: 44px;
  min-height: 44px;
  color: #fff;
}
</style>
