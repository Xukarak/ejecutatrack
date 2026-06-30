import type { SupabaseClient } from '@supabase/supabase-js';
import { ProgressReport } from '@/types/schema';

export async function getProgressReports(
  contractId: string,
  client: SupabaseClient,
): Promise<ProgressReport[]> {
  // 1. Obtener los ítems del contrato
  const { data: items, error: itemsError } = await client
    .from('contract_items')
    .select('id')
    .eq('contract_id', contractId);

  if (itemsError) throw new Error(itemsError.message);
  const itemIds = items?.map((i) => i.id) || [];
  if (itemIds.length === 0) return [];

  // 2. Obtener los reportes de avance de esos ítems
  const { data, error } = await client
    .from('progress_reports')
    .select('*')
    .in('item_id', itemIds)
    .order('report_date', { ascending: false });

  if (error) throw new Error(error.message);
  return data as ProgressReport[];
}

export async function createProgressReport(
  report: Omit<ProgressReport, 'id' | 'created_at'>,
  client: SupabaseClient,
): Promise<ProgressReport> {
  const {
    data: { user },
  } = await client.auth.getUser();

  const { data, error } = await client
    .from('progress_reports')
    .insert({ ...report, reported_by: report.reported_by ?? user?.id ?? null })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as ProgressReport;
}

export async function deleteProgressReport(
  reportId: string,
  client: SupabaseClient,
): Promise<void> {
  const { error } = await client.from('progress_reports').delete().eq('id', reportId);
  if (error) throw new Error(error.message);
}
