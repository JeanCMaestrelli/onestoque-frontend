// src/helpers/validators.js

/**
 * Remove todos os caracteres não numéricos da string.
 * Útil para enviar CNPJ, CPF, telefone sem máscara.
 * @param {string} value
 * @returns {string}
 */
export function onlyDigits(value) {
  if (value === null || value === undefined) return "";
  return String(value).replace(/\D/g, "");
}

/**
 * Valida CPF (considera CPFs com 11 dígitos)
 * @param {string} cpfRaw
 * @returns {boolean}
 */
export function isValidCPF(cpfRaw) {
  const cpf = onlyDigits(cpfRaw);
  if (!cpf || cpf.length !== 11) return false;
  if (/^(\d)\1{10}$/.test(cpf)) return false;

  const calcCheck = (digits) => {
    let sum = 0;
    for (let i = 0; i < digits.length; i++) {
      sum += Number(digits[i]) * (digits.length + 1 - i);
    }
    const mod = (sum * 10) % 11;
    return mod === 10 ? 0 : mod;
  };

  const base = cpf.slice(0, 9);
  const digit1 = calcCheck(base);
  const digit2 = calcCheck(base + digit1);
  return cpf === base + String(digit1) + String(digit2);
}

/**
 * Valida CNPJ (mantive a assinatura; implemente aqui se ainda não existir)
 * @param {string} cnpjRaw
 * @returns {boolean}
 */
// substitua apenas a função isValidCNPJ no arquivo validators.js

export function isValidCNPJ(cnpjRaw) {
  try {
    const cnpj = onlyDigits(cnpjRaw);
    if (!cnpj || cnpj.length !== 14) return false;

    // rejeita sequências com todos os dígitos iguais
    if (/^(\d)\1{13}$/.test(cnpj)) return false;

    const calcDigit = (base) => {
      const nums = base.split("").map(n => Number(n));
      const weights = base.length === 12
        ? [5,4,3,2,9,8,7,6,5,4,3,2]
        : [6,5,4,3,2,9,8,7,6,5,4,3,2];

      let sum = 0;
      for (let i = 0; i < weights.length; i++) {
        sum += (nums[i] || 0) * weights[i];
      }
      const remainder = sum % 11;
      return remainder < 2 ? 0 : 11 - remainder;
    };

    const base = cnpj.slice(0, 12);
    const d1 = calcDigit(base);
    const d2 = calcDigit(base + String(d1));
    const expected = base + String(d1) + String(d2);

    return cnpj === expected;
  } catch (err) {
    // em caso de erro inesperado, retorne false (nunca undefined)
    console.error("isValidCNPJ error", err);
    return false;
  }
}


/**
 * Valida email simples (trim + regex básica)
 * @param {string} emailRaw
 * @returns {boolean}
 */
export function isValidEmail(emailRaw) {
  if (!emailRaw) return false;
  const email = String(emailRaw).trim().toLowerCase();
  // regex simples e prática para validação de formulário
  const re = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return re.test(email);
}

/**
 * Valida celular brasileiro no formato com ou sem máscara
 * @param {string} celularRaw
 * @returns {boolean}
 */
export function isValidCelular(celularRaw) {
  const digits = onlyDigits(celularRaw);
  // aceita 10 ou 11 dígitos (DDD + número; 11 para celular com 9 dígitos)
  return digits.length === 10 || digits.length === 11;
}

export default {
  onlyDigits,
  isValidCPF,
  isValidCNPJ,
  isValidEmail,
  isValidCelular
};
