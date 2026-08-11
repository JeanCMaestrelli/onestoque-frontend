<template>
  <v-app>
    <v-navigation-drawer
      v-model="drawer"
      :permanent="!isMobile"
      :temporary="isMobile"
      app
      width="260"
    >
      <AppSidebar @navigate="onNavigate" />
    </v-navigation-drawer>

    <v-app-bar app color="primary" dark>
      <v-app-bar-nav-icon @click="toggleDrawer" />
      <v-toolbar-title class="title">OnEstoque</v-toolbar-title>
      <v-spacer />
      <AppTopbar />
    </v-app-bar>

    <v-main>
      <v-container fluid class="pa-4">
        <slot />
      </v-container>
    </v-main>

    <v-footer app padless>
      <v-col class="text-center">© {{ year }} OnEstoque . JCM Soft</v-col>
    </v-footer>
  </v-app>
</template>

<script>
import { ref, computed } from 'vue'
import { useDisplay } from 'vuetify'
import AppSidebar from './AppSidebar.vue'
import AppTopbar from './AppTopbar.vue'

export default {
  components: { AppSidebar, AppTopbar },
  setup() {
    const drawer = ref(false)
    const { mobile } = useDisplay()
    const isMobile = computed(() => mobile.value)
    const year = new Date().getFullYear()

    function toggleDrawer() { drawer.value = !drawer.value }
    function onNavigate() { if (isMobile.value) drawer.value = false }

    return { drawer, isMobile, toggleDrawer, onNavigate, year }
  }
}
</script>

<style scoped>
.title {
  font-weight: 600;
  color: #fff;
}
</style>
