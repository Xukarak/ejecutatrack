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
  const { error } = await client.from('contract_items').delete().eq('id', itemId);

  if (error) throw new Error(error.message);
}
