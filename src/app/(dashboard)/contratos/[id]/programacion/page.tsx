'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractById, getContractMembers } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getScheduleEntries, saveScheduleEntries } from '@/services/schedule';
import { getCurrentUser } from '@/services/auth';
import { curvaAcumulada, type CurvaEntrada } from '@/lib/finance';
import { Contract, ContractItem, ScheduleEntry } from '@/types/schema';
import AvanceTab from '@/components/programacion/AvanceTab';
import ComparacionTab from '@/components/programacion/ComparacionTab';

interface PeriodMonth {
  yearMonth: string; // Ej: '2026-06'
  start: string; // Ej: '2026-06-01'
  end: string; // Ej: '2026-06-30'
  label: string; // Ej: 'Jun 2026'
}

export default function ProgramacionContratoPage() {
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [contract, setContract] = useState<Contract | null>(null);
  const [items, setItems] = useState<ContractItem[]>([]);
  const [canEdit, setCanEdit] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [success, setSuccess] = useState<string | null>(null);

  // Sección activa: Planeado · Avance real · Comparación
  const [section, setSection] = useState<'planeado' | 'avance' | 'comparacion'>('planeado');

  // Sub-pestaña dentro de Planeado: 'cronograma' o 'curvas'
  const [activeTab, setActiveTab] = useState<'cronograma' | 'curvas'>('cronograma');

  // Estado local para los inputs de la grilla: Record<itemId_yearMonth, string>
  const [gridValues, setGridValues] = useState<Record<string, string>>({});

  // Estado de tooltip interactivo de la Curva S
  const [hoveredPoint, setHoveredPoint] = useState<{
    index: number;
    x: number;
    y: number;
    label: string;
    value: number;
  } | null>(null);

  // 1. Generar la lista de periodos mensuales en base a start_date y end_date del contrato
  const monthsInterval = useMemo<PeriodMonth[]>(() => {
    if (!contract?.start_date || !contract?.end_date) return [];

    const start = new Date(contract.start_date + 'T00:00:00');
    const end = new Date(contract.end_date + 'T00:00:00');
    const list: PeriodMonth[] = [];

    const current = new Date(start.getFullYear(), start.getMonth(), 1);
    const targetEnd = new Date(end.getFullYear(), end.getMonth(), 1);

    const monthNames = [
      'Ene',
      'Feb',
      'Mar',
      'Abr',
      'May',
      'Jun',
      'Jul',
      'Ago',
      'Sep',
      'Oct',
      'Nov',
      'Dic',
    ];

    while (current <= targetEnd) {
      const y = current.getFullYear();
      const m = current.getMonth();

      // Formatear yearMonth
      const yearMonthStr = `${y}-${String(m + 1).padStart(2, '0')}`;

      // Obtener último día del mes
      const lastDay = new Date(y, m + 1, 0).getDate();
      const startStr = `${y}-${String(m + 1).padStart(2, '0')}-01`;
      const endStr = `${y}-${String(m + 1).padStart(2, '0')}-${String(lastDay).padStart(2, '0')}`;

      list.push({
        yearMonth: yearMonthStr,
        start: startStr,
        end: endStr,
        label: `${monthNames[m]} ${y}`,
      });

      // Mover al siguiente mes
      current.setMonth(current.getMonth() + 1);
    }

    return list;
  }, [contract]);

  const loadData = useCallback(async () => {
    try {
      const c = await getContractById(id, supabase);
      if (!c) {
        setError('El contrato solicitado no existe.');
        setLoading(false);
        return;
      }
      setContract(c);

      const itemsList = await getItems(id, supabase);
      setItems(itemsList);

      const scheduleList = await getScheduleEntries(id, supabase);

      // Poblar el estado local de la grilla
      const initialGrid: Record<string, string> = {};
      for (const entry of scheduleList) {
        // Encontrar yearMonth mapeando la fecha period_start
        const dateObj = new Date(entry.period_start + 'T00:00:00');
        const yearMonthKey = `${dateObj.getFullYear()}-${String(dateObj.getMonth() + 1).padStart(2, '0')}`;
        initialGrid[`${entry.item_id}_${yearMonthKey}`] = entry.planned_quantity.toString();
      }
      setGridValues(initialGrid);

      // Validar permisos
      const members = await getContractMembers(id, supabase);
      const user = await getCurrentUser(supabase);
      if (user) {
        const membership = members.find((m) => m.user_id === user.id);
        setCanEdit(membership?.role === 'director' || membership?.role === 'residente');
      }
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del cronograma.');
    } finally {
      setLoading(false);
    }
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  const handleGridChange = (itemId: string, yearMonth: string, value: string) => {
    setGridValues((prev) => ({
      ...prev,
      [`${itemId}_${yearMonth}`]: value,
    }));
  };

  const handleSave = async () => {
    setSaving(true);
    setError(null);
    setSuccess(null);

    // Formatear payload de schedule_entries
    const payload: Omit<ScheduleEntry, 'id' | 'created_at'>[] = [];

    try {
      for (const item of items) {
        for (const period of monthsInterval) {
          const valStr = gridValues[`${item.id}_${period.yearMonth}`];
          if (valStr && valStr.trim() !== '') {
            const plannedQty = parseFloat(valStr);
            if (isNaN(plannedQty) || plannedQty < 0) {
              throw new Error(
                `La cantidad planificada para el ítem ${item.code} en ${period.label} debe ser un número positivo.`,
              );
            }
            if (plannedQty > 0) {
              payload.push({
                item_id: item.id,
                period_start: period.start,
                period_end: period.end,
                planned_quantity: plannedQty,
              });
            }
          }
        }
      }

      await saveScheduleEntries(id, payload, supabase);
      setSuccess('Cronograma guardado exitosamente.');
      loadData();
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al guardar la programación.');
    } finally {
      setSaving(false);
    }
  };

  // 2. Calcular datos de la Curva S Planeada
  const curveData = useMemo(() => {
    if (monthsInterval.length === 0 || items.length === 0) return [];

    // Construir las entradas de la grilla para el helper de finanzas (precisión decimal)
    const entradas: CurvaEntrada[] = [];
    for (const item of items) {
      for (const period of monthsInterval) {
        const valStr = gridValues[`${item.id}_${period.yearMonth}`];
        const qty = valStr ? parseFloat(valStr) : 0;
        if (!isNaN(qty) && qty > 0) {
          entradas.push({ itemId: item.id, periodo: period.yearMonth, cantidad: qty });
        }
      }
    }

    const curva = curvaAcumulada(
      items.map((i) => ({ id: i.id, cantidadContratada: i.quantity, valorUnitario: i.unit_value })),
      monthsInterval.map((p) => p.yearMonth),
      entradas,
    );
    if (curva.length === 0) return [];

    // Punto inicial + puntos por periodo (con etiqueta legible)
    const points = [{ label: 'Inicio', percentage: 0, accumulated: 0 }];
    curva.forEach((pt, idx) => {
      points.push({
        label: monthsInterval[idx].label,
        percentage: pt.porcentaje.toNumber(),
        accumulated: pt.acumulado.toNumber(),
      });
    });

    return points;
  }, [monthsInterval, items, gridValues]);

  // Ecuaciones de Dibujo SVG para la Curva S
  const svgWidth = 720;
  const svgHeight = 320;
  const paddingX = 60;
  const paddingY = 40;

  const pointsCoordinates = useMemo(() => {
    if (curveData.length === 0) return [];

    const graphWidth = svgWidth - paddingX * 2;
    const graphHeight = svgHeight - paddingY * 2;

    return curveData.map((d, index) => {
      const x = paddingX + (index / (curveData.length - 1)) * graphWidth;
      // Invertir Y (SVG tiene el 0 arriba, nosotros abajo)
      const y = svgHeight - paddingY - (d.percentage / 100) * graphHeight;
      return { x, y, label: d.label, percentage: d.percentage };
    });
  }, [curveData]);

  // Generar trazado path d="..."
  const linePathD = useMemo(() => {
    if (pointsCoordinates.length === 0) return '';
    return pointsCoordinates.reduce((acc, curr, index) => {
      return index === 0 ? `M ${curr.x} ${curr.y}` : `${acc} L ${curr.x} ${curr.y}`;
    }, '');
  }, [pointsCoordinates]);

  // Generar trazado área sombreada d="..."
  const areaPathD = useMemo(() => {
    if (pointsCoordinates.length === 0) return '';
    const first = pointsCoordinates[0];
    const last = pointsCoordinates[pointsCoordinates.length - 1];
    return `${linePathD} L ${last.x} ${svgHeight - paddingY} L ${first.x} ${svgHeight - paddingY} Z`;
  }, [pointsCoordinates, linePathD]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-8">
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
            Programación y avance contractual (Curva S planeada)
          </p>
        </div>
      )}

      {/* Pestañas de sección: Planeado · Avance real · Comparación */}
      <div className="flex border-b border-neutral-800 mb-8 gap-6">
        <button
          onClick={() => setSection('planeado')}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            section === 'planeado'
              ? 'border-primary text-primary'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
        >
          Planeado
        </button>
        <button
          onClick={() => setSection('avance')}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            section === 'avance'
              ? 'border-primary text-primary'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
        >
          Avance real
        </button>
        <button
          onClick={() => setSection('comparacion')}
          className={`pb-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
            section === 'comparacion'
              ? 'border-primary text-primary'
              : 'border-transparent text-neutral-400 hover:text-white'
          }`}
        >
          Comparación
        </button>
      </div>

      {section === 'avance' && <AvanceTab contractId={id} />}
      {section === 'comparacion' && <ComparacionTab contractId={id} />}

      {section === 'planeado' && (
        <>
          {/* Sub-pestañas de Planeado */}
          <div className="flex border-b border-neutral-800 mb-8 gap-4">
            <button
              onClick={() => {
                setActiveTab('cronograma');
                setHoveredPoint(null);
              }}
              className={`pb-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
                activeTab === 'cronograma'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Cronograma Planeado
            </button>
            <button
              onClick={() => setActiveTab('curvas')}
              className={`pb-3 text-sm font-semibold transition-all border-b-2 cursor-pointer ${
                activeTab === 'curvas'
                  ? 'border-primary text-primary'
                  : 'border-transparent text-neutral-400 hover:text-white'
              }`}
            >
              Curva S Planeada
            </button>
          </div>

          {/* Notificaciones */}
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
              {success}
            </div>
          )}

          {error && (
            <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
              {error}
            </div>
          )}

          {loading ? (
            <div className="bg-surface border border-neutral-800 rounded-xl p-8 h-80 animate-pulse" />
          ) : activeTab === 'cronograma' ? (
            /* VISTA 1: CRONOGRAMA */
            <div className="flex flex-col gap-6">
              <div className="bg-surface border border-neutral-800 rounded-xl p-6 shadow-lg overflow-x-auto">
                <h2 className="text-base font-semibold text-white border-b border-neutral-800 pb-3 mb-6">
                  Distribución Mensual del Presupuesto
                </h2>

                {items.length === 0 ? (
                  <div className="py-8 text-center text-sm text-neutral-500">
                    Primero debes registrar ítems en la pestaña de presupuesto de este contrato.
                  </div>
                ) : (
                  <table className="w-full text-sm text-left text-neutral-400 min-w-[700px]">
                    <thead className="text-xs uppercase bg-neutral-900/60 text-neutral-400 border-b border-neutral-800 font-semibold tracking-wider">
                      <tr>
                        <th scope="col" className="px-4 py-3.5 w-24">
                          Código
                        </th>
                        <th scope="col" className="px-4 py-3.5 w-60">
                          Descripción
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-right w-28">
                          Cant. Contractual
                        </th>
                        <th scope="col" className="px-4 py-3.5 text-center w-20">
                          Unidad
                        </th>
                        {monthsInterval.map((period) => (
                          <th
                            key={period.yearMonth}
                            scope="col"
                            className="px-4 py-3.5 text-center w-28 whitespace-nowrap"
                          >
                            {period.label}
                          </th>
                        ))}
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-neutral-800/50">
                      {items.map((item) => {
                        // Calcular la suma programada localmente
                        let programmedSum = 0;
                        for (const period of monthsInterval) {
                          const val = gridValues[`${item.id}_${period.yearMonth}`];
                          if (val) programmedSum += parseFloat(val) || 0;
                        }
                        const isExceeded = programmedSum > item.quantity;

                        return (
                          <tr key={item.id} className="hover:bg-neutral-900/10 transition-colors">
                            <td className="px-4 py-4 font-semibold text-white">{item.code}</td>
                            <td
                              className="px-4 py-4 text-neutral-300 max-w-xs truncate"
                              title={item.description}
                            >
                              {item.description}
                            </td>
                            <td className="px-4 py-4 text-right font-medium">
                              {item.quantity.toLocaleString('es-CO')}
                            </td>
                            <td className="px-4 py-4 text-center">{item.unit}</td>
                            {monthsInterval.map((period) => {
                              const val = gridValues[`${item.id}_${period.yearMonth}`] || '';
                              return (
                                <td key={period.yearMonth} className="px-4 py-2">
                                  <input
                                    type="number"
                                    step="0.001"
                                    placeholder="0.00"
                                    className={`bg-neutral-900/60 border rounded-lg px-2 py-1.5 outline-none w-full text-sm text-center focus:ring-1 focus:ring-primary ${
                                      isExceeded
                                        ? 'border-red-500/40 focus:border-red-500'
                                        : 'border-neutral-800 focus:border-primary'
                                    }`}
                                    value={val}
                                    onChange={(e) =>
                                      handleGridChange(item.id, period.yearMonth, e.target.value)
                                    }
                                    disabled={saving || !canEdit}
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                )}
              </div>

              {/* Acciones */}
              {canEdit && items.length > 0 && (
                <div className="flex justify-end gap-4 mt-2 border-t border-neutral-850 pt-6">
                  <button
                    type="button"
                    onClick={loadData}
                    disabled={saving}
                    className="bg-neutral-800 text-neutral-200 hover:bg-neutral-700 font-semibold px-5 py-2.5 rounded-lg transition-all text-sm cursor-pointer border border-neutral-700 disabled:opacity-50"
                  >
                    Descartar cambios
                  </button>

                  <button
                    type="button"
                    onClick={handleSave}
                    disabled={saving}
                    className="bg-primary text-primary-foreground hover:bg-primary-hover font-semibold px-5 py-2.5 rounded-lg flex items-center gap-2 transition-all text-sm cursor-pointer disabled:opacity-50 shadow-lg"
                  >
                    {saving ? 'Guardando...' : 'Guardar Programación'}
                  </button>
                </div>
              )}
            </div>
          ) : (
            /* VISTA 2: CURVA S */
            <div className="bg-surface border border-neutral-800 rounded-xl p-6 shadow-lg flex flex-col items-center">
              <h2 className="text-base font-semibold text-white border-b border-neutral-800 pb-3 w-full mb-6">
                Avance Programado Acumulado (Curva S Planeada)
              </h2>

              {curveData.length <= 1 ? (
                <div className="py-12 text-center text-neutral-500">
                  No hay cantidades programadas en el cronograma para modelar la Curva S.
                </div>
              ) : (
                <div className="relative w-full flex flex-col items-center">
                  {/* Gráfico SVG nativo premium */}
                  <svg
                    width="100%"
                    height={svgHeight}
                    viewBox={`0 0 ${svgWidth} ${svgHeight}`}
                    className="w-full max-w-4xl"
                  >
                    {/* Degradados */}
                    <defs>
                      <linearGradient id="neonGradient" x1="0" y1="0" x2="0" y2="1">
                        <stop offset="0%" stopColor="#d4ff70" stopOpacity="0.4" />
                        <stop offset="100%" stopColor="#d4ff70" stopOpacity="0.0" />
                      </linearGradient>
                    </defs>

                    {/* Líneas horizontales de cuadrícula (25%, 50%, 75%, 100%) */}
                    {[25, 50, 75, 100].map((pct) => {
                      const y = svgHeight - paddingY - (pct / 100) * (svgHeight - paddingY * 2);
                      return (
                        <g key={pct}>
                          <line
                            x1={paddingX}
                            y1={y}
                            x2={svgWidth - paddingX}
                            y2={y}
                            stroke="#262626"
                            strokeDasharray="4 4"
                          />
                          <text
                            x={paddingX - 10}
                            y={y + 4}
                            fill="#6b7280"
                            fontSize="10"
                            textAnchor="end"
                          >
                            {pct}%
                          </text>
                        </g>
                      );
                    })}

                    {/* Eje X Etiquetas de Periodo */}
                    {pointsCoordinates.map((coord, index) => (
                      <text
                        key={index}
                        x={coord.x}
                        y={svgHeight - paddingY + 20}
                        fill="#6b7280"
                        fontSize="10"
                        textAnchor="middle"
                      >
                        {coord.label}
                      </text>
                    ))}

                    {/* Área Sombreada */}
                    <path d={areaPathD} fill="url(#neonGradient)" />

                    {/* Línea S-Curve */}
                    <path
                      d={linePathD}
                      fill="none"
                      stroke="#d4ff70"
                      strokeWidth="3.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />

                    {/* Nodos de vértice interactivos */}
                    {pointsCoordinates.map((coord, index) => (
                      <circle
                        key={index}
                        cx={coord.x}
                        cy={coord.y}
                        r="5"
                        fill="#18191b"
                        stroke="#d4ff70"
                        strokeWidth="2.5"
                        className="cursor-pointer transition-all duration-150 hover:r-7"
                        onMouseEnter={() => {
                          setHoveredPoint({
                            index,
                            x: coord.x,
                            y: coord.y,
                            label: coord.label,
                            value: coord.percentage,
                          });
                        }}
                      />
                    ))}
                  </svg>

                  {/* Tooltip interactivo flotante */}
                  {hoveredPoint && (
                    <div
                      className="absolute bg-surface border border-neutral-850 p-3 rounded-lg shadow-xl text-xs z-10 pointer-events-none flex flex-col gap-1 select-none animate-fade-in"
                      style={{
                        left: `${(hoveredPoint.x / svgWidth) * 100}%`,
                        top: `${(hoveredPoint.y / svgHeight) * 100 - 15}%`,
                        transform: 'translate(-50%, -100%)',
                      }}
                    >
                      <span className="font-semibold text-white">{hoveredPoint.label}</span>
                      <span className="text-primary font-bold">
                        Avance Planeado: {hoveredPoint.value.toFixed(2)}%
                      </span>
                      <span className="text-neutral-500">
                        Acumulado: {formatCurrency(curveData[hoveredPoint.index]?.accumulated || 0)}
                      </span>
                    </div>
                  )}

                  {/* Leyenda */}
                  <div className="flex items-center gap-6 mt-8">
                    <div className="flex items-center gap-2 text-xs text-neutral-400">
                      <span className="h-3 w-8 rounded bg-primary" />
                      Curva S Programada
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}
        </>
      )}
    </div>
  );
}
