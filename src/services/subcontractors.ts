import type { SupabaseClient } from '@supabase/supabase-js';
import { Subcontractor, PaymentCut, PaymentCutStatus } from '@/types/schema';

export async function getSubcontractors(
  contractId: string,
  client: SupabaseClient,
): Promise<Subcontractor[]> {
  const { data, error } = await client
    .from('subcontractors')
    .select('*')
    .eq('contract_id', contractId)
    .order('name', { ascending: true });

  if (error) throw new Error(error.message);
  return data as Subcontractor[];
}

export async function createSubcontractor(
  contractId: string,
  subcontractor: Omit<Subcontractor, 'id' | 'contract_id' | 'created_at'>,
  client: SupabaseClient,
): Promise<Subcontractor> {
  const { data, error } = await client
    .from('subcontractors')
    .insert({ ...subcontractor, contract_id: contractId })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Subcontractor;
}

export async function updateSubcontractor(
  id: string,
  fields: Partial<Omit<Subcontractor, 'id' | 'contract_id' | 'created_at'>>,
  client: SupabaseClient,
): Promise<Subcontractor> {
  const { data, error } = await client
    .from('subcontractors')
    .update(fields)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Subcontractor;
}

export async function deleteSubcontractor(id: string, client: SupabaseClient): Promise<void> {
  // Guard (mismo patrón que deleteItem, Hito 4): la BD tiene ON DELETE CASCADE en
  // payment_cuts.subcontractor_id — borrar sin validar arrastraría sus cortes en silencio.
  const { count, error: cutsError } = await client
    .from('payment_cuts')
    .select('id', { count: 'exact', head: true })
    .eq('subcontractor_id', id);
  if (cutsError) throw new Error(cutsError.message);
  if (count && count > 0) {
    throw new Error(
      'No se puede eliminar el subcontratista: tiene cortes de cobro registrados. Elimina primero sus cortes.',
    );
  }

  const { error } = await client.from('subcontractors').delete().eq('id', id);
  if (error) throw new Error(error.message);
}

/**
 * Cortes de pago de todos los subcontratistas de un contrato. `payment_cuts` no tiene
 * `contract_id` directo, así que se resuelve primero la lista de subcontratistas del
 * contrato (mismo patrón que `schedule.ts`/`progress.ts` vía `item_id`).
 */
export async function getPaymentCuts(
  contractId: string,
  client: SupabaseClient,
): Promise<PaymentCut[]> {
  const { data: subs, error: subsError } = await client
    .from('subcontractors')
    .select('id')
    .eq('contract_id', contractId);

  if (subsError) throw new Error(subsError.message);
  const subIds = subs?.map((s) => s.id) || [];
  if (subIds.length === 0) return [];

  const { data, error } = await client
    .from('payment_cuts')
    .select('*')
    .in('subcontractor_id', subIds)
    .order('cut_date', { ascending: false });

  if (error) throw new Error(error.message);
  return data as PaymentCut[];
}

export async function createPaymentCut(
  cut: Omit<PaymentCut, 'id' | 'created_at' | 'status'>,
  client: SupabaseClient,
): Promise<PaymentCut> {
  const { data, error } = await client
    .from('payment_cuts')
    .insert({ ...cut, status: 'pendiente' })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as PaymentCut;
}

export async function updatePaymentCut(
  id: string,
  fields: Partial<
    Omit<PaymentCut, 'id' | 'subcontractor_id' | 'item_id' | 'created_at' | 'status'>
  >,
  client: SupabaseClient,
): Promise<PaymentCut> {
  const { data, error } = await client
    .from('payment_cuts')
    .update(fields)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as PaymentCut;
}

/**
 * Cambia el estado de un corte de cobro. Valida en la aplicación (con mensaje claro en
 * español) la misma regla que exige el constraint `cut_requires_social_security` de la
 * base de datos: no se puede aprobar ni pagar un corte sin la seguridad social verificada
 * (PRD §9 / subcontractors.spec.md Historia 2).
 */
export async function updatePaymentCutStatus(
  cut: Pick<PaymentCut, 'id' | 'social_security_verified'>,
  newStatus: PaymentCutStatus,
  client: SupabaseClient,
): Promise<PaymentCut> {
  if ((newStatus === 'aprobado' || newStatus === 'pagado') && !cut.social_security_verified) {
    throw new Error(
      'No se puede aprobar ni pagar este corte: el subcontratista no tiene verificada la seguridad social al día.',
    );
  }

  const { data, error } = await client
    .from('payment_cuts')
    .update({ status: newStatus })
    .eq('id', cut.id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as PaymentCut;
}

/**
 * Elimina un corte de cobro. Un corte en estado 'pagado' es un registro contable:
 * para eliminarlo primero debe regresarse a otro estado (decisión explícita del director).
 */
export async function deletePaymentCut(
  cut: Pick<PaymentCut, 'id' | 'status'>,
  client: SupabaseClient,
): Promise<void> {
  if (cut.status === 'pagado') {
    throw new Error(
      'No se puede eliminar un corte ya pagado: es un registro contable. Cambia primero su estado si realmente necesitas eliminarlo.',
    );
  }

  const { error } = await client.from('payment_cuts').delete().eq('id', cut.id);
  if (error) throw new Error(error.message);
}
