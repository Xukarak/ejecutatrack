import type { SupabaseClient } from '@supabase/supabase-js';
import { ContractItem } from '@/types/schema';

export async function getItems(
  contractId: string,
  client: SupabaseClient,
): Promise<ContractItem[]> {
  const { data, error } = await client
    .from('contract_items')
    .select('*')
    .eq('contract_id', contractId)
    .order('code', { ascending: true });

  if (error) throw new Error(error.message);
  return data as ContractItem[];
}

export async function createItem(
  contractId: string,
  item: Omit<ContractItem, 'id' | 'contract_id' | 'created_at' | 'updated_at'>,
  client: SupabaseClient,
): Promise<ContractItem> {
  const { data, error } = await client
    .from('contract_items')
    .insert({
      ...item,
      contract_id: contractId,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as ContractItem;
}

/** Alta masiva (Hito 8 — importación desde Excel): un solo insert con todas las filas válidas. */
export async function createItems(
  contractId: string,
  items: Omit<ContractItem, 'id' | 'contract_id' | 'created_at' | 'updated_at'>[],
  client: SupabaseClient,
): Promise<ContractItem[]> {
  if (items.length === 0) return [];

  const { data, error } = await client
    .from('contract_items')
    .insert(items.map((item) => ({ ...item, contract_id: contractId })))
    .select();

  if (error) throw new Error(error.message);
  return data as ContractItem[];
}

export async function updateItem(
  contractId: string,
  itemId: string,
  fields: Partial<Omit<ContractItem, 'id' | 'contract_id' | 'created_at' | 'updated_at'>>,
  client: SupabaseClient,
): Promise<ContractItem> {
  const { data, error } = await client
    .from('contract_items')
    .update(fields)
    .eq('id', itemId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as ContractItem;
}

export async function deleteItem(
  contractId: string,
  itemId: string,
  client: SupabaseClient,
): Promise<void> {
  // PRD §4: no se puede eliminar un ítem con avances físicos o costos vinculados.
  const { count: progressCount, error: progressError } = await client
    .from('progress_reports')
    .select('id', { count: 'exact', head: true })
    .eq('item_id', itemId);
  if (progressError) throw new Error(progressError.message);
  if (progressCount && progressCount > 0) {
    throw new Error('No se puede eliminar el ítem: tiene reportes de avance vinculados.');
  }

  const { count: costCount, error: costError } = await client
    .from('cost_records')
    .select('id', { count: 'exact', head: true })
    .eq('item_id', itemId);
  if (costError) throw new Error(costError.message);
  if (costCount && costCount > 0) {
    throw new Error('No se puede eliminar el ítem: tiene costos reales vinculados.');
  }

  const { error } = await client.from('contract_items').delete().eq('id', itemId);
  if (error) throw new Error(error.message);
}
