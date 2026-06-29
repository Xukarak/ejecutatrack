import type { SupabaseClient } from '@supabase/supabase-js';
import { Contract, ContractMember, UserRole } from '@/types/schema';

export async function getContracts(client: SupabaseClient): Promise<Contract[]> {
  const { data, error } = await client
    .from('contracts')
    .select('*')
    .order('created_at', { ascending: false });

  if (error) throw new Error(error.message);
  return data as Contract[];
}

export async function createContract(
  contract: Omit<Contract, 'id' | 'user_id' | 'created_at' | 'updated_at'>,
  client: SupabaseClient,
): Promise<Contract> {
  const {
    data: { user },
  } = await client.auth.getUser();
  if (!user) throw new Error('Usuario no autenticado.');

  const { data, error } = await client
    .from('contracts')
    .insert({ ...contract, user_id: user.id })
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Contract;
}

export async function updateContract(
  id: string,
  fields: Partial<Omit<Contract, 'id' | 'user_id' | 'created_at' | 'updated_at'>>,
  client: SupabaseClient,
): Promise<Contract> {
  const { data, error } = await client
    .from('contracts')
    .update(fields)
    .eq('id', id)
    .select()
    .single();

  if (error) throw new Error(error.message);
  return data as Contract;
}

export async function getContractById(
  id: string,
  client: SupabaseClient,
): Promise<Contract | null> {
  const { data, error } = await client.from('contracts').select('*').eq('id', id).maybeSingle();

  if (error) throw new Error(error.message);
  return data as Contract | null;
}

export async function getContractMembers(
  contractId: string,
  client: SupabaseClient,
): Promise<ContractMember[]> {
  const { data, error } = await client
    .from('contract_members')
    .select('*')
    .eq('contract_id', contractId);

  if (error) throw new Error(error.message);
  return data as ContractMember[];
}

export async function inviteContractMember(
  contractId: string,
  email: string,
  role: UserRole,
  client: SupabaseClient,
): Promise<ContractMember> {
  // 1. Buscar al usuario en profiles por su email
  const { data: profile, error: profileError } = await client
    .from('profiles')
    .select('id')
    .eq('email', email)
    .maybeSingle();

  if (profileError) throw new Error(profileError.message);
  if (!profile) throw new Error(`No se encontró ningún usuario con el correo ${email}`);

  // 2. Obtener el usuario autenticado que invita
  const {
    data: { user: currentUser },
  } = await client.auth.getUser();
  if (!currentUser) throw new Error('Usuario no autenticado.');

  // 3. Insertar la membresía
  const { data: member, error: memberError } = await client
    .from('contract_members')
    .insert({
      contract_id: contractId,
      user_id: profile.id,
      role,
      invited_by: currentUser.id,
    })
    .select()
    .single();

  if (memberError) throw new Error(memberError.message);
  return member as ContractMember;
}

export async function removeContractMember(
  memberId: string,
  client: SupabaseClient,
): Promise<void> {
  const { error } = await client.from('contract_members').delete().eq('id', memberId);
  if (error) throw new Error(error.message);
}
