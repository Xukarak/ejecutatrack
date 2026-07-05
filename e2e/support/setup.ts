import { expect, type Page } from '@playwright/test';

/**
 * Email único por corrida — evita colisiones entre ejecuciones de CI (sin seed persistente).
 * No usar dominios reservados para pruebas (`.test`, `.example`, `.invalid`): Supabase Auth
 * los rechaza como inválidos. Se usa un dominio público real (gmail.com) con un local-part
 * único; no requiere que el buzón exista, solo que el formato/dominio no esté bloqueado.
 */
export function uniqueEmail(prefix: string): string {
  return `ejecutatrack.e2e.${prefix}.${Date.now()}.${Math.floor(Math.random() * 1_000_000)}@gmail.com`;
}

export interface RegisteredUser {
  email: string;
  password: string;
}

/**
 * Registra un usuario nuevo con rol `director` (permisos completos sobre el contrato) y
 * espera la redirección al listado de contratos. Requiere que "Confirm email" esté
 * desactivado en el proyecto de Supabase usado para E2E (ver docs/specs/reports.spec.md).
 */
export async function registerNewDirector(page: Page, prefix: string): Promise<RegisteredUser> {
  const user: RegisteredUser = { email: uniqueEmail(prefix), password: 'Passw0rd123!' };

  await page.goto('/registro');
  await page.locator('#fullName').fill(`E2E ${prefix}`);
  await page.locator('#email').fill(user.email);
  await page.locator('#password').fill(user.password);
  await page.locator('#role').selectOption('director');
  await page.getByRole('button', { name: 'Registrarse' }).click();
  await expect(page).toHaveURL('/');

  return user;
}

export interface NewContractInput {
  name: string;
  code: string;
  client: string;
  initialValue: number;
  startDate: string;
  endDate: string;
}

/**
 * Crea un contrato desde /contratos/nuevo, espera la redirección al listado y devuelve el
 * id del contrato (extraído de la URL de su tarjeta, que enlaza a .../configuracion).
 */
export async function createContract(page: Page, input: NewContractInput): Promise<string> {
  await page.goto('/contratos/nuevo');
  await page.locator('#name').fill(input.name);
  await page.locator('#code').fill(input.code);
  await page.locator('#client').fill(input.client);
  await page.locator('#initialValue').fill(String(input.initialValue));
  await page.locator('#startDate').fill(input.startDate);
  await page.locator('#endDate').fill(input.endDate);
  await page.getByRole('button', { name: 'Guardar Contrato' }).click();
  await expect(page).toHaveURL('/');

  const href = await page.getByRole('link', { name: new RegExp(input.name) }).getAttribute('href');
  const match = href?.match(/\/contratos\/([^/]+)\//);
  if (!match) throw new Error(`No se pudo extraer el id del contrato desde el href: ${href}`);
  return match[1];
}

export interface NewItemInput {
  chapter: string;
  code: string;
  description: string;
  unit: string;
  quantity: number;
  unitPrice: number;
}

/** Crea un ítem de presupuesto desde /contratos/[id]/presupuesto (modal "+ Nuevo Ítem"). */
export async function createBudgetItem(
  page: Page,
  contractId: string,
  input: NewItemInput,
): Promise<void> {
  await page.goto(`/contratos/${contractId}/presupuesto`);
  await page.getByRole('button', { name: '+ Nuevo Ítem' }).click();
  await page.locator('#chapter').fill(input.chapter);
  await page.locator('#itemCode').fill(input.code);
  await page.locator('#unit').fill(input.unit);
  await page.locator('#description').fill(input.description);
  await page.locator('#quantity').fill(String(input.quantity));
  await page.locator('#unitPrice').fill(String(input.unitPrice));
  await page.getByRole('button', { name: 'Guardar' }).click();
  await expect(page.getByRole('button', { name: '+ Nuevo Ítem' })).toBeVisible();
}

/**
 * Lee el valor mostrado de una tarjeta `Kpi` (src/components/ui/primitives.tsx) por su
 * etiqueta. El valor es el primer `<p>` hijo directo de la `<section>` que contiene la
 * etiqueta (la etiqueta vive en un `<div>` junto al ícono, no como hermano directo).
 */
export async function readKpiValue(page: Page, label: string): Promise<string> {
  const labelNode = page.locator(`p:text-is("${label}")`).first();
  const valueNode = labelNode.locator('xpath=ancestor::section[1]/p[1]');
  return (await valueNode.innerText()).trim();
}

export const todayISO = (): string => new Date().toISOString().slice(0, 10);

export function addDaysISO(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return d.toISOString().slice(0, 10);
}
