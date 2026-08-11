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

export default {
  clean,
  normalizeEmail,
  isEmpty,
  trimObjectStrings
};
