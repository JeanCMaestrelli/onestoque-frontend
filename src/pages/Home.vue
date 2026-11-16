<template>
  <v-container fluid class="fill-height pa-0 home-page" role="main">
    <v-app class="home-app">
      <v-navigation-drawer
        v-model="drawer"
        :permanent="!isMobile"
        :temporary="isMobile"
        width="300"
        class="home-drawer"
      >
        <div class="drawer-head">
          <v-icon size="44" class="brand-icon" aria-hidden="true">mdi-warehouse</v-icon>
          <div>
            <h2 class="brand-title">OnEstoque</h2>
            <p class="brand-sub">Controle simples de estoque e operacoes</p>
          </div>
        </div>

        <v-divider class="my-2" />

        <v-list nav density="comfortable" aria-label="Menu principal">
          <v-list-item
            v-for="item in menuItems"
            :key="item.screenKey"
            :active="selectedMenu === item.label"
            @click="selectMenu(item.label)"
            class="menu-item"
          >
            <v-list-item-title>{{ item.label }}</v-list-item-title>
          </v-list-item>

          <v-divider class="my-2" />

          <v-list-item @click="logout" class="menu-item" aria-label="Deslogar do sistema">
            <v-list-item-title>Deslogar</v-list-item-title>
          </v-list-item>
        </v-list>
      </v-navigation-drawer>

      <v-app-bar color="primary" flat>
        <v-app-bar-nav-icon
          v-if="isMobile"
          @click="drawer = !drawer"
          aria-label="Abrir menu lateral"
        />
        <v-toolbar-title class="topbar-title">OnEstoque</v-toolbar-title>
      </v-app-bar>

      <v-main class="main-content">
        <v-container fluid class="pa-4 pa-sm-6 content-container">
          <v-card class="content-card elevation-10" aria-live="polite">
            <v-card-subtitle class="welcome-text">
              Bem-vindo{{ userName ? `, ${userName}` : '' }}!
            </v-card-subtitle>
            <v-card-title class="content-title">{{ selectedMenu }}</v-card-title>
            <v-card-text v-if="selectedMenu === 'Home'" class="content-text"><HomeDashboard @navigate="navigateDashboard" /></v-card-text>
            <v-card-text v-else-if="selectedMenu === 'Cadastro de Empresa'" class="content-text">
              <EmpresaForm @saved="onEmpresaSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Usuarios'" class="content-text">
              <UsuariosForm @saved="onUsuarioSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Filial'" class="content-text">
              <FiliaisForm @saved="onFilialSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Fornecedor'" class="content-text">
              <FornecedoresForm @saved="onFornecedorSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Insumos'" class="content-text">
              <InsumosForm @saved="onInsumoSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Estoque'" class="content-text">
              <EstoquesFiliaisForm :initial-context="dashboardContext" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Movimentos de Estoque'" class="content-text">
              <MovimentosEstoqueForm :initial-context="dashboardContext" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Ordens de Compras'" class="content-text">
              <OrdensCompraForm :initial-context="dashboardContext" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Insumos do Fornecedor'" class="content-text">
              <InsumosFornecedoresForm @saved="onInsumoFornecedorSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Perfis'" class="content-text">
              <PerfisForm @saved="onPerfilSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Unidade de Medida'" class="content-text">
              <UnidadesMedidasForm @saved="onUnidadeMedidaSaved" />
            </v-card-text>

            <v-card-text v-else-if="selectedMenu === 'Cadastro de Seções'" class="content-text"><SecoesForm /></v-card-text>
            <v-card-text v-else-if="selectedMenu === 'Cadastro de Ordens de Expediente'" class="content-text"><OrdensExpedienteForm :initial-context="dashboardContext" /></v-card-text>
            <v-card-text v-else class="content-text">
              Modulo pronto para receber o formulario e a logica de {{ selectedMenu.toLowerCase() }}.
            </v-card-text>
          </v-card>
        </v-container>
      </v-main>

      <v-footer app class="home-footer" height="52">
        <div class="footer-text">© {{ year }} OnEstoque</div>
      </v-footer>
    </v-app>
  </v-container>
</template>

<script>
import { computed, ref } from 'vue'
import { useDisplay } from 'vuetify'
import { useAuthStore } from '@/stores/auth'
import HomeDashboard from '@/components/HomeDashboard.vue'
import SecoesForm from '@/components/SecoesForm.vue'
import OrdensExpedienteForm from '@/components/OrdensExpedienteForm.vue'
import EmpresaForm from '@/components/EmpresaForm.vue'
import FiliaisForm from '@/components/FiliaisForm.vue'
import FornecedoresForm from '@/components/FornecedoresForm.vue'
import InsumosForm from '@/components/InsumosForm.vue'
import EstoquesFiliaisForm from '@/components/EstoquesFiliaisForm.vue'
import MovimentosEstoqueForm from '@/components/MovimentosEstoqueForm.vue'
import OrdensCompraForm from '@/components/OrdensCompraForm.vue'
import InsumosFornecedoresForm from '@/components/InsumosFornecedoresForm.vue'
import PerfisForm from '@/components/PerfisForm.vue'
import UnidadesMedidasForm from '@/components/UnidadesMedidasForm.vue'
import UsuariosForm from '@/components/UsuariosForm.vue'
import { SCREEN_KEYS } from '@/helpers'

const SELECTED_MENU_STORAGE_KEY = 'onestoque.selectedMenu'

export default {
  name: 'HomePage',
  components: {
    HomeDashboard,
    SecoesForm,
    OrdensExpedienteForm,
    EmpresaForm,
    FiliaisForm,
    FornecedoresForm,
    InsumosForm,
    EstoquesFiliaisForm,
    MovimentosEstoqueForm,
    OrdensCompraForm,
    InsumosFornecedoresForm,
    PerfisForm,
    UnidadesMedidasForm,
    UsuariosForm
  },
  setup() {
    const { mobile } = useDisplay()
    const auth = useAuthStore()
    const isMobile = computed(() => mobile.value)
    const drawer = ref(!isMobile.value)

    const menuItems = [
      { label: 'Home', screenKey: SCREEN_KEYS.HOME },
      { label: 'Cadastro de Empresa', screenKey: SCREEN_KEYS.CAD_EMPRESA },
      { label: 'Cadastro de Filial', screenKey: SCREEN_KEYS.CAD_FILIAL },
      { label: 'Cadastro de Fornecedor', screenKey: SCREEN_KEYS.CAD_FORNECEDOR },
      { label: 'Cadastro de Insumos', screenKey: SCREEN_KEYS.CAD_INSUMOS },
      { label: 'Cadastro de Estoque', screenKey: SCREEN_KEYS.CAD_ESTOQUE },
      { label: 'Cadastro de Movimentos de Estoque', screenKey: SCREEN_KEYS.CAD_MOVIMENTOS_ESTOQUE },
      { label: 'Cadastro de Insumos do Fornecedor', screenKey: SCREEN_KEYS.CAD_INSUMOS_FORNECEDOR },
      { label: 'Cadastro de Unidade de Medida', screenKey: SCREEN_KEYS.CAD_UNIDADE_MEDIDA },
      { label: 'Cadastro de Ordens de Compras', screenKey: SCREEN_KEYS.CAD_OC },
      { label: 'Cadastro de Seções', screenKey: SCREEN_KEYS.CAD_SECOES },
      { label: 'Cadastro de Ordens de Expediente', screenKey: SCREEN_KEYS.CAD_OE },
      { label: 'Cadastro de Perfis', screenKey: SCREEN_KEYS.CAD_PERMISSOES },
      { label: 'Cadastro de Usuarios', screenKey: SCREEN_KEYS.CAD_USUARIOS }
    ]

    const allowedMenuItems = computed(() => {
      return menuItems.filter((item) => auth.hasScreenAccess(item.screenKey) || (item.screenKey === SCREEN_KEYS.CAD_OC && auth.canApproveOC) || (item.screenKey === SCREEN_KEYS.CAD_OE && auth.canApproveOE))
    })

    const storedMenu = localStorage.getItem(SELECTED_MENU_STORAGE_KEY)
    const firstAllowedMenu = allowedMenuItems.value[0]?.label || 'Home'
    const isStoredMenuAllowed = allowedMenuItems.value.some((item) => item.label === storedMenu)
    const selectedMenu = ref(isStoredMenuAllowed ? storedMenu : firstAllowedMenu)
    const userName = computed(() => auth.user?.login || auth.user?.nome || '')
    const year = new Date().getFullYear()

    const dashboardContext = ref({})
    function navigateDashboard(context) {
      const labels = { estoque: 'Cadastro de Estoque', movimentos: 'Cadastro de Movimentos de Estoque', compras: 'Cadastro de Ordens de Compras', expedientes: 'Cadastro de Ordens de Expediente' }
      const label = labels[context.screen]
      if (!allowedMenuItems.value.some(item => item.label === label)) return
      selectMenu(label)
      dashboardContext.value = context
    }

    function selectMenu(item) {
      dashboardContext.value = {}
      selectedMenu.value = item
      localStorage.setItem(SELECTED_MENU_STORAGE_KEY, item)
      if (isMobile.value) drawer.value = false
    }

    function logout() {
      auth.logout()
    }

    function onEmpresaSaved(payload) {
      console.log('Empresa payload pronto para API:', payload)
    }

    function onUsuarioSaved(payload) {
      console.log('Usuario payload pronto para API:', payload)
    }

    function onFilialSaved(payload) {
      console.log('Filial payload pronto para API:', payload)
    }

    function onFornecedorSaved(payload) {
      console.log('Fornecedor payload pronto para API:', payload)
    }

    function onInsumoSaved(payload) {
      console.log('Insumo payload pronto para API:', payload)
    }

    function onInsumoFornecedorSaved(payload) {
      console.log('Insumo do fornecedor payload pronto para API:', payload)
    }

    function onPerfilSaved(payload) {
      console.log('Perfil payload pronto para API:', payload)
    }

    function onUnidadeMedidaSaved(payload) {
      console.log('Unidade de medida payload pronto para API:', payload)
    }

    return {
      dashboardContext,
      navigateDashboard,
      drawer,
      isMobile,
      menuItems: allowedMenuItems,
      selectedMenu,
      userName,
      year,
      selectMenu,
      logout,
      onEmpresaSaved,
      onUsuarioSaved,
      onFilialSaved,
      onFornecedorSaved,
      onInsumoSaved,
      onInsumoFornecedorSaved,
      onPerfilSaved,
      onUnidadeMedidaSaved
    }
  }
}
</script>

<style scoped>
.home-page {
  min-height: 100vh;
  background: linear-gradient(180deg, rgba(16, 38, 71, 0.04) 0%, rgba(255, 255, 255, 1) 40%);
}

.home-app {
  background: transparent;
  min-height: 100vh;
}

.home-drawer {
  border-right: 1px solid rgba(16, 38, 71, 0.08);
}

.drawer-head {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 20px 16px 8px;
}

.brand-icon {
  color: var(--primary) !important;
  background: rgba(16, 38, 71, 0.08);
  border-radius: 10px;
  padding: 8px;
}

.brand-title {
  margin: 0;
  color: var(--primary);
  font-size: 20px;
  line-height: 1.2;
}

.brand-sub {
  margin: 2px 0 0;
  color: var(--muted);
  font-size: 12px;
}

.topbar-title {
  color: #fff;
  font-weight: 700;
}

.menu-item {
  min-height: 48px;
  border-radius: 8px;
  margin: 4px 8px;
}

.main-content {
  display: flex;
}

.content-container {
  flex: 1;
  display: flex;
  align-items: stretch;
  min-height: calc(100vh - 64px - 52px);
  padding-bottom: 12px;
}

.content-card {
  flex: 1;
  display: flex;
  flex-direction: column;
  border-radius: 12px;
  background: #fff;
}

.content-title {
  color: var(--primary);
  font-weight: 700;
}

.welcome-text {
  color: var(--muted);
  padding-top: 20px;
}

.content-text {
  color: var(--muted);
}

.home-footer {
  background: var(--primary);
  color: #fff;
  border-top: 1px solid rgba(255, 255, 255, 0.08);
}

.footer-text {
  width: 100%;
  text-align: center;
  font-size: 13px;
  font-weight: 500;
}

@media (max-width: 960px) {
  .content-container {
    min-height: calc(100vh - 56px - 52px);
    padding-bottom: 10px;
  }

  .content-card {
    border-radius: 10px;
  }
}
</style>
