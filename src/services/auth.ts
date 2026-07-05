import type { SupabaseClient } from '@supabase/supabase-js';
import { Profile, UserRole } from '@/types/schema';

/**
 * Servicios de autenticación. El cliente de Supabase se inyecta siempre:
 * - En componentes de cliente: `createClient()` de `@/utils/supabase/client` (vía hook `useSupabaseBrowser`).
 * - En Server Components / acciones: `await createClient()` de `@/utils/supabase/server`.
 * Esto permite usar los servicios tanto en navegador como en servidor (SSR) y facilita las pruebas.
 */

export async function login(email: string, password: string, client: SupabaseClient) {
  const { data, error } = await client.auth.signInWithPassword({ email, password });
  if (error) throw new Error(error.message);
  return data;
}

export async function registro(
  email: string,
  password: string,
  fullName: string,
  role: UserRole,
  client: SupabaseClient,
) {
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: { data: { full_name: fullName, role } },
  });

  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('No se pudo crear el usuario.');
  return data;
}

export async function logout(client: SupabaseClient) {
  const { error } = await client.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function getCurrentUser(client: SupabaseClient) {
  const {
    data: { user },
  } = await client.auth.getUser();
  return user;
}

export async function getCurrentProfile(client: SupabaseClient): Promise<Profile | null> {
  const user = await getCurrentUser(client);
  if (!user) return null;

  const { data, error } = await client.from('profiles').select('*').eq('id', user.id).single();

  if (error) {
    console.error('Error al obtener el perfil:', error.message);
    return null;
  }

  return data as Profile;
}

/**
 * Perfiles por id en lote (ej. para resolver nombres de responsables de tareas — Hito 9).
 * `profiles_select` permite a cualquier autenticado leer cualquier perfil (ver migración init).
 */
export async function getProfilesByIds(ids: string[], client: SupabaseClient): Promise<Profile[]> {
  if (ids.length === 0) return [];

  const { data, error } = await client.from('profiles').select('*').in('id', ids);

  if (error) throw new Error(error.message);
  return data as Profile[];
}
