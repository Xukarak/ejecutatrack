import { describe, it, expect } from 'vitest';
import {
  getContracts,
  createContract,
  updateContract,
  inviteContractMember,
} from '@/services/contracts';
import { createMockClient } from '@/test/mock-supabase';

const baseContract = {
  name: 'Placa Huella',
  code: 'LP-001',
  client: 'Alcaldía',
  initial_value: 500000,
  start_date: '2026-01-01',
  end_date: '2026-06-01',
  status: 'planificacion' as const,
  location: null,
  observations: null,
};

describe('services/contracts', () => {
  it('getContracts devuelve la lista', async () => {
    const m = createMockClient({ results: [{ data: [{ id: 'c1' }], error: null }] });
    const list = await getContracts(m.client);
    expect(list).toEqual([{ id: 'c1' }]);
  });

  it('getContracts lanza error si Supabase falla', async () => {
    const m = createMockClient({ results: [{ data: null, error: { message: 'boom' } }] });
    await expect(getContracts(m.client)).rejects.toThrow('boom');
  });

  it('createContract inyecta user_id del usuario autenticado', async () => {
    const m = createMockClient({
      authUser: { id: 'user-99' },
      results: [{ data: { id: 'c1', ...baseContract }, error: null }],
    });
    const result = await createContract(baseContract, m.client);
    expect(result).toMatchObject({ id: 'c1' });
    expect((m.inserts[0] as { user_id: string }).user_id).toBe('user-99');
  });

  it('createContract lanza error si no hay usuario autenticado', async () => {
    const m = createMockClient({ authUser: null });
    await expect(createContract(baseContract, m.client)).rejects.toThrow('no autenticado');
  });

  it('updateContract envía los cambios y devuelve el contrato', async () => {
    const m = createMockClient({ results: [{ data: { id: 'c1', name: 'Nuevo' }, error: null }] });
    const result = await updateContract('c1', { name: 'Nuevo' }, m.client);
    expect(result).toMatchObject({ name: 'Nuevo' });
    expect(m.ops).toContain('update');
  });

  it('inviteContractMember lanza error si el correo no tiene cuenta', async () => {
    const m = createMockClient({ results: [{ data: null, error: null }] });
    await expect(inviteContractMember('c1', 'nadie@x.com', 'residente', m.client)).rejects.toThrow(
      /No se encontró/,
    );
  });

  it('inviteContractMember crea la membresía si el usuario existe', async () => {
    const m = createMockClient({
      authUser: { id: 'director-1' },
      results: [
        { data: { id: 'profile-2' }, error: null }, // búsqueda por email
        { data: { id: 'member-1', role: 'residente' }, error: null }, // insert membresía
      ],
    });
    const member = await inviteContractMember('c1', 'res@x.com', 'residente', m.client);
    expect(member).toMatchObject({ id: 'member-1' });
    const payload = m.inserts[0] as { user_id: string; invited_by: string };
    expect(payload.user_id).toBe('profile-2');
    expect(payload.invited_by).toBe('director-1');
  });
});
