'use client';

import React, { useEffect, useState, useCallback, useMemo } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getContractById } from '@/services/contracts';
import { getItems } from '@/services/items';
import { getCostRecords } from '@/services/costs';
import { getTaxSettings, getContractDeductions } from '@/services/taxes';
import { getProgressReports } from '@/services/progress';
import {
  Contract,
  ContractItem,
  CostRecord,
  TaxSettings,
  ContractDeduction,
  ProgressReport,
  CostCategory,
} from '@/types/schema';
import {
  calcularUAIU,
  calcularIVA,
  calcularDeducciones,
  calcularUtilidadNeta,
  calcularKPIsBase,
  suma,
} from '@/lib/finance';
import { Decimal } from 'decimal.js';

export default function DashboardContratoPage() {
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [contract, setContract] = useState<Contract | null>(null);
  const [items, setItems] = useState<ContractItem[]>([]);
  const [costs, setCosts] = useState<CostRecord[]>([]);
  const [taxSettings, setTaxSettings] = useState<TaxSettings | null>(null);
  const [deductions, setDeductions] = useState<ContractDeduction[]>([]);
  const [reports, setReports] = useState<ProgressReport[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Estados de hover de los gráficos
  const [hoveredBar, setHoveredBar] = useState<string | null>(null);
  const [hoveredSlice, setHoveredSlice] = useState<{
    index: number;
    category: string;
    value: number;
    pct: number;
  } | null>(null);

  const loadData = useCallback(async () => {
    try {
      const [c, itemsList, costsList, taxesObj, deductionsList, reportsList] = await Promise.all([
        getContractById(id, supabase),
        getItems(id, supabase),
        getCostRecords(id, supabase),
        getTaxSettings(id, supabase),
        getContractDeductions(id, supabase),
        getProgressReports(id, supabase),
      ]);

      if (!c) {
        setError('El contrato solicitado no existe.');
        setLoading(false);
        return;
      }

      setContract(c);
      setItems(itemsList);
      setCosts(costsList);
      setTaxSettings(taxesObj);
      setDeductions(deductionsList);
      setReports(reportsList);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del dashboard.');
    } finally {
      setLoading(false);
    }
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  // Cálculos matemáticos con precisión decimal (finance.ts — ARCHITECTURE.md §1.1)
  const financialMetrics = useMemo(() => {
    // Cantidad ejecutada acumulada por ítem (a partir de los reportes de avance)
    const accumulatedByItem: Record<string, number> = {};
    for (const r of reports) {
      accumulatedByItem[r.item_id] = (accumulatedByItem[r.item_id] || 0) + r.quantity;
    }

    const {
      vtp: vtpDec,
      vef: vefDec,
      cra: craDec,
    } = calcularKPIsBase(
      items.map((i) => ({ id: i.id, cantidadContratada: i.quantity, valorUnitario: i.unit_value })),
      accumulatedByItem,
      costs.map((c) => c.value),
    );
    const vtp = vtpDec.toNumber();
    const vef = vefDec.toNumber();
    const cra = craDec.toNumber();

    // AIU & IVA
    const uaiuPct = taxSettings?.aiu_utilidad_pct ?? 0;
    const ivaPct = taxSettings?.iva_pct ?? 0;

    const uaiu = calcularUAIU(vef, uaiuPct).toNumber();
    const iva = calcularIVA(uaiu, ivaPct).toNumber();

    // Deducciones variables
    const formattedDeductions = deductions.map((d) => ({
      name: d.name,
      percentage: d.percentage,
      base: d.base,
    }));
    const dedCalc = calcularDeducciones(vef, uaiu, formattedDeductions);
    const totalDeducciones = dedCalc.total.toNumber();

    // Utilidad & Margen
    const utilRes = calcularUtilidadNeta(vef, cra, iva, totalDeducciones);

    return {
      vtp,
      vef,
      cra,
      uaiu,
      iva,
      ivaPct, // porcentaje realmente usado en el cálculo (fuente única para mostrar en UI)
      totalDeducciones,
      utilidadBruta: utilRes.bruta.toNumber(),
      utilidadNeta: utilRes.neta.toNumber(),
      margen: utilRes.margen.toNumber(),
      deduccionesDetalle: dedCalc.detalle,
    };
  }, [items, reports, costs, taxSettings, deductions]);

  // Totalizar costos por categoría (precisión decimal)
  const costsByCategory = useMemo(() => {
    const categoryKeys: CostCategory[] = [
      'materiales',
      'mano_obra',
      'equipos',
      'transporte',
      'seguridad_social',
      'administrativos',
      'otros',
    ];
    const totals: Record<CostCategory, Decimal> = Object.fromEntries(
      categoryKeys.map((k) => [k, new Decimal(0)]),
    ) as Record<CostCategory, Decimal>;

    for (const c of costs) {
      const key = totals[c.category] !== undefined ? c.category : 'otros';
      totals[key] = totals[key].plus(c.value);
    }

    return categoryKeys
      .map((category) => ({ category, value: totals[category].toNumber() }))
      .filter((c) => c.value > 0);
  }, [costs]);

  // Margen Semáforo Color (badge con punto de color, consistente con el resto de la app)
  const semaphore = useMemo(() => {
    const m = financialMetrics.margen;
    if (m >= 10) {
      return {
        bg: 'bg-status-ejecucion-bg border-primary/30',
        text: 'text-status-ejecucion-text',
        dot: 'bg-status-ejecucion-text',
        label: 'Saludable',
      };
    } else if (m >= 0) {
      return {
        bg: 'bg-status-alerta-bg border-status-alerta-text/30',
        text: 'text-status-alerta-text',
        dot: 'bg-status-alerta-text',
        label: 'Alerta',
      };
    } else {
      return {
        bg: 'bg-status-suspendido-bg border-status-suspendido-text/30',
        text: 'text-status-suspendido-text',
        dot: 'bg-status-suspendido-text',
        label: 'Pérdida',
      };
    }
  }, [financialMetrics.margen]);

  const formatCurrency = (val: number) => {
    return new Intl.NumberFormat('es-CO', {
      style: 'currency',
      currency: 'COP',
      minimumFractionDigits: 0,
      maximumFractionDigits: 0,
    }).format(val);
  };

  const getCategoryLabel = (cat: string) => {
    const labels: Record<string, string> = {
      materiales: 'Materiales',
      mano_obra: 'Mano de Obra',
      equipos: 'Equipos',
      transporte: 'Transporte',
      seguridad_social: 'Seguridad Social',
      administrativos: 'Administrativos',
      otros: 'Otros',
    };
    return labels[cat] || cat;
  };

  // Ecuaciones y configuraciones para el Donut Chart SVG
  const pieSlices = useMemo(() => {
    const total = suma(costsByCategory.map((c) => c.value)).toNumber();
    if (total === 0) return [];

    let accumulatedAngle = -90; // Empezar arriba
    const colors = [
      '#d4ff70', // primary
      '#60a5fa', // blue
      '#f87171', // red
      '#fbbf24', // amber
      '#c084fc', // purple
      '#2dd4bf', // teal
      '#fb7185', // rose
    ];

    return costsByCategory.map((c, index) => {
      const pct = (c.value / total) * 100;
      const angle = (c.value / total) * 360;
      const startAngle = accumulatedAngle;
      const endAngle = accumulatedAngle + angle;
      accumulatedAngle = endAngle;

      // Calcular puntos del arco SVG
      const rad = Math.PI / 180;
      const radius = 80;
      const cx = 120;
      const cy = 120;

      const x1 = cx + radius * Math.cos(startAngle * rad);
      const y1 = cy + radius * Math.sin(startAngle * rad);
      const x2 = cx + radius * Math.cos(endAngle * rad);
      const y2 = cy + radius * Math.sin(endAngle * rad);

      const largeArc = angle > 180 ? 1 : 0;

      const pathData = `
        M ${cx} ${cy}
        L ${x1} ${y1}
        A ${radius} ${radius} 0 ${largeArc} 1 ${x2} ${y2}
        Z
      `;

      return {
        category: c.category,
        value: c.value,
        pct,
        pathData,
        color: colors[index % colors.length],
      };
    });
  }, [costsByCategory]);

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-8">
      {/* Enlace para volver */}
      <Link
        href="/"
        className="text-xs text-muted hover:text-primary mb-6 flex items-center gap-1.5 transition-colors"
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
        <div className="mb-8 border-b border-border pb-6 flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold">{contract.name}</h1>
            <p className="text-sm text-muted mt-1">Dashboard de diagnóstico técnico-financiero</p>
          </div>

          {/* Semáforo Margen */}
          {!loading && (
            <div
              className={`px-4 py-2 border rounded-xl flex items-center gap-2 text-xs font-semibold ${semaphore.bg} ${semaphore.text}`}
            >
              <span
                className={`h-2 w-2 rounded-full flex-none ${semaphore.dot}`}
                aria-hidden="true"
              />
              <span>
                Margen de Rentabilidad: {financialMetrics.margen.toFixed(2)}% ({semaphore.label})
              </span>
            </div>
          )}
        </div>
      )}

      {error && (
        <div className="mb-6 p-4 rounded-lg bg-status-suspendido-bg border border-red-500/20 text-status-suspendido-text text-sm">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-4 gap-6 mb-8 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 bg-surface rounded-xl border border-border" />
          ))}
        </div>
      ) : (
        <>
          {/* Tarjetas KPI Principales */}
          <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-4 gap-6 mb-8">
            <div className="bg-surface border border-border p-5 rounded-xl shadow-lg relative overflow-hidden group">
              <span className="text-[10px] text-subtle uppercase tracking-wider block font-semibold">
                Presupuesto Base (VTP)
              </span>
              <span className="text-xl font-bold text-foreground block mt-1.5">
                {formatCurrency(financialMetrics.vtp)}
              </span>
              <p className="text-[10px] text-muted mt-2">Valor acumulado de ítems pactados</p>
            </div>

            <div className="bg-surface border border-border p-5 rounded-xl shadow-lg relative overflow-hidden group">
              <span className="text-[10px] text-subtle uppercase tracking-wider block font-semibold text-primary">
                Valor Ejecutado Físico (VEF)
              </span>
              <span className="text-xl font-bold text-foreground block mt-1.5">
                {formatCurrency(financialMetrics.vef)}
              </span>
              <p className="text-[10px] text-muted mt-2">Avance en obra medido a valor unitario</p>
            </div>

            <div className="bg-surface border border-border p-5 rounded-xl shadow-lg relative overflow-hidden group">
              <span className="text-[10px] text-subtle uppercase tracking-wider block font-semibold text-status-suspendido-text">
                Costo Real Acumulado (CRA)
              </span>
              <span className="text-xl font-bold text-foreground block mt-1.5">
                {formatCurrency(financialMetrics.cra)}
              </span>
              <p className="text-[10px] text-muted mt-2">Total de egresos registrados a la fecha</p>
            </div>

            <div className="bg-surface border border-border p-5 rounded-xl shadow-lg relative overflow-hidden group">
              <span className="text-[10px] text-subtle uppercase tracking-wider block font-semibold">
                Utilidad Neta Estimada
              </span>
              <span className="text-xl font-bold text-foreground block mt-1.5">
                {formatCurrency(financialMetrics.utilidadNeta)}
              </span>
              <p className="text-[10px] text-muted mt-2">Bruta menos impuestos y deducciones</p>
            </div>
          </div>

          {/* Gráficos e Impuestos */}
          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8 mb-8">
            {/* Gráfico 1: Comparativo de Presupuestos (Barras) */}
            <div className="bg-surface border border-border rounded-xl p-6 shadow-lg flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-1">
                  Comparación de Presupuesto
                </h3>
                <p className="text-xs text-subtle mb-6">
                  Presupuesto inicial vs Ejecutado real vs Costos
                </p>
              </div>

              <div className="relative h-64 flex items-end justify-center gap-12 pb-4">
                {/* VTP Bar */}
                <div className="flex flex-col items-center gap-3 w-16">
                  <div
                    className="w-full bg-surface-hover hover:bg-surface-hover rounded-t-lg transition-all duration-200 cursor-pointer relative"
                    style={{
                      height: `${(financialMetrics.vtp / Math.max(financialMetrics.vtp, financialMetrics.vef, financialMetrics.cra || 1)) * 160}px`,
                      minHeight: '8px',
                    }}
                    onMouseEnter={() => setHoveredBar('vtp')}
                    onMouseLeave={() => setHoveredBar(null)}
                  />
                  <span className="text-[10px] text-muted uppercase font-semibold">Base (VTP)</span>
                </div>

                {/* VEF Bar */}
                <div className="flex flex-col items-center gap-3 w-16">
                  <div
                    className="w-full bg-primary/20 border border-primary/30 hover:bg-primary/30 rounded-t-lg transition-all duration-200 cursor-pointer relative"
                    style={{
                      height: `${(financialMetrics.vef / Math.max(financialMetrics.vtp, financialMetrics.vef, financialMetrics.cra || 1)) * 160}px`,
                      minHeight: '8px',
                    }}
                    onMouseEnter={() => setHoveredBar('vef')}
                    onMouseLeave={() => setHoveredBar(null)}
                  />
                  <span className="text-[10px] text-primary uppercase font-semibold">
                    Ejec (VEF)
                  </span>
                </div>

                {/* CRA Bar */}
                <div className="flex flex-col items-center gap-3 w-16">
                  <div
                    className="w-full bg-red-500/10 border border-red-500/20 hover:bg-red-500/20 rounded-t-lg transition-all duration-200 cursor-pointer relative"
                    style={{
                      height: `${(financialMetrics.cra / Math.max(financialMetrics.vtp, financialMetrics.vef, financialMetrics.cra || 1)) * 160}px`,
                      minHeight: '8px',
                    }}
                    onMouseEnter={() => setHoveredBar('cra')}
                    onMouseLeave={() => setHoveredBar(null)}
                  />
                  <span className="text-[10px] text-status-suspendido-text uppercase font-semibold">
                    Real (CRA)
                  </span>
                </div>

                {/* Tooltip de Barras */}
                {hoveredBar && (
                  <div className="absolute top-0 bg-input border border-border p-2.5 rounded-lg text-xs z-10 select-none shadow-xl animate-fade-in text-center">
                    <span className="text-muted block uppercase text-[9px] font-bold">
                      {hoveredBar === 'vtp'
                        ? 'Presupuesto Base'
                        : hoveredBar === 'vef'
                          ? 'Valor Ejecutado'
                          : 'Costo Real Acumulado'}
                    </span>
                    <span className="font-bold text-foreground block mt-0.5">
                      {formatCurrency(
                        hoveredBar === 'vtp'
                          ? financialMetrics.vtp
                          : hoveredBar === 'vef'
                            ? financialMetrics.vef
                            : financialMetrics.cra,
                      )}
                    </span>
                  </div>
                )}
              </div>
            </div>

            {/* Gráfico 2: Distribución de Costos por Categorías (Pastel/Donut) */}
            <div className="bg-surface border border-border rounded-xl p-6 shadow-lg flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-1">
                  Distribución de Egresos
                </h3>
                <p className="text-xs text-subtle mb-4">Costos reales clasificados por tipo</p>
              </div>

              {costsByCategory.length === 0 ? (
                <div className="h-64 flex items-center justify-center text-xs text-subtle">
                  No hay egresos registrados para graficar.
                </div>
              ) : (
                <div className="flex flex-col sm:flex-row items-center gap-6 justify-center">
                  <div className="relative w-48 h-48">
                    <svg width="240" height="240" viewBox="0 0 240 240" className="w-full h-full">
                      {pieSlices.map((slice, index) => (
                        <path
                          key={index}
                          d={slice.pathData}
                          fill={slice.color}
                          opacity={hoveredSlice && hoveredSlice.index !== index ? 0.4 : 0.9}
                          className="cursor-pointer transition-all duration-150 hover:opacity-100"
                          onMouseEnter={() => {
                            setHoveredSlice({
                              index,
                              category: slice.category,
                              value: slice.value,
                              pct: slice.pct,
                            });
                          }}
                          onMouseLeave={() => setHoveredSlice(null)}
                        />
                      ))}
                      {/* Centro hueco para Donut */}
                      <circle cx="120" cy="120" r="50" fill="#18191b" />
                    </svg>

                    {/* Leyenda central en el hueco */}
                    <div className="absolute inset-0 flex flex-col items-center justify-center text-center pointer-events-none select-none">
                      {hoveredSlice ? (
                        <>
                          <span className="text-[9px] text-muted uppercase font-bold tracking-wider">
                            {getCategoryLabel(hoveredSlice.category)}
                          </span>
                          <span className="text-sm font-bold text-foreground mt-0.5">
                            {hoveredSlice.pct.toFixed(1)}%
                          </span>
                        </>
                      ) : (
                        <>
                          <span className="text-[8px] text-subtle uppercase font-bold tracking-wider">
                            Categorías
                          </span>
                          <span className="text-[10px] text-muted font-semibold mt-0.5">
                            {costsByCategory.length} Tipos
                          </span>
                        </>
                      )}
                    </div>
                  </div>

                  {/* Listado lateral simple */}
                  <div className="flex flex-col gap-2">
                    {pieSlices.map((slice, index) => (
                      <div key={index} className="flex items-center gap-2 text-xs text-muted">
                        <span
                          className="h-2 w-2 rounded-full flex-none"
                          style={{ backgroundColor: slice.color }}
                        />
                        <span className="truncate max-w-28">
                          {getCategoryLabel(slice.category)}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Módulo 3: Impuestos y Retenciones */}
            <div className="bg-surface border border-border rounded-xl p-6 shadow-lg flex flex-col justify-between">
              <div>
                <h3 className="text-sm font-semibold text-foreground mb-1">
                  Impuestos y Retenciones
                </h3>
                <p className="text-xs text-subtle mb-6">
                  Detalle tributario aplicado sobre el avance
                </p>
              </div>

              <div className="space-y-4 text-xs">
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted">Utilidad AIU (Base Imponible)</span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(financialMetrics.uaiu)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted">
                    IVA sobre Utilidad ({financialMetrics.ivaPct}%)
                  </span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(financialMetrics.iva)}
                  </span>
                </div>

                <div className="pt-2">
                  <span className="text-[10px] text-subtle uppercase tracking-wider block font-bold mb-2">
                    Deducciones Variables
                  </span>
                  {deductions.length === 0 ? (
                    <span className="text-subtle italic">No hay deducciones configuradas.</span>
                  ) : (
                    <div className="space-y-2 max-h-24 overflow-y-auto pr-1">
                      {financialMetrics.deduccionesDetalle.map((d, index) => (
                        <div key={index} className="flex justify-between">
                          <span className="text-muted">{d.name}</span>
                          <span className="font-semibold text-foreground">
                            {formatCurrency(d.monto.toNumber())}
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
