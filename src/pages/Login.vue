<template>
  <v-container fluid class="fill-height pa-0 login-page" role="main">
    <a class="skip-link" href="#login-form">Pular para o formulário</a>

    <v-row class="fill-height" align="center" justify="center">
      <v-col cols="12" sm="10" md="8" lg="6" xl="4">
        <v-card class="login-card elevation-12" aria-labelledby="login-title">
          <v-row no-gutters>
            <!-- Lado esquerdo: imagem / cor (aparece em telas maiores) -->
            <v-col cols="12" md="5" class="login-side" >
              <div class="side-content" aria-hidden="true">
                <v-icon size="56" class="brand-icon" aria-hidden="true">mdi-warehouse</v-icon>
                <h2 class="brand-title">OnEstoque</h2>
                <p class="brand-sub">Controle simples de estoque e operações</p>
              </div>
            </v-col>

            <!-- Form -->
            <v-col cols="12" md="7" class="pa-6">
              <div class="d-flex justify-space-between align-center mb-4">
                <div>
                  <h1 id="login-title" class="mb-1">Bem-vindo</h1>
                  <div class="muted">Entre com sua conta</div>
                </div>
              </div>

              <v-form
                ref="form"
                v-model="valid"
                lazy-validation
                id="login-form"
                role="form"
                aria-labelledby="login-title"
              >
                <v-text-field
                  v-model="tenantId"
                  label="tenantId"
                  type="number"
                  :rules="[v => !!v || 'tenantId é obrigatório']"
                  dense
                  outlined
                  class="mb-3"
                  :error-messages="errors.tenantId"
                  :aria-describedby="errors.tenantId ? 'tenantId-error' : null"
                  id="tenantId"
                  autofocus
                  @keyup.enter="focusNext('login')"
                />
                <div v-if="errors.tenantId" id="tenantId-error" role="alert" class="sr-only">{{ errors.tenantId }}</div>

                <v-text-field
                  v-model="login"
                  label="Login"
                  :rules="[v => !!v || 'Login é obrigatório']"
                  dense
                  outlined
                  class="mb-3"
                  :error-messages="errors.login"
                  :aria-describedby="errors.login ? 'login-error' : null"
                  id="login"
                  @keyup.enter="focusNext('senha')"
                />
                <div v-if="errors.login" id="login-error" role="alert" class="sr-only">{{ errors.login }}</div>

                <v-text-field
                  v-model="senha"
                  :type="showPassword ? 'text' : 'password'"
                  label="Senha"
                  :append-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                  @click:append="showPassword = !showPassword"
                  :rules="[v => !!v || 'Senha é obrigatória']"
                  dense
                  outlined
                  class="mb-4"
                  :error-messages="errors.senha"
                  :aria-describedby="errors.senha ? 'senha-error' : null"
                  id="senha"
                  @keyup.enter="handleLogin"
                />
                <div v-if="errors.senha" id="senha-error" role="alert" class="sr-only">{{ errors.senha }}</div>

                <v-row align="center" justify="space-between" class="mb-2">
                  <v-col cols="6">
                    <v-checkbox
                      v-model="remember"
                      label="Lembrar-me"
                      dense
                      hide-details
                      aria-checked="false"
                    />
                  </v-col>

                  <v-col cols="6" class="text-right">
                    <a class="forgot-link" @click.prevent="forgot" role="button" tabindex="0">Esqueci a senha</a>
                  </v-col>
                </v-row>

                <v-btn
                  :loading="loading"
                  block
                  color="primary"
                  class="mb-3"
                  large
                  @click="handleLogin"
                  aria-label="Entrar"
                >
                  Entrar
                </v-btn>

                <v-divider class="my-3" />

                <div class="text-center muted small">
                  Ainda não tem conta?
                  <a class="signup-link" @click.prevent="$router.push('/register')">Solicitar acesso</a>
                </div>
              </v-form>
            </v-col>
          </v-row>
        </v-card>

        <!-- Snackbar de feedback -->
        <v-snackbar
          v-model="snackbar.show"
          :timeout="snackbar.timeout"
          :color="snackbar.color"
          role="status"
          aria-live="polite"
        >
          {{ snackbar.text }}
          <template #actions>
            <v-btn text @click="snackbar.show = false" aria-label="Fechar mensagem">Fechar</v-btn>
          </template>
        </v-snackbar>
      </v-col>
    </v-row>
  </v-container>
</template>

<script>
import { ref } from "vue";
import { useAuthStore } from "@/stores/auth";
import { extractApiErrorMessage } from "@/helpers";

export default {
  name: "LoginPage",
  setup() {
    const tenantId = ref(1);
    const login = ref("master");
    const senha = ref("master");
    const remember = ref(false);
    const showPassword = ref(false);
    const loading = ref(false);
    const valid = ref(false);
    const form = ref(null);
    const auth = useAuthStore();

    const snackbar = ref({
      show: false,
      text: "",
      color: "error",
      timeout: 4000
    });

    // objeto de erros para associar aria-describedby
    const errors = ref({
      tenantId: "",
      login: "",
      senha: ""
    });

    function clearErrors() {
      errors.value.tenantId = "";
      errors.value.login = "";
      errors.value.senha = "";
    }

    function validateFields() {
      clearErrors();
      let ok = true;
      if (!tenantId.value) { errors.value.tenantId = "tenantId é obrigatório"; ok = false; }
      if (!login.value) { errors.value.login = "Login é obrigatório"; ok = false; }
      if (!senha.value) { errors.value.senha = "Senha é obrigatória"; ok = false; }
      return ok;
    }

    async function handleLogin() {
      // validação simples e acessível
      if (!validateFields()) {
        snackbar.value = { show: true, text: "Preencha os campos obrigatórios.", color: "warning", timeout: 3500 };
        return;
      }

      loading.value = true;
      try {
        await auth.login(tenantId.value, login.value, senha.value);
        // redireciona para home (router já configurado)
        window.location.href = "/";
      } catch (err) {
        console.error(err.response?.data);
        snackbar.value = {
          show: true,
          text: extractApiErrorMessage(err, "Falha ao autenticar. Verifique suas credenciais."),
          color: "error",
          timeout: 5000
        };
      } finally {
        loading.value = false;
      }
    }

    function forgot() {
      snackbar.value = { show: true, text: "Procure o administrador para recuperar a senha.", color: "info", timeout: 4500 };
    }

    function signup() {
      snackbar.value = { show: true, text: "Solicite acesso ao administrador do sistema.", color: "info", timeout: 4500 };
    }

    // foco programático simples para navegação por Enter
    function focusNext(id) {
      const el = document.getElementById(id);
      if (el) el.focus();
    }

    return {
      tenantId,
      login,
      senha,
      remember,
      showPassword,
      loading,
      valid,
      form,
      handleLogin,
      forgot,
      signup,
      snackbar,
      errors,
      focusNext
    };
  }
};
</script>

<style scoped>
/* Visibilidade para leitores de tela (mensagens de erro) */
.sr-only {
  position: absolute !important;
  width: 1px !important;
  height: 1px !important;
  padding: 0 !important;
  margin: -1px !important;
  overflow: hidden !important;
  clip: rect(0, 0, 0, 0) !important;
  white-space: nowrap !important;
  border: 0 !important;
}

/* Skip link */
.skip-link {
  position: absolute;
  left: -999px;
  top: auto;
  width: 1px;
  height: 1px;
  overflow: hidden;
}
.skip-link:focus {
  left: 8px;
  top: 8px;
  width: auto;
  height: auto;
  background: #fff;
  padding: 8px 12px;
  border-radius: 6px;
  z-index: 9999;
  box-shadow: 0 2px 8px rgba(0,0,0,0.12);
}

/* Mantive o visual anterior, com pequenos ajustes para foco e toque */
.login-page {
  min-height: 100vh;
  background: linear-gradient(180deg, rgba(16,38,71,0.04) 0%, rgba(255,255,255,1) 40%);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* Card */
.login-card {
  border-radius: 12px;
  overflow: hidden;
}

/* Lado esquerdo com cor e logo */
.login-side {
  background: linear-gradient(180deg, var(--primary), rgba(16,38,71,0.9));
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 28px;
  min-height: 220px;
}
.side-content {
  text-align: center;
}
.brand-icon {
  background: rgba(255,255,255,0.08);
  border-radius: 12px;
  padding: 8px;
}
.brand-title {
  margin: 12px 0 4px;
  font-weight: 700;
  font-size: 20px;
  color: #fff;
}
.brand-sub {
  color: rgba(255,255,255,0.85);
  font-size: 13px;
}

/* Textos e links */
.muted { color: var(--muted); }
.forgot-link, .signup-link {
  color: var(--primary);
  cursor: pointer;
  text-decoration: underline;
}
.forgot-link:hover, .signup-link:hover { opacity: 0.85; }

/* Ajustes responsivos: esconder a lateral em telas pequenas */
@media (max-width: 960px) {
  .login-side { display: none; }
  .login-card { border-radius: 10px; }
}

/* Inputs e botões */
.v-text-field .v-field__label { color: var(--primary); }

/* Forçar área de toque e foco visível */
.v-btn, .v-icon-button, .v-list-item {
  min-width: 44px;
  min-height: 44px;
  padding: 8px;
}
.v-btn[color="primary"] {
  background: var(--accent) !important;
  color: #fff !important;
  box-shadow: none;
}

/* foco visível específico */
.v-btn:focus-visible, .v-text-field:focus-within {
  box-shadow: 0 0 0 4px rgba(16,38,71,0.06);
  outline: none;
}
</style>
