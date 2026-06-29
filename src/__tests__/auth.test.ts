import { describe, it, expect } from 'vitest';

// Función validadora de email basada en la SPEC de Autenticación
function isValidEmail(email: string): boolean {
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  return emailRegex.test(email);
}

// Función validadora de contraseña basada en la SPEC de Autenticación
function isValidPassword(password: string): boolean {
  return password.length >= 6;
}

describe('Pruebas Unitarias de Autenticación (SPEC-01)', () => {
  describe('isValidEmail', () => {
    it('Debe retornar true para correos electrónicos corporativos válidos', () => {
      expect(isValidEmail('director@constructorasuruc.com')).toBe(true);
      expect(isValidEmail('residente.obras@gmail.com')).toBe(true);
    });

    it('Debe retornar false para correos mal formateados', () => {
      expect(isValidEmail('director@constructora')).toBe(false);
      expect(isValidEmail('director.com')).toBe(false);
      expect(isValidEmail('director@')).toBe(false);
      expect(isValidEmail('@constructora.com')).toBe(false);
    });
  });

  describe('isValidPassword', () => {
    it('Debe permitir contraseñas con longitud mayor o igual a 6', () => {
      expect(isValidPassword('123456')).toBe(true);
      expect(isValidPassword('claveSegura123')).toBe(true);
    });

    it('Debe rechazar contraseñas cortas', () => {
      expect(isValidPassword('12345')).toBe(false);
      expect(isValidPassword('')).toBe(false);
    });
  });
});
