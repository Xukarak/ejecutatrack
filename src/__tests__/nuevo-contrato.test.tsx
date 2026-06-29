import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';

vi.mock('next/navigation', () => ({
  useRouter: () => ({ push: vi.fn(), refresh: vi.fn() }),
}));

const createContractMock = vi.fn();
vi.mock('@/services/contracts', () => ({
  createContract: (...args: unknown[]) => createContractMock(...args),
}));

// Navbar (incluido en la página) usa estos servicios; los aislamos.
vi.mock('@/services/auth', () => ({
  getCurrentProfile: vi.fn(async () => null),
  logout: vi.fn(async () => {}),
}));

import NuevoContratoPage from '@/app/(dashboard)/contratos/nuevo/page';

describe('NuevoContratoPage (componente)', () => {
  beforeEach(() => createContractMock.mockReset());
  afterEach(() => cleanup());

  const fillValid = () => {
    fireEvent.change(screen.getByPlaceholderText(/Placa Huella Sector 2/i), {
      target: { value: 'Obra X' },
    });
    fireEvent.change(screen.getByPlaceholderText(/LP-001-2026/i), { target: { value: 'C-1' } });
    fireEvent.change(screen.getByPlaceholderText(/Alcaldía Municipal/i), {
      target: { value: 'Alcaldía' },
    });
    fireEvent.change(screen.getByPlaceholderText('500000000'), { target: { value: '1000' } });
    fireEvent.change(screen.getByLabelText(/Fecha de Inicio/i), {
      target: { value: '2026-03-01' },
    });
    fireEvent.change(screen.getByLabelText(/Terminación/i), { target: { value: '2026-02-01' } });
  };

  it('rechaza fecha de terminación anterior a la de inicio', async () => {
    render(<NuevoContratoPage />);
    fillValid(); // fin (feb) < inicio (mar)
    fireEvent.click(screen.getByRole('button', { name: /Guardar Contrato/i }));
    expect(await screen.findByText(/no puede ser anterior/i)).toBeTruthy();
    expect(createContractMock).not.toHaveBeenCalled();
  });

  it('rechaza un valor inicial negativo', async () => {
    render(<NuevoContratoPage />);
    fireEvent.change(screen.getByPlaceholderText(/Placa Huella Sector 2/i), {
      target: { value: 'Obra X' },
    });
    fireEvent.change(screen.getByPlaceholderText(/LP-001-2026/i), { target: { value: 'C-1' } });
    fireEvent.change(screen.getByPlaceholderText(/Alcaldía Municipal/i), {
      target: { value: 'Alcaldía' },
    });
    fireEvent.change(screen.getByPlaceholderText('500000000'), { target: { value: '-5' } });
    fireEvent.change(screen.getByLabelText(/Fecha de Inicio/i), {
      target: { value: '2026-01-01' },
    });
    fireEvent.change(screen.getByLabelText(/Terminación/i), { target: { value: '2026-02-01' } });

    fireEvent.click(screen.getByRole('button', { name: /Guardar Contrato/i }));
    expect(await screen.findByText(/cantidad positiva/i)).toBeTruthy();
    expect(createContractMock).not.toHaveBeenCalled();
  });
});
