<template>
  <v-container fluid class="fill-height pa-0 register-page" role="main">
    <v-row class="fill-height" align="center" justify="center">
      <v-col cols="12" sm="10" md="8" lg="6" xl="4">
        <v-card class="register-card elevation-12" aria-labelledby="register-title">
          <v-card-title>
            <h1 id="register-title">Solicitar acesso</h1>
          </v-card-title>

          <v-card-text>
            <!-- lazy-validation garante que as rules só rodem quando chamarmos form.validate() -->
            <v-form ref="form" v-model="valid" lazy-validation role="form" aria-labelledby="register-title">
              <v-text-field
                ref="razaoField"
                v-model="razaoSocial"
                label="Razão Social"
                :rules="razaoRules"
                outlined dense class="mb-3"
                required
              />

              <v-text-field
                ref="nomeField"
                v-model="nomeFantasia"
                label="Nome Fantasia"
                :rules="nomeRules"
                outlined dense class="mb-3"
                required
              />

              <v-text-field
                ref="cnpjField"
                v-model="cnpj"
                label="CNPJ"
                :rules="cnpjRules"
                v-mask="[MASKS.CNPJ]"
                inputmode="numeric"
                outlined dense class="mb-3"
                placeholder=""
                required
              />

              <v-row class="mb-1" align="center">
                <v-col cols="9">
                  <v-text-field
                    ref="cepField"
                    v-model="cep"
                    label="CEP"
                    :rules="cepRules"
                    v-mask="[MASKS.CEP]"
                    inputmode="numeric"
                    outlined dense
                    required
                  />
                </v-col>
                <v-col cols="3" class="d-flex justify-end">
                  <v-btn
                    class="cep-search-btn"
                    :loading="loadingCep"
                    :disabled="loadingCep"
                    size="x-small"
                    color="primary"
                    variant="tonal"
                    @click="buscarCep"
                  >
                    Buscar
                  </v-btn>
                </v-col>
              </v-row>

              <v-text-field
                ref="ruaField"
                v-model="rua"
                label="Rua"
                :rules="ruaRules"
                outlined dense class="mb-3"
                required
              />

              <v-row>
                <v-col cols="12" md="4">
                  <v-text-field
                    ref="numeroField"
                    v-model="numero"
                    label="Numero"
                    :rules="numeroRules"
                    outlined dense class="mb-3"
                    required
                  />
                </v-col>

                <v-col cols="12" md="8">
                  <v-text-field
                    ref="complementoField"
                    v-model="complemento"
                    label="Complemento"
                    outlined dense class="mb-3"
                  />
                </v-col>
              </v-row>

              <v-text-field
                ref="bairroField"
                v-model="bairro"
                label="Bairro"
                :rules="bairroRules"
                outlined dense class="mb-3"
                required
              />

              <v-row>
                <v-col cols="12" md="8">
                  <v-text-field
                    ref="cidadeField"
                    v-model="cidade"
                    label="Cidade"
                    :rules="cidadeRules"
                    outlined dense class="mb-3"
                    required
                  />
                </v-col>

                <v-col cols="12" md="4">
                  <v-text-field
                    ref="estadoField"
                    v-model="estado"
                    label="Estado"
                    :rules="estadoRules"
                    outlined dense class="mb-3"
                    required
                  />
                </v-col>
              </v-row>

              <v-text-field
                ref="celularField"
                v-model="celular"
                label="Celular"
                :rules="celularRules"
                v-mask="[MASKS.CELULAR]"
                inputmode="tel"
                outlined dense class="mb-3"
                placeholder=""
                required
              />

              <v-text-field
                ref="emailField"
                v-model="email"
                label="Email"
                type="email"
                :rules="emailRules"
                outlined dense class="mb-3"
                required
              />

              <v-text-field
                ref="loginField"
                v-model="login"
                label="Login"
                :rules="loginRules"
                outlined dense class="mb-3"
                required
              />

              <v-text-field
                ref="senhaField"
                v-model="senha"
                :type="showPassword ? 'text' : 'password'"
                :append-icon="showPassword ? 'mdi-eye-off' : 'mdi-eye'"
                @click:append="showPassword = !showPassword"
                label="Senha"
                :rules="senhaRules"
                outlined dense class="mb-3"
                required
              />

              <v-text-field
                ref="senhaConfirmField"
                v-model="senhaConfirm"
                :type="showPassword ? 'text' : 'password'"
                label="Confirmar senha"
                :rules="senhaConfirmRulesComputed"
                outlined dense class="mb-4"
                required
              />

              <v-btn
                :loading="loading"
                :disabled="loading"
                block
                color="primary"
                large
                @click="handleRegister"
                aria-label="Enviar solicitação de acesso"
              >
                Solicitar acesso
              </v-btn>
            </v-form>
          </v-card-text>
        </v-card>

        <!-- Snackbar de feedback -->
        <v-snackbar v-model="snackbar.show" :timeout="snackbar.timeout" :color="snackbar.color" role="status" aria-live="polite">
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

import { ref, computed } from "vue";
import { useRouter } from "vue-router";
import api from '@/stores/axios'
import { useApiRequest } from "@/composables/useApiRequest";

import {razaoRules,nomeRules,cnpjRules,celularRules,emailRules,senhaRules,senhaConfirmRules,
MASKS,clean,onlyDigits,normalizeEmail} from "@/helpers";

import { isValidCNPJ, isValidCelular, isValidEmail } from "@/helpers";
import { useAuthStore } from "@/stores/auth";

export default {
  name: "RegisterPage",
  setup() {
    const router = useRouter();
    const razaoSocial = ref("Empresa Master LTDA");
    const nomeFantasia = ref("Empresa Master teste");
    const cnpj = ref("49.396.220/0001-75");
    const email = ref("maestrelli.jean@gmail.com");
    const login = ref("master");
    const celular = ref("41997988434");
    const cep = ref("82030240");
    const rua = ref("");
    const numero = ref("100");
    const bairro = ref("");
    const cidade = ref("");
    const estado = ref("");
    const complemento = ref("");
    const senha = ref("master");
    const senhaConfirm = ref("master");
    const showPassword = ref(false);
    const loading = ref(false);
    const loadingCep = ref(false);
    const valid = ref(false);
    const form = ref(null);

    // refs para foco automático
    const razaoField = ref(null);
    const nomeField = ref(null);
    const cnpjField = ref(null);
    const cepField = ref(null);
    const ruaField = ref(null);
    const numeroField = ref(null);
    const bairroField = ref(null);
    const cidadeField = ref(null);
    const estadoField = ref(null);
    const complementoField = ref(null);
    const celularField = ref(null);
    const emailField = ref(null);
    const loginField = ref(null);
    const senhaField = ref(null);
    const senhaConfirmField = ref(null);

    const snackbar = ref({ show: false, text: "", color: "error", timeout: 4000 });

    function showSnackbar(text, color = "error", timeout = 4000) {
      snackbar.value = { show: true, text, color, timeout };
    }

    const { requestApi } = useApiRequest(showSnackbar);

    const loginRules = [
      (v) => !!clean(v) || "Login é obrigatório",
      (v) => clean(v).length >= 3 || "Login deve ter ao menos 3 caracteres"
    ];

    const cepRules = [
      (v) => !!clean(v) || "CEP é obrigatório",
      (v) => onlyDigits(v).length === 8 || "CEP deve ter 8 dígitos"
    ];

    const ruaRules = [
      (v) => !!clean(v) || "Rua é obrigatória"
    ];

    const numeroRules = [
      (v) => !!clean(v) || "Número é obrigatório"
    ];

    const bairroRules = [
      (v) => !!clean(v) || "Bairro é obrigatório"
    ];

    const cidadeRules = [
      (v) => !!clean(v) || "Cidade é obrigatória"
    ];

    const estadoRules = [
      (v) => !!clean(v) || "Estado é obrigatório",
      (v) => clean(v).length >= 2 || "Estado inválido"
    ];

    // regra de confirmação depende da ref senha
    const senhaConfirmRulesComputed = computed(() => senhaConfirmRules(senha));

    // helper para focar um campo v-text-field (compatível com instância Vuetify)
    function focusField(fieldRef) {
      try {
        const inst = fieldRef?.value;
        if (!inst) return;
        if (typeof inst.focus === "function") {
          inst.focus();
          return;
        }
        // fallback: procurar input dentro do $el
        if (inst.$el) {
          const input = inst.$el.querySelector("input, textarea");
          if (input) input.focus();
        }
      } catch (e) {
        // não bloquear se falhar
      }
    }

    async function buscarCep() {
      const cepLimpo = onlyDigits(cep.value);

      if (cepLimpo.length !== 8) {
        showSnackbar("Informe um CEP válido com 8 dígitos.", "warning", 3500);
        focusField(cepField);
        return;
      }

      loadingCep.value = true;
      try {
        const response = await fetch(`https://viacep.com.br/ws/${cepLimpo}/json/`, {
          method: "GET",
          credentials: "omit"
        });

        if (!response.ok) {
          throw new Error("Falha ao consultar ViaCEP");
        }

        const data = await response.json();

        if (data?.erro) {
          showSnackbar("CEP não encontrado na ViaCEP.", "warning", 3500);
          return;
        }

        rua.value = clean(data?.logradouro);
        bairro.value = clean(data?.bairro);
        cidade.value = clean(data?.localidade);
        estado.value = clean(data?.uf);
        complemento.value = clean(data?.complemento);
      } catch (error) {
        console.error(error);
        showSnackbar("Não foi possível consultar o CEP na ViaCEP.", "error", 4000);
      } finally {
        loadingCep.value = false;
      }
    }

    async function handleRegister() {
      // trim automático dos campos de texto usando helper centralizado
      razaoSocial.value = clean(razaoSocial.value);
      nomeFantasia.value = clean(nomeFantasia.value);
      rua.value = clean(rua.value);
      numero.value = clean(numero.value);
      bairro.value = clean(bairro.value);
      cidade.value = clean(cidade.value);
      estado.value = clean(estado.value).toUpperCase();
      complemento.value = clean(complemento.value);
      email.value = normalizeEmail(email.value);
      login.value = clean(login.value);

      // 1) checagens programáticas rápidas (garante que formatos essenciais não passem)
      if (!razaoSocial.value) {
        snackbar.value = { show: true, text: "Preencha Razão Social.", color: "warning", timeout: 3500 };
        focusField(razaoField);
        return;
      }

      if (!nomeFantasia.value) {
        snackbar.value = { show: true, text: "Preencha Nome Fantasia.", color: "warning", timeout: 3500 };
        focusField(nomeField);
        return;
      }

      if (!cnpj.value || !clean(cnpj.value)) {
        snackbar.value = { show: true, text: "Preencha CNPJ.", color: "warning", timeout: 3500 };
        focusField(cnpjField);
        return;
      }
      if (!isValidCNPJ(cnpj.value)) {
        snackbar.value = { show: true, text: "CNPJ inválido.", color: "error", timeout: 4000 };
        focusField(cnpjField);
        return;
      }

      if (onlyDigits(cep.value).length !== 8) {
        snackbar.value = { show: true, text: "Preencha um CEP válido.", color: "warning", timeout: 3500 };
        focusField(cepField);
        return;
      }

      if (!rua.value) {
        snackbar.value = { show: true, text: "Preencha Rua.", color: "warning", timeout: 3500 };
        focusField(ruaField);
        return;
      }

      if (!numero.value) {
        snackbar.value = { show: true, text: "Preencha Número.", color: "warning", timeout: 3500 };
        focusField(numeroField);
        return;
      }

      if (!bairro.value) {
        snackbar.value = { show: true, text: "Preencha Bairro.", color: "warning", timeout: 3500 };
        focusField(bairroField);
        return;
      }

      if (!cidade.value) {
        snackbar.value = { show: true, text: "Preencha Cidade.", color: "warning", timeout: 3500 };
        focusField(cidadeField);
        return;
      }

      if (!estado.value || clean(estado.value).length < 2) {
        snackbar.value = { show: true, text: "Preencha Estado.", color: "warning", timeout: 3500 };
        focusField(estadoField);
        return;
      }

      if (!celular.value || !clean(celular.value)) {
        snackbar.value = { show: true, text: "Preencha Celular.", color: "warning", timeout: 3500 };
        focusField(celularField);
        return;
      }
      if (!isValidCelular(celular.value)) {
        snackbar.value = { show: true, text: "Celular inválido. Use o formato (##) #####-####.", color: "warning", timeout: 3500 };
        focusField(celularField);
        return;
      }

      if (!email.value) {
        snackbar.value = { show: true, text: "Preencha Email.", color: "warning", timeout: 3500 };
        focusField(emailField);
        return;
      }
      if (!isValidEmail(email.value)) {
        snackbar.value = { show: true, text: "Email inválido.", color: "warning", timeout: 3500 };
        focusField(emailField);
        return;
      }

      if (!login.value) {
        snackbar.value = { show: true, text: "Preencha Login.", color: "warning", timeout: 3500 };
        focusField(loginField);
        return;
      }
      if (login.value.length < 3) {
        snackbar.value = { show: true, text: "Login deve ter ao menos 3 caracteres.", color: "warning", timeout: 3500 };
        focusField(loginField);
        return;
      }

      if (!senha.value) {
        snackbar.value = { show: true, text: "Preencha Senha.", color: "warning", timeout: 3500 };
        focusField(senhaField);
        return;
      }
      if (!senhaConfirm.value) {
        snackbar.value = { show: true, text: "Confirme a senha.", color: "warning", timeout: 3500 };
        focusField(senhaConfirmField);
        return;
      }
      if (senha.value !== senhaConfirm.value) {
        snackbar.value = { show: true, text: "As senhas não coincidem.", color: "warning", timeout: 3500 };
        focusField(senhaConfirmField);
        return;
      }

      // 2) agora que os campos obrigatórios e formatos essenciais passaram,
      //    chama form.validate() para que Vuetify mostre os erros visuais restantes
      if (form.value) {
        const ok = await form.value.validate();
        if (!ok) {
          snackbar.value = { show: true, text: "Corrija os campos em destaque.", color: "warning", timeout: 3500 };
          return;
        }
      }

      // 3) preparar payload limpo para envio (remover máscara de CNPJ e celular)
      const payload = {
        razaoSocial: razaoSocial.value,
        nomeFantasia: nomeFantasia.value,
        cnpj: onlyDigits(cnpj.value),
        cep: onlyDigits(cep.value),
        rua: rua.value,
        numero: numero.value,
        bairro: bairro.value,
        cidade: cidade.value,
        estado: estado.value,
        complemento: complemento.value,
        celular: onlyDigits(celular.value),
        email: email.value,
        login: login.value,
        senha: senha.value
      };

      // 4) envio
      loading.value = true;
      try {
        const requestPayload = {
          id: 0,
          razaoSocial: payload.razaoSocial,
          nomeFantasia: payload.nomeFantasia,
          cnpj: payload.cnpj,
          cep: payload.cep,
          rua: payload.rua,
          numero: payload.numero,
          bairro: payload.bairro,
          cidade: payload.cidade,
          estado: payload.estado,
          complemento: payload.complemento,
          email: payload.email,
          login: payload.login,
          celular: payload.celular,
          senha: payload.senha,
          senhaConfirm: senhaConfirm.value,
          createdAt: new Date().toISOString(),
          isAccepted: false,
          deleted: false
        };

        await useAuthStore().getcsrfToken(); // pega token CSRF antes de enviar a requisição
        const registerResult = await requestApi(
          () => api.post("/api/Registers", requestPayload),
          {
            errorMessage: "Não foi possível enviar a solicitação.",
            showSuccess: true,
            successMessage: "Solicitação enviada com sucesso!",
            errorTimeout: 5000,
            successTimeout: 4000
          }
        );
        if (!registerResult.ok) return;

        // limpa formulário
        razaoSocial.value = "";
        nomeFantasia.value = "";
        cnpj.value = "";
        cep.value = "";
        rua.value = "";
        numero.value = "";
        bairro.value = "";
        cidade.value = "";
        estado.value = "";
        complemento.value = "";
        email.value = "";
        login.value = "";
        celular.value = "";
        senha.value = "";
        senhaConfirm.value = "";
        valid.value = false;
        if (form.value) form.value.resetValidation();

        setTimeout(() => {
          router.push("/login");
        }, 2000);
      } catch (err) {
        console.error(err);
        showSnackbar(err?.message || "Não foi possível enviar a solicitação.", "error", 5000);
      } finally {
        loading.value = false;
      }
    }

    return {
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
      login,
      celular,
      senha,
      senhaConfirm,
      showPassword,
      loading,
      loadingCep,
      valid,
      form,
      snackbar,
      // refs para foco
      razaoField,
      nomeField,
      cnpjField,
      cepField,
      ruaField,
      numeroField,
      bairroField,
      cidadeField,
      estadoField,
      complementoField,
      celularField,
      emailField,
      loginField,
      senhaField,
      senhaConfirmField,
      // regras e máscaras
      razaoRules,
      nomeRules,
      cnpjRules,
      cepRules,
      ruaRules,
      numeroRules,
      bairroRules,
      cidadeRules,
      estadoRules,
      celularRules,
      emailRules,
      loginRules,
      senhaRules,
      senhaConfirmRulesComputed,
      MASKS,
      buscarCep,
      handleRegister
    };
  }
};
</script>

<style scoped>
.register-page {
  min-height: 100vh;
  background: linear-gradient(180deg, rgba(16,38,71,0.04) 0%, rgba(255,255,255,1) 40%);
  display: flex;
  align-items: center;
  justify-content: center;
}
.register-card {
  border-radius: 12px;
}
.v-btn[color="primary"] {
  background: var(--accent) !important;
  color: #fff !important;
  min-height: 44px;
}

.cep-search-btn {
  min-height: 28px !important;
  font-size: 11px;
  padding: 0 10px !important;
}
</style>
