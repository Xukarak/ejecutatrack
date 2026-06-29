'use client';

import { useState } from 'react';
import type { SupabaseClient } from '@supabase/supabase-js';
import { createClient } from '@/utils/supabase/client';

/**
 * Devuelve una única instancia del cliente de Supabase para navegador,
 * memorizada por componente. Úsalo en componentes de cliente e inyéctalo
 * en los servicios (que ahora reciben el cliente como parámetro).
 */
export function useSupabaseBrowser(): SupabaseClient {
  const [client] = useState(() => createClient());
  return client;
}
