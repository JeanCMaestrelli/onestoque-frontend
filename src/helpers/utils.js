// src/helpers/utils.js

/**
 * Remove espaços em branco no início e no fim da string.
 * Retorna string vazia se valor for null ou undefined.
 * @param {any} value
 * @returns {string}
 */
export function clean(value) {
  if (value === null || value === undefined) return "";
  return String(value).trim();
}

/**
 * Normaliza email: trim e lowercase.
 * Retorna string vazia se valor for nulo/indefinido.
 * @param {string} value
 * @returns {string}
 */
export function normalizeEmail(value) {
  return clean(value).toLowerCase();
}

/**
 * Verifica se uma string está vazia após trim.
 * @param {string} value
 * @returns {boolean}
 */
export function isEmpty(value) {
  return clean(value) === "";
}

/**
 * Aplica clean recursivamente em todas as propriedades string de um objeto.
 * Retorna um novo objeto (não muta o original).
 * @param {object} obj
 * @returns {object}
 */
export function trimObjectStrings(obj) {
  if (!obj || typeof obj !== "object") return obj;
  const result = Array.isArray(obj) ? [] : {};
  for (const key in obj) {
    if (!Object.prototype.hasOwnProperty.call(obj, key)) continue;
    const val = obj[key];
    if (typeof val === "string") {
      result[key] = clean(val);
    } else if (val && typeof val === "object") {
      result[key] = trimObjectStrings(val);
    } else {
      result[key] = val;
    }
  }
  return result;
}

export function formatCurrency(value) {
  return Number(value || 0).toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL'
  });
}

export function toDecimal(value) {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  const raw = clean(value);
  if (!raw) return 0;
  const normalized = raw.includes(',')
    ? raw.replace(/\./g, '').replace(',', '.')
    : raw;
  const parsed = Number(normalized);
  return Number.isFinite(parsed) ? parsed : 0;
}

export function formatDecimalTyping(value) {
  const digits = String(value ?? '').replace(/\D/g, '');
  if (!digits) return '';
  const cents = digits.slice(-2).padStart(2, '0');
  const integerRaw = digits.slice(0, -2) || '0';
  const integerNormalized = integerRaw.replace(/^0+(?=\d)/, '') || '0';
  const integerFormatted = integerNormalized.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${integerFormatted},${cents}`;
}

export function formatDecimalToPtBr(value) {
  const decimal = toDecimal(value);
  const [integerPart, decimalPart] = decimal.toFixed(2).split('.');
  const integerFormatted = integerPart.replace(/\B(?=(\d{3})+(?!\d))/g, '.');
  return `${integerFormatted},${decimalPart}`;
}

export default {
  clean,
  normalizeEmail,
  isEmpty,
  trimObjectStrings,
  formatCurrency,
  toDecimal,
  formatDecimalTyping,
  formatDecimalToPtBr
};
