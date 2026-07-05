export type UserRole = 'director' | 'residente' | 'interventor' | 'contratista';

export type ContractStatus = 'planificacion' | 'ejecucion' | 'suspendido' | 'liquidado';

export type DeductionBase = 'valor_ejecutado' | 'utilidad';

export interface Profile {
  id: string;
  email: string;
  full_name: string;
  role: UserRole;
  created_at?: string;
  updated_at?: string;
}

export interface Contract {
  id: string;
  user_id: string; // Creador del contrato
  name: string;
  code: string;
  client: string;
  initial_value: number;
  start_date: string;
  end_date: string;
  status: ContractStatus;
  location?: string | null;
  observations?: string | null;
  created_at?: string;
  updated_at?: string;
}

export interface ContractMember {
  id: string;
  contract_id: string;
  user_id: string;
  role: UserRole;
  invited_by?: string | null;
  created_at?: string;
}

export interface ContractItem {
  id: string;
  contract_id: string;
  chapter: string;
  code: string;
  description: string;
  unit: string;
  quantity: number;
  unit_value: number;
  total_value?: number;
  created_at?: string;
}

export interface ScheduleEntry {
  id: string;
  item_id: string;
  period_start: string;
  period_end: string;
  planned_quantity: number;
  created_at?: string;
}

export interface ProgressReport {
  id: string;
  item_id: string;
  report_date: string;
  quantity: number;
  reported_by?: string | null;
  evidence_url?: string | null;
  observations?: string | null;
  created_at?: string;
}

export interface TaxSettings {
  contract_id: string;
  iva_pct: number;
  aiu_administracion_pct: number;
  aiu_imprevistos_pct: number;
  aiu_utilidad_pct: number;
  updated_at?: string;
}

export interface ContractDeduction {
  id: string;
  contract_id: string;
  name: string;
  percentage: number;
  base: DeductionBase;
  created_at?: string;
}

export type CostCategory =
  | 'materiales'
  | 'mano_obra'
  | 'equipos'
  | 'transporte'
  | 'seguridad_social'
  | 'administrativos'
  | 'otros';

export interface CostRecord {
  id: string;
  contract_id: string;
  item_id?: string | null;
  date: string;
  category: CostCategory;
  concept: string;
  value: number;
  provider?: string | null;
  support_url?: string | null;
  observations?: string | null;
  created_at?: string;
}

export interface Subcontractor {
  id: string;
  contract_id: string;
  name: string;
  document_id: string;
  phone?: string | null;
  specialty?: string | null;
  created_at?: string;
}

export type PaymentCutStatus = 'pendiente' | 'aprobado' | 'pagado' | 'rechazado';

export interface PaymentCut {
  id: string;
  subcontractor_id: string;
  item_id: string;
  cut_date: string;
  quantity_claimed: number;
  value_to_pay: number;
  social_security_verified: boolean;
  status: PaymentCutStatus;
  observations?: string | null;
  created_at?: string;
}

export type TaskStatus = 'pendiente' | 'en_progreso' | 'bloqueada' | 'cerrada';

export interface Task {
  id: string;
  contract_id: string;
  title: string;
  description?: string | null;
  assignee_id?: string | null;
  due_date?: string | null;
  status: TaskStatus;
  created_by?: string | null;
  created_at?: string;
  updated_at?: string;
}
