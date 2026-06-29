'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, useParams } from 'next/navigation';
import Link from 'next/link';
import Navbar from '@/components/layout/Navbar';
import {
  getContractById,
  getContractMembers,
  inviteContractMember,
  removeContractMember,
} from '@/services/contracts';
import { getCurrentUser } from '@/services/auth';
import {
  getTaxSettings,
  updateTaxSettings,
  getContractDeductions,
  saveContractDeductions,
} from '@/services/taxes';
import {
  Contract,
  ContractDeduction,
  DeductionBase,
  ContractMember,
  UserRole,
} from '@/types/schema';

type DeductionInput = Omit<ContractDeduction, 'id' | 'contract_id' | 'created_at'> & {
  tempId: string;
};

export default function ConfiguracionContratoPage() {
  const router = useRouter();
  const { id } = useParams() as { id: string };

  const [contract, setContract] = useState<Contract | null>(null);

  // Estados AIU / IVA
  const [ivaPct, setIvaPct] = useState('19.00');
  const [adminPct, setAdminPct] = useState('0.00');
  const [imprevistosPct, setImprevistosPct] = useState('0.00');
  const [utilidadPct, setUtilidadPct] = useState('0.00');

  // Estados de Deducciones de Lista
  const [deductions, setDeductions] = useState<DeductionInput[]>([]);

  // Estados de Colaboradores / Miembros
  const [members, setMembers] = useState<ContractMember[]>([]);
  const [isDirector, setIsDirector] = useState(false);
  const [currentUserId, setCurrentUserId] = useState<string | null>(null);

  // Estados de Formulario de Invitación
  const [inviteEmail, setInviteEmail] = useState('');
  const [inviteRole, setInviteRole] = useState<UserRole>('residente');
  const [inviteLoading, setInviteLoading] = useState(false);

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState(false);

  useEffect(() => {
    async function loadData() {
      try {
        const c = await getContractById(id);
        if (!c) {
          setError('El contrato solicitado no existe.');
          setLoading(false);
          return;
        }
        setContract(c);

        // Cargar AIU / IVA
        const taxes = await getTaxSettings(id);
        if (taxes) {
          setIvaPct(taxes.iva_pct.toString());
          setAdminPct(taxes.aiu_administracion_pct.toString());
          setImprevistosPct(taxes.aiu_imprevistos_pct.toString());
          setUtilidadPct(taxes.aiu_utilidad_pct.toString());
        }

        // Cargar Deducciones Variables
        const list = await getContractDeductions(id);
        setDeductions(
          list.map((d) => ({
            name: d.name,
            percentage: d.percentage,
            base: d.base,
            tempId: d.id,
          })),
        );

        // Cargar Colaboradores / Miembros
        const membersList = await getContractMembers(id);
        setMembers(membersList);

        // Identificar usuario actual y su rol en el contrato
        const user = await getCurrentUser();
        if (user) {
          setCurrentUserId(user.id);
          const currentMember = membersList.find((m) => m.user_id === user.id);
          setIsDirector(currentMember?.role === 'director');
        }
      } catch (err: unknown) {
        setError(
          err instanceof Error
            ? err.message
            : 'Error al cargar los datos financieros del contrato.',
        );
      } finally {
        setLoading(false);
      }
    }
    loadData();
  }, [id]);

  const handleAddDeduction = () => {
    const newDeduction: DeductionInput = {
      tempId: Math.random().toString(36).substr(2, 9),
      name: '',
      percentage: 0,
      base: 'valor_ejecutado',
    };
    setDeductions([...deductions, newDeduction]);
  };

  const handleRemoveDeduction = (tempId: string) => {
    setDeductions(deductions.filter((d) => d.tempId !== tempId));
  };

  const handleInviteMember = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!inviteEmail.trim()) return;
    setInviteLoading(true);
    setError(null);
    try {
      await inviteContractMember(id, inviteEmail, inviteRole);
      const list = await getContractMembers(id);
      setMembers(list);
      setInviteEmail('');
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al invitar al colaborador.');
    } finally {
      setInviteLoading(false);
    }
  };

  const handleRemoveMember = async (memberId: string) => {
    if (!window.confirm('¿Estás seguro de que deseas revocar el acceso a este colaborador?'))
      return;
    setError(null);
    try {
      await removeContractMember(memberId);
      const list = await getContractMembers(id);
      setMembers(list);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al remover al colaborador.');
    }
  };

  const handleDeductionChange = (
    tempId: string,
    field: keyof DeductionInput,
    value: string | number,
  ) => {
    setDeductions(
      deductions.map((d) => {
        if (d.tempId === tempId) {
          return { ...d, [field]: value };
        }
        return d;
      }),
    );
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setError(null);
    setSuccess(false);

    // Validaciones
    const iva = parseFloat(ivaPct);
    const admin = parseFloat(adminPct);
    const imp = parseFloat(imprevistosPct);
    const ut = parseFloat(utilidadPct);

    if (
      isNaN(iva) ||
      iva < 0 ||
      iva > 100 ||
      isNaN(admin) ||
      admin < 0 ||
      admin > 100 ||
      isNaN(imp) ||
      imp < 0 ||
      imp > 100 ||
      isNaN(ut) ||
      ut < 0 ||
      ut > 100
    ) {
      setError('Por favor, ingresa porcentajes válidos entre 0% y 100% para la sección AIU.');
      setSaving(false);
      return;
    }

    // Validar deducciones de la lista
    for (const d of deductions) {
      if (!d.name.trim()) {
        setError('Todas las deducciones deben poseer un nombre descriptivo.');
        setSaving(false);
        return;
      }
      const val = parseFloat(d.percentage.toString());
      if (isNaN(val) || val < 0 || val > 100) {
        setError(`El porcentaje para ${d.name} debe estar entre 0% y 100%.`);
        setSaving(false);
        return;
      }
    }

    try {
      // 1. Guardar configuraciones AIU e IVA
      await updateTaxSettings({
        contract_id: id,
        iva_pct: iva,
        aiu_administracion_pct: admin,
        aiu_imprevistos_pct: imp,
        aiu_utilidad_pct: ut,
      });

      // 2. Guardar deducciones dinámicas
      const cleanedDeductions = deductions.map((d) => ({
        name: d.name,
        percentage: parseFloat(d.percentage.toString()),
        base: d.base,
      }));
      await saveContractDeductions(id, cleanedDeductions);

      setSuccess(true);
      window.scrollTo({ top: 0, behavior: 'smooth' });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar los cambios financieros.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-h-screen bg-background text-white flex flex-col">
      <Navbar />

      <main className="flex-1 max-w-5xl w-full mx-auto px-6 py-8 flex flex-col">
        {/* Enlace para volver */}
        <Link
          href="/"
          className="text-xs text-neutral-400 hover:text-primary mb-6 flex items-center gap-1.5 transition-colors"
        >
          <svg
            xmlns="http://www.w3.org/2000/svg"
            fill="none"
            viewBox="0 0 24 24"
            strokeWidth="2"
            stroke="currentColor"
            className="w-3.5 h-3.5"
          >
            <path
              strokeLinecap="round"
              strokeLinejoin="round"
              d="M10.5 19.5L3 12m0 0l7.5-7.5M3 12h18"
            />
          </svg>
          Volver a Contratos
        </Link>

        {/* Cabecera */}
        {contract && (
          <div className="mb-8">
            <h1 className="text-2xl font-bold">{contract.name}</h1>
            <p className="text-sm text-neutral-400 mt-1">
              Configuración técnica-financiera, porcentajes de AIU y deducciones de ley
            </p>
          </div>
        )}

        {/* Mensaje de Éxito */}
        {success && (
          <div className="mb-6 p-4 rounded-lg bg-status-ejecucion-bg border border-primary/20 text-status-ejecucion-text text-sm flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2.5"
              stroke="currentColor"
              className="w-5 h-5"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M9 12.75L11.25 15 15 9.75M21 12a9 9 0 11-18 0 9 9 0 0118 0z"
              />
            </svg>
            Configuración financiera actualizada exitosamente.
          </div>
        )}

        {/* Mensaje de Error */}
        {error && (
          <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
            {error}
          </div>
        )}

        {loading ? (
          <div className="bg-surface border border-neutral-800 rounded-xl p-8 h-80 animate-pulse" />
        ) : (
          <form onSubmit={handleSubmit} className="flex flex-col gap-8">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 items-start">
              {/* Bloque AIU e IVA (1/3 columnas) */}
              <div className="bg-surface border border-neutral-800 rounded-xl p-6 flex flex-col gap-5 shadow-lg lg:col-span-1">
                <h2 className="text-base font-semibold text-white border-b border-neutral-800 pb-3 flex items-center gap-2">
                  Porcentajes AIU / IVA
                </h2>

                {/* Administración */}
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-2">
                    Administración (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-3 py-2 outline-none w-full transition-all duration-200 text-sm disabled:opacity-50"
                    value={adminPct}
                    onChange={(e) => setAdminPct(e.target.value)}
                    disabled={saving || !isDirector}
                  />
                </div>

                {/* Imprevistos */}
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-2">
                    Imprevistos (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-3 py-2 outline-none w-full transition-all duration-200 text-sm disabled:opacity-50"
                    value={imprevistosPct}
                    onChange={(e) => setImprevistosPct(e.target.value)}
                    disabled={saving || !isDirector}
                  />
                </div>

                {/* Utilidad */}
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-2">
                    Utilidad (%)
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-3 py-2 outline-none w-full transition-all duration-200 text-sm disabled:opacity-50"
                    value={utilidadPct}
                    onChange={(e) => setUtilidadPct(e.target.value)}
                    disabled={saving || !isDirector}
                  />
                </div>

                {/* IVA */}
                <div>
                  <label className="block text-xs font-medium text-neutral-300 mb-2">
                    IVA (%) <span className="text-neutral-500">(Sobre Utilidad AIU)</span>
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    min="0"
                    max="100"
                    required
                    className="bg-neutral-900 border border-neutral-800 focus:border-primary focus:ring-1 focus:ring-primary text-white rounded-lg px-3 py-2 outline-none w-full transition-all duration-200 text-sm disabled:opacity-50"
                    value={ivaPct}
                    onChange={(e) => setIvaPct(e.target.value)}
                    disabled={saving || !isDirector}
                  />
                </div>
              </div>

              {/* Bloque Deducciones de Lista (2/3 columnas) */}
              <div className="bg-surface border border-neutral-800 rounded-xl p-6 flex flex-col gap-5 shadow-lg lg:col-span-2">
                <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
                  <h2 className="text-base font-semibold text-white">
                    Deducciones Variables (Lista)
                  </h2>
                  <button
                    type="button"
                    onClick={handleAddDeduction}
                    disabled={saving || !isDirector}
                    className="text-xs text-primary border border-primary/20 hover:border-primary bg-primary/5 hover:bg-primary/10 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-semibold disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    + Agregar Deducción
                  </button>
                </div>

                {deductions.length === 0 ? (
                  <div className="py-8 text-center text-sm text-neutral-500 border border-dashed border-neutral-800 rounded-xl bg-neutral-950/20">
                    No has configurado deducciones variables para este contrato.
                    {isDirector && (
                      <>
                        <br />
                        Puedes agregar estampillas, retenciones, etc. haciendo clic en el botón
                        superior.
                      </>
                    )}
                  </div>
                ) : (
                  <div className="flex flex-col gap-4">
                    {deductions.map((d) => (
                      <div
                        key={d.tempId}
                        className="flex flex-col md:flex-row md:items-center gap-3 bg-neutral-950/40 p-4 border border-neutral-850 rounded-xl relative"
                      >
                        {/* Nombre */}
                        <div className="flex-1">
                          <label className="block text-[10px] text-neutral-500 font-medium mb-1 uppercase tracking-wider">
                            Concepto
                          </label>
                          <input
                            type="text"
                            required
                            placeholder="Ej: Retención en la fuente"
                            className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-1.5 outline-none w-full text-sm disabled:opacity-50"
                            value={d.name}
                            onChange={(e) =>
                              handleDeductionChange(d.tempId, 'name', e.target.value)
                            }
                            disabled={saving || !isDirector}
                          />
                        </div>

                        {/* Porcentaje */}
                        <div className="w-full md:w-28">
                          <label className="block text-[10px] text-neutral-500 font-medium mb-1 uppercase tracking-wider">
                            Porcentaje (%)
                          </label>
                          <input
                            type="number"
                            step="0.01"
                            min="0"
                            max="100"
                            required
                            placeholder="2.5"
                            className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-1.5 outline-none w-full text-sm disabled:opacity-50"
                            value={d.percentage}
                            onChange={(e) =>
                              handleDeductionChange(d.tempId, 'percentage', e.target.value)
                            }
                            disabled={saving || !isDirector}
                          />
                        </div>

                        {/* Base de cálculo */}
                        <div className="w-full md:w-44">
                          <label className="block text-[10px] text-neutral-500 font-medium mb-1 uppercase tracking-wider">
                            Base de Cálculo
                          </label>
                          <select
                            className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-1.5 outline-none w-full text-sm disabled:opacity-50"
                            value={d.base}
                            onChange={(e) =>
                              handleDeductionChange(
                                d.tempId,
                                'base',
                                e.target.value as DeductionBase,
                              )
                            }
                            disabled={saving || !isDirector}
                          >
                            <option value="valor_ejecutado">Valor Ejecutado</option>
                            <option value="utilidad">Utilidad AIU</option>
                          </select>
                        </div>

                        {/* Botón Eliminar */}
                        <button
                          type="button"
                          onClick={() => handleRemoveDeduction(d.tempId)}
                          disabled={saving || !isDirector}
                          className="mt-3 md:mt-4 text-red-500 hover:text-red-400 hover:bg-red-500/10 p-1.5 rounded-lg transition-all cursor-pointer self-end md:self-auto border border-transparent hover:border-red-500/20 disabled:opacity-30 disabled:cursor-not-allowed"
                          title="Eliminar deducción"
                        >
                          <svg
                            xmlns="http://www.w3.org/2000/svg"
                            fill="none"
                            viewBox="0 0 24 24"
                            strokeWidth="2"
                            stroke="currentColor"
                            className="w-4 h-4"
                          >
                            <path
                              strokeLinecap="round"
                              strokeLinejoin="round"
                              d="M14.74 9l-.346 9m-4.788 0L9.26 9m9.968-3.21c.342.052.682.107 1.022.166m-1.022-.165L18.16 19.673a2.25 2.25 0 01-2.244 2.077H8.084a2.25 2.25 0 01-2.244-2.077L4.772 5.79m14.456 0a48.108 48.108 0 00-3.478-.397m-12 .562c.34-.059.68-.114 1.022-.165m0 0a48.11 48.11 0 013.478-.397m7.5 0v-.916c0-1.18-.91-2.164-2.09-2.201a51.964 51.964 0 00-3.32 0c-1.18.037-2.09 1.022-2.09 2.201v.916m7.5 0a48.667 48.667 0 00-7.5 0"
                            />
                          </svg>
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>

            {/* Acciones */}
            <div className="flex items-center justify-end gap-4 mt-2 border-t border-neutral-850 pt-6">
              <button
                type="button"
                onClick={() => router.push('/')}
                className="bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-5 py-2.5 rounded-lg transition-all text-sm cursor-pointer border border-neutral-700 disabled:opacity-50"
                disabled={saving}
              >
                {isDirector ? 'Cancelar' : 'Volver'}
              </button>

              {isDirector && (
                <button
                  type="submit"
                  disabled={saving}
                  className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all text-sm cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed shadow-lg"
                >
                  {saving ? (
                    'Guardando...'
                  ) : (
                    <>
                      <svg
                        xmlns="http://www.w3.org/2000/svg"
                        fill="none"
                        viewBox="0 0 24 24"
                        strokeWidth="2.5"
                        stroke="currentColor"
                        className="w-4 h-4"
                      >
                        <path
                          strokeLinecap="round"
                          strokeLinejoin="round"
                          d="M4.5 12.75l6 6 9-13.5"
                        />
                      </svg>
                      Guardar Configuración
                    </>
                  )}
                </button>
              )}
            </div>
          </form>
        )}

        {/* Panel de Colaboradores (Membresía) */}
        <div className="mt-12 bg-surface border border-neutral-800 rounded-xl p-6 shadow-lg">
          <h2 className="text-base font-semibold text-white border-b border-neutral-800 pb-3 mb-6 flex items-center gap-2">
            <svg
              xmlns="http://www.w3.org/2000/svg"
              fill="none"
              viewBox="0 0 24 24"
              strokeWidth="2"
              stroke="currentColor"
              className="w-4 h-4 text-primary"
            >
              <path
                strokeLinecap="round"
                strokeLinejoin="round"
                d="M15 19.128a9.38 9.38 0 002.625.372 9.337 9.337 0 004.121-.952 4.125 4.125 0 00-7.533-2.493M15 19.128v-.003c0-1.113-.285-2.16-.786-3.07M15 19.128v.106A12.318 12.318 0 018.624 21c-2.331 0-4.512-.645-6.374-1.766l-.001-.109a6.375 6.375 0 0111.964-3.07M12 6.375a3.375 3.375 0 11-6.75 0 3.375 3.375 0 016.75 0zm8.25 2.25a2.625 2.625 0 11-5.25 0 2.625 2.625 0 015.25 0z"
              />
            </svg>
            Gestión de Colaboradores
          </h2>

          {/* Listado de Miembros */}
          <div className="overflow-x-auto rounded-lg border border-neutral-800 bg-neutral-950/20">
            <table className="w-full text-sm text-left text-neutral-450">
              <thead className="text-xs uppercase bg-neutral-900/60 text-neutral-400 border-b border-neutral-800 font-semibold tracking-wider">
                <tr>
                  <th scope="col" className="px-6 py-3.5">
                    ID del Miembro
                  </th>
                  <th scope="col" className="px-6 py-3.5">
                    Rol
                  </th>
                  <th scope="col" className="px-6 py-3.5 text-right">
                    Acciones
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-neutral-800/50">
                {members.map((member) => (
                  <tr key={member.id} className="hover:bg-neutral-900/20 transition-colors">
                    <td className="px-6 py-4 text-white font-medium">
                      <div className="flex flex-col gap-0.5">
                        <span>{member.user_id}</span>
                        {member.user_id === currentUserId && (
                          <span className="text-[10px] text-primary font-bold">(Tú)</span>
                        )}
                      </div>
                    </td>
                    <td className="px-6 py-4 capitalize text-neutral-300 font-medium">
                      {member.role}
                    </td>
                    <td className="px-6 py-4 text-right">
                      {isDirector && member.user_id !== currentUserId && (
                        <button
                          onClick={() => handleRemoveMember(member.id)}
                          className="text-xs text-red-500 hover:text-red-400 bg-red-500/5 hover:bg-red-500/10 border border-red-500/10 hover:border-red-500/30 px-2.5 py-1.5 rounded-lg transition-all cursor-pointer font-semibold"
                        >
                          Revocar Acceso
                        </button>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          {/* Formulario de Invitación (Solo Directores) */}
          {isDirector && (
            <form
              onSubmit={handleInviteMember}
              className="mt-8 pt-6 border-t border-neutral-800 flex flex-col md:flex-row md:items-end gap-4 bg-neutral-950/40 p-5 rounded-xl border border-neutral-850"
            >
              <div className="flex-1">
                <h3 className="text-sm font-semibold text-white mb-1">Invitar nuevo colaborador</h3>
                <p className="text-xs text-neutral-400 mb-4">
                  El colaborador ya debe tener una cuenta registrada con este correo en la app.
                </p>

                <div className="flex flex-col md:flex-row gap-4">
                  <div className="flex-1">
                    <label
                      htmlFor="inviteEmail"
                      className="block text-xs font-medium text-neutral-300 mb-1.5"
                    >
                      Correo Electrónico *
                    </label>
                    <input
                      id="inviteEmail"
                      type="email"
                      required
                      placeholder="residente@constructora.com"
                      className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white placeholder-neutral-500 rounded-lg px-3 py-2 outline-none w-full text-sm"
                      value={inviteEmail}
                      onChange={(e) => setInviteEmail(e.target.value)}
                      disabled={inviteLoading}
                    />
                  </div>
                  <div className="w-full md:w-48">
                    <label
                      htmlFor="inviteRole"
                      className="block text-xs font-medium text-neutral-300 mb-1.5"
                    >
                      Rol asignado
                    </label>
                    <select
                      id="inviteRole"
                      className="bg-neutral-900 border border-neutral-800 focus:border-primary text-white rounded-lg px-3 py-2 outline-none w-full text-sm"
                      value={inviteRole}
                      onChange={(e) => setInviteRole(e.target.value as UserRole)}
                      disabled={inviteLoading}
                    >
                      <option value="residente">Ingeniero Residente</option>
                      <option value="interventor">Interventor</option>
                      <option value="contratista">Contratista</option>
                    </select>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={inviteLoading || !inviteEmail}
                className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-4 py-2 rounded-lg flex items-center justify-center gap-1.5 transition-all text-sm cursor-pointer disabled:opacity-50 h-10 w-full md:w-auto shrink-0 shadow-lg"
              >
                {inviteLoading ? 'Invitando...' : 'Invitar'}
              </button>
            </form>
          )}
        </div>
      </main>
    </div>
  );
}
