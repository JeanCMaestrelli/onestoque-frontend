// src/helpers/rules.js
import { isValidCNPJ, isValidEmail, isValidCelular, isValidCPF } from "./validators";

/* Helpers genéricos */
export const required = (label = "Campo") => [
  v => !!v || `${label} é obrigatório`
];

export const minLength = (len, message) => [
  v => (typeof v === "string" && v.trim().length >= len) || (message || `Mínimo de ${len} caracteres`)
];

/* Regras prontas */
export const razaoRules = [
  ...required("Razão Social"),
  ...minLength(3, "Razão Social muito curta")
];

export const nomeRules = [
  ...required("Nome Fantasia"),
  ...minLength(2, "Nome Fantasia muito curto")
];

export const cnpjRules = [
  v => !!v || "CNPJ é obrigatório",
  v => (/^\d{2}\.\d{3}\.\d{3}\/\d{4}-\d{2}$/.test(v)) || "Formato de CNPJ inválido",
  v => isValidCNPJ(v) || "CNPJ inválido"
];

export const cpfRules = [
  (v) => {
    if (!v || String(v).trim() === "") return "CPF obrigatório.";
    return true;
  },
  (v) => isValidCPF(v) || "CPF inválido."
];

export const celularRules = [
  v => !!v || "Celular é obrigatório",
  v => isValidCelular(v) || "Celular inválido"
];

export const emailRules = [
  v => !!v || "Email é obrigatório",
  v => isValidEmail(v) || "Email inválido"
];

export const senhaRules = [
  v => !!v || "Senha é obrigatória",
  v => (v && v.length >= 6) || "Senha deve ter ao menos 6 caracteres"
];

/**
 * senhaConfirmRules recebe a ref da senha e retorna o array de rules.
 * Uso: const senhaConfirmRulesComputed = senhaConfirmRules(senhaRef)
 */
export const senhaConfirmRules = (senhaRef) => [
  v => !!v || "Confirme a senha",
  v => v === senhaRef.value || "As senhas não coincidem"
];

export default {
  required, minLength,
  razaoRules, nomeRules, cnpjRules, cpfRules, celularRules, emailRules, senhaRules, senhaConfirmRules
};
