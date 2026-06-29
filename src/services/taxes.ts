import { createClient } from '@/utils/supabase/client';
import { TaxSettings, ContractDeduction } from '@/types/schema';

const defaultClient = createClient();

export async function getTaxSettings(
  contractId: string,
  client = defaultClient,
): Promise<TaxSettings | null> {
  const { data, error } = await client
    .from('tax_settings')
    .select('*')
    .eq('contract_id', contractId)
    .maybeSingle();

  if (error) throw new Error(error.message);
  return data as TaxSettings | null;
}

export async function updateTaxSettings(
  settings: Omit<TaxSettings, 'updated_at'>,
  client = defaultClient,
): Promise<TaxSettings> {
  const { data, error } = await client
    .from('tax_settings')
    .update({
      iva_pct: settings.iva_pct,
      aiu_administracion_pct: settings.aiu_administracion_pct,
      aiu_imprevistos_pct: settings.aiu_imprevistos_pct,
      aiu_utilidad_pct: settings.aiu_utilidad_pct,
    })
    .eq('contract_id', settings.contract_id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as TaxSettings;
}

export async function getContractDeductions(
  contractId: string,
  client = defaultClient,
): Promise<ContractDeduction[]> {
  const { data, error } = await client
    .from('contract_deductions')
    .select('*')
    .eq('contract_id', contractId)
    .order('created_at', { ascending: true });

  if (error) throw new Error(error.message);
  return data as ContractDeduction[];
}

export async function saveContractDeductions(
  contractId: string,
  deductions: Omit<ContractDeduction, 'id' | 'contract_id' | 'created_at'>[],
  client = defaultClient,
): Promise<ContractDeduction[]> {
  // 1. Eliminar deducciones anteriores
  const { error: deleteError } = await client
    .from('contract_deductions')
    .delete()
    .eq('contract_id', contractId);

  if (deleteError) throw new Error(deleteError.message);

  if (deductions.length === 0) return [];

  // 2. Insertar las nuevas deducciones
  const deductionsToInsert = deductions.map((d) => ({
    contract_id: contractId,
    name: d.name,
    percentage: d.percentage,
    base: d.base,
  }));

  const { data, error: insertError } = await client
    .from('contract_deductions')
    .insert(deductionsToInsert)
    .select();

  if (insertError) throw new Error(insertError.message);
  return data as ContractDeduction[];
}
