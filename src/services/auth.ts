import { createClient } from '@/utils/supabase/client';
import { Profile, UserRole } from '@/types/schema';

const defaultClient = createClient();

export async function login(email: string, password: string, client = defaultClient) {
  const { data, error } = await client.auth.signInWithPassword({
    email,
    password,
  });
  if (error) throw new Error(error.message);
  return data;
}

export async function registro(
  email: string,
  password: string,
  fullName: string,
  role: UserRole = 'director',
  client = defaultClient,
) {
  // 1. Registro de usuario en Supabase Auth
  const { data, error } = await client.auth.signUp({
    email,
    password,
    options: {
      data: {
        full_name: fullName,
        role: role,
      },
    },
  });

  if (error) throw new Error(error.message);
  if (!data.user) throw new Error('No se pudo crear el usuario.');

  return data;
}

export async function logout(client = defaultClient) {
  const { error } = await client.auth.signOut();
  if (error) throw new Error(error.message);
}

export async function getCurrentUser(client = defaultClient) {
  const {
    data: { user },
  } = await client.auth.getUser();
  return user;
}

export async function getCurrentProfile(client = defaultClient): Promise<Profile | null> {
  const user = await getCurrentUser(client);
  if (!user) return null;

  const { data, error } = await client.from('profiles').select('*').eq('id', user.id).single();

  if (error) {
    console.error('Error al obtener el perfil:', error.message);
    return null;
  }

  return data as Profile;
}
