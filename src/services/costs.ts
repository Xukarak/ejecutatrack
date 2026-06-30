import type { SupabaseClient } from '@supabase/supabase-js';
import { CostRecord } from '@/types/schema';

export interface CostFilters {
  category?: string;
  startDate?: string;
  endDate?: string;
}

export async function getCostRecords(
  contractId: string,
  client: SupabaseClient,
  filters?: CostFilters,
): Promise<CostRecord[]> {
  let query = client.from('cost_records').select('*').eq('contract_id', contractId);

  if (filters?.category) {
    query = query.eq('category', filters.category);
  }

  if (filters?.startDate) {
    query = query.gte('date', filters.startDate);
  }

  if (filters?.endDate) {
    query = query.lte('date', filters.endDate);
  }

  const { data, error } = await query.order('date', { ascending: false });

  if (error) throw new Error(error.message);
  return data as CostRecord[];
}

export async function createCostRecord(
  contractId: string,
  record: Omit<CostRecord, 'id' | 'contract_id' | 'created_at'>,
  client: SupabaseClient,
): Promise<CostRecord> {
  if (record.value <= 0) {
    throw new Error('El valor del egreso debe ser mayor que cero.');
  }

  const { data, error } = await client
    .from('cost_records')
    .insert({
      ...record,
      contract_id: contractId,
    })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as CostRecord;
}

export async function updateCostRecord(
  contractId: string,
  costId: string,
  fields: Partial<Omit<CostRecord, 'id' | 'contract_id' | 'created_at'>>,
  client: SupabaseClient,
): Promise<CostRecord> {
  if (fields.value !== undefined && fields.value <= 0) {
    throw new Error('El valor del egreso debe ser mayor que cero.');
  }

  const { data, error } = await client
    .from('cost_records')
    .update(fields)
    .eq('id', costId)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as CostRecord;
}

export async function deleteCostRecord(
  contractId: string,
  costId: string,
  client: SupabaseClient,
): Promise<void> {
  const { error } = await client.from('cost_records').delete().eq('id', costId);

  if (error) throw new Error(error.message);
}
