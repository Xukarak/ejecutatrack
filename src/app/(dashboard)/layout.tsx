import { createClient } from '@/utils/supabase/server';
import { getCurrentProfile } from '@/services/auth';
import AppShell from '@/components/layout/AppShell';

export default async function DashboardLayout({ children }: { children: React.ReactNode }) {
  const supabase = await createClient();
  const profile = await getCurrentProfile(supabase);

  return <AppShell profile={profile}>{children}</AppShell>;
}
