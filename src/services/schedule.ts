import type { SupabaseClient } from '@supabase/supabase-js';
import { ScheduleEntry } from '@/types/schema';

export async function getScheduleEntries(
  contractId: string,
  client: SupabaseClient,
): Promise<ScheduleEntry[]> {
  // 1. Obtener los IDs de los ítems de este contrato
  const { data: items, error: itemsError } = await client
    .from('contract_items')
    .select('id')
    .eq('contract_id', contractId);

  if (itemsError) throw new Error(itemsError.message);
  const itemIds = items?.map((i) => i.id) || [];

  if (itemIds.length === 0) return [];

  // 2. Obtener las entradas de programación para esos ítems
  const { data, error } = await client.from('schedule_entries').select('*').in('item_id', itemIds);

  if (error) throw new Error(error.message);
  return data as ScheduleEntry[];
}

export async function saveScheduleEntries(
  contractId: string,
  entries: Omit<ScheduleEntry, 'id' | 'created_at'>[],
  client: SupabaseClient,
): Promise<void> {
  // 1. Cargar ítems de este contrato para validar límites de cantidad contratada
  const { data: items, error: itemsError } = await client
    .from('contract_items')
    .select('id, code, quantity')
    .eq('contract_id', contractId);

  if (itemsError) throw new Error(itemsError.message);
  if (!items || items.length === 0) return;

  const itemIds = items.map((i) => i.id);

  // 2. Agrupar la suma planificada por ítem en el payload
  const plannedSums: Record<string, number> = {};
  for (const entry of entries) {
    plannedSums[entry.item_id] = (plannedSums[entry.item_id] || 0) + entry.planned_quantity;
  }

  // 3. Validar que la suma planificada de ningún ítem exceda la cantidad contratada
  for (const item of items) {
    const plannedTotal = plannedSums[item.id] || 0;
    if (plannedTotal > item.quantity) {
      throw new Error(
        `La cantidad planificada acumulada para el ítem ${item.code} (${plannedTotal}) excede la cantidad contratada total de dicho ítem (${item.quantity}).`,
      );
    }
  }

  // 4. Guardar masivamente: Borrar programación anterior e insertar la nueva
  const { error: deleteError } = await client
    .from('schedule_entries')
    .delete()
    .in('item_id', itemIds);

  if (deleteError) throw new Error(deleteError.message);

  if (entries.length > 0) {
    const { error: insertError } = await client.from('schedule_entries').insert(entries);

    if (insertError) throw new Error(insertError.message);
  }
}
