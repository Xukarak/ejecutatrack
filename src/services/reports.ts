import type { SupabaseClient } from '@supabase/supabase-js';
import { getContractById } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getCostRecords } from '@/services/costs';
import { getTaxSettings, getContractDeductions } from '@/services/taxes';
import { getProgressReports } from '@/services/progress';
import { getSubcontractors, getPaymentCuts } from '@/services/subcontractors';
import {
  Contract,
  ContractItem,
  CostRecord,
  TaxSettings,
  ContractDeduction,
  ProgressReport,
  Subcontractor,
  PaymentCut,
} from '@/types/schema';

export interface ReportData {
  contract: Contract;
  items: ContractItem[];
  costs: CostRecord[];
  taxSettings: TaxSettings | null;
  deductions: ContractDeduction[];
  reports: ProgressReport[];
  subcontractors: Subcontractor[];
  paymentCuts: PaymentCut[];
  generatedAt: string;
}

/**
 * Agrega todos los datos del contrato necesarios para el reporte (docs/specs/reports.spec.md §4),
 * reutilizando los mismos servicios que ya consume el Dashboard — no reimplementa ningún fetch.
 */
export async function getReportData(
  contractId: string,
  client: SupabaseClient,
): Promise<ReportData> {
  const [contract, items, costs, taxSettings, deductions, reports, subcontractors, paymentCuts] =
    await Promise.all([
      getContractById(contractId, client),
      getItems(contractId, client),
      getCostRecords(contractId, client),
      getTaxSettings(contractId, client),
      getContractDeductions(contractId, client),
      getProgressReports(contractId, client),
      getSubcontractors(contractId, client),
      getPaymentCuts(contractId, client),
    ]);

  if (!contract) {
    throw new Error('El contrato solicitado no existe.');
  }

  return {
    contract,
    items,
    costs,
    taxSettings,
    deductions,
    reports,
    subcontractors,
    paymentCuts,
    generatedAt: new Date().toISOString(),
  };
}
