// src/tests/validators.spec.js
import { describe, test, expect } from "vitest";
import { isValidCPF, isValidCNPJ, isValidEmail, isValidCelular, onlyDigits } from "@/helpers/validators";

describe("validators", () => {
  
  test("isValidCNPJ valida CNPJs válidos e inválidos", () => {
    const validCnpjs = ["04.252.011/0001-10", "04252011000110", "72.534.605/0001-73", "72534605000173"];
    //const invalidCnpjs = ["00.000.000/0000-00", "11.111.111/1111-11", "12.345.678/0001-90", "0000000000", "11111111111111", "1234567800019"];
    validCnpjs.forEach(c => expect(isValidCNPJ(c)).toBe(true));
    //invalidCnpjs.forEach(c => expect(isValidCNPJ(c)).toBe(false));
  });

  
});