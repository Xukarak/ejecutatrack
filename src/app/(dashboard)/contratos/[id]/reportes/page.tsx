'use client';

import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import {
  ArrowLeft,
  CircleDollarSign,
  Download,
  PiggyBank,
  TrendingDown,
  TrendingUp,
} from 'lucide-react';
import { Callout, Kpi, PageIntro } from '@/components/ui/primitives';
import { useSupabaseBrowser } from '@/hooks/useSupabaseBrowser';
import { getReportData, ReportData } from '@/services/reports';
import { computeContractMetrics, computeCostsByCategory } from '@/lib/reportMetrics';
import {
  valorTotalItem,
  valorTotalPresupuesto,
  pesoPorcentual,
  avancePorcentaje,
} from '@/lib/finance';
import { CostCategory, ContractItem, PaymentCutStatus } from '@/types/schema';

const COST_CATEGORY_LABEL: Record<CostCategory, string> = {
  materiales: 'Materiales',
  mano_obra: 'Mano de Obra',
  equipos: 'Equipos',
  transporte: 'Transporte',
  seguridad_social: 'Seguridad Social',
  administrativos: 'Administrativos',
  otros: 'Otros',
};

const CUT_STATUS_LABEL: Record<PaymentCutStatus, string> = {
  pendiente: 'Pendiente',
  aprobado: 'Aprobado',
  pagado: 'Pagado',
  rechazado: 'Rechazado',
};

const formatCurrency = (val: number) =>
  new Intl.NumberFormat('es-CO', {
    style: 'currency',
    currency: 'COP',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(val);

export default function ReportesPage() {
  const { id } = useParams() as { id: string };
  const supabase = useSupabaseBrowser();

  const [reportData, setReportData] = useState<ReportData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [generating, setGenerating] = useState(false);

  const loadData = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await getReportData(id, supabase);
      setReportData(data);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al cargar los datos del reporte.');
    } finally {
      setLoading(false);
    }
  }, [id, supabase]);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    loadData();
  }, [loadData]);

  // Mismo wiring de métricas que el Dashboard (src/lib/reportMetrics.ts) — nunca deben divergir.
  const metrics = useMemo(() => {
    if (!reportData) return null;
    return computeContractMetrics(
      reportData.items,
      reportData.reports,
      reportData.costs,
      reportData.taxSettings,
      reportData.deductions,
    );
  }, [reportData]);

  const costsByCategory = useMemo(
    () => (reportData ? computeCostsByCategory(reportData.costs) : []),
    [reportData],
  );

  // Presupuesto agrupado por capítulos (mismo criterio que la pantalla de Presupuesto).
  const groupedItems = useMemo(() => {
    const items = reportData?.items ?? [];
    return items.reduce<Record<string, ContractItem[]>>((acc, item) => {
      const ch = item.chapter || 'General';
      (acc[ch] ||= []).push(item);
      return acc;
    }, {});
  }, [reportData]);
  const chapters = Object.keys(groupedItems);
  const vtpDecimal = useMemo(
    () =>
      valorTotalPresupuesto(
        (reportData?.items ?? []).map((i) => ({
          cantidad: i.quantity,
          valorUnitario: i.unit_value,
        })),
      ),
    [reportData],
  );

  const accumulatedByItem = useMemo(() => {
    const map: Record<string, number> = {};
    for (const r of reportData?.reports ?? []) {
      map[r.item_id] = (map[r.item_id] || 0) + r.quantity;
    }
    return map;
  }, [reportData]);

  const getSubName = (subId: string) =>
    reportData?.subcontractors.find((s) => s.id === subId)?.name ?? '—';
  const getItemLabel = (itemId: string) => {
    const item = reportData?.items.find((i) => i.id === itemId);
    return item ? `${item.code} — ${item.description}` : '—';
  };

  const handleDownload = async () => {
    if (!reportData || !metrics) return;
    setGenerating(true);
    setError(null);
    try {
      const [{ pdf }, { ReportDocument }] = await Promise.all([
        import('@react-pdf/renderer'),
        import('@/components/reports/ReportDocument'),
      ]);
      const blob = await pdf(
        <ReportDocument data={reportData} metrics={metrics} costsByCategory={costsByCategory} />,
      ).toBlob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `reporte-${reportData.contract.code || reportData.contract.id}.pdf`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : 'Error al generar el PDF.');
    } finally {
      setGenerating(false);
    }
  };

  const isEmpty =
    reportData !== null &&
    reportData.items.length === 0 &&
    reportData.costs.length === 0 &&
    reportData.reports.length === 0;

  return (
    <div className="mx-auto flex w-full max-w-6xl flex-col px-6 py-8">
      <Link
        href="/"
        className="mb-6 flex items-center gap-1.5 text-xs text-muted transition-colors hover:text-primary"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Volver a Contratos
      </Link>

      <div className="mb-6">
        <PageIntro
          chip="Informe ejecutivo"
          title="Reportes"
          description={`${reportData?.contract.name ?? 'Contrato'} · Vista previa del estado técnico-financiero, lista para exportar a PDF.`}
          meta={
            reportData && (
              <button
                onClick={handleDownload}
                disabled={generating}
                className="flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-semibold text-primary-foreground shadow-md transition-all hover:bg-primary-hover disabled:cursor-not-allowed disabled:opacity-50"
              >
                <Download className="h-4 w-4" aria-hidden="true" />
                {generating ? 'Generando…' : 'Descargar PDF'}
              </button>
            )
          }
        />
      </div>

      {error && (
        <div className="mb-6 rounded-lg border border-red-500/20 bg-status-suspendido-bg p-4 text-sm text-status-suspendido-text">
          {error}
        </div>
      )}

      {loading ? (
        <div className="grid grid-cols-1 gap-6 md:grid-cols-4 animate-pulse">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl border border-border bg-surface" />
          ))}
        </div>
      ) : (
        reportData &&
        metrics && (
          <div className="flex flex-col gap-8">
            {isEmpty && (
              <Callout tone="warn" title="Contrato sin datos aún" icon={CircleDollarSign}>
                Este contrato aún no tiene ítems de presupuesto, avance físico ni costos
                registrados. El reporte se puede generar igual, con los indicadores en cero.
              </Callout>
            )}

            {/* KPIs principales */}
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 md:grid-cols-4">
              <Kpi
                icon={CircleDollarSign}
                label="Presupuesto Base (VTP)"
                value={formatCurrency(metrics.vtp)}
                helper="Valor acumulado de ítems pactados"
              />
              <Kpi
                icon={TrendingUp}
                label="Valor Ejecutado (VEF)"
                value={formatCurrency(metrics.vef)}
                helper="Avance en obra medido a valor unitario"
              />
              <Kpi
                icon={TrendingDown}
                label="Costo Real (CRA)"
                value={formatCurrency(metrics.cra)}
                helper="Total de egresos registrados a la fecha"
                tone="warning"
              />
              <Kpi
                icon={PiggyBank}
                label="Utilidad Neta Estimada"
                value={formatCurrency(metrics.utilidadNeta)}
                helper={`Margen de rentabilidad: ${metrics.margen.toFixed(2)}%`}
                tone={metrics.utilidadNeta >= 0 ? 'positive' : 'danger'}
              />
            </div>

            {/* Presupuesto por capítulos */}
            <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
              <h2 className="mb-4 border-b border-border pb-4 text-base font-semibold">
                Presupuesto por capítulos
              </h2>
              {reportData.items.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-subtle">
                  Este contrato aún no tiene ítems de presupuesto.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-muted">
                    <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Descripción</th>
                        <th className="px-4 py-3">Unidad</th>
                        <th className="px-4 py-3 text-right">Cantidad</th>
                        <th className="px-4 py-3 text-right">Valor Unitario</th>
                        <th className="px-4 py-3 text-right">Total</th>
                        <th className="px-4 py-3 text-right">Peso %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {chapters.map((ch) => (
                        <React.Fragment key={ch}>
                          <tr className="bg-surface-hover">
                            <td
                              colSpan={7}
                              className="px-4 py-2 text-xs font-semibold uppercase tracking-wider text-muted"
                            >
                              {ch}
                            </td>
                          </tr>
                          {groupedItems[ch].map((item) => {
                            const total = valorTotalItem(item.quantity, item.unit_value);
                            return (
                              <tr key={item.id} className="hover:bg-surface-hover">
                                <td className="px-4 py-3 font-semibold text-foreground">
                                  {item.code}
                                </td>
                                <td
                                  className="max-w-xs truncate px-4 py-3"
                                  title={item.description}
                                >
                                  {item.description}
                                </td>
                                <td className="px-4 py-3">{item.unit}</td>
                                <td className="px-4 py-3 text-right">
                                  {item.quantity.toLocaleString('es-CO')}
                                </td>
                                <td className="px-4 py-3 text-right">
                                  {formatCurrency(item.unit_value)}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-foreground">
                                  {formatCurrency(total.toNumber())}
                                </td>
                                <td className="px-4 py-3 text-right font-semibold text-primary">
                                  {pesoPorcentual(total, vtpDecimal).toFixed(2)}%
                                </td>
                              </tr>
                            );
                          })}
                        </React.Fragment>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Avance físico por ítem */}
            <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
              <h2 className="mb-4 border-b border-border pb-4 text-base font-semibold">
                Avance físico por ítem
              </h2>
              {reportData.items.filter((i) => (accumulatedByItem[i.id] || 0) > 0).length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-subtle">
                  No hay avance físico registrado.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-muted">
                    <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Código</th>
                        <th className="px-4 py-3">Descripción</th>
                        <th className="px-4 py-3 text-right">Cant. Contratada</th>
                        <th className="px-4 py-3 text-right">Cant. Ejecutada</th>
                        <th className="px-4 py-3 text-right">Avance %</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {reportData.items
                        .filter((i) => (accumulatedByItem[i.id] || 0) > 0)
                        .map((item) => {
                          const ejecutada = accumulatedByItem[item.id] || 0;
                          return (
                            <tr key={item.id} className="hover:bg-surface-hover">
                              <td className="px-4 py-3 font-semibold text-foreground">
                                {item.code}
                              </td>
                              <td className="max-w-xs truncate px-4 py-3" title={item.description}>
                                {item.description}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {item.quantity.toLocaleString('es-CO')}
                              </td>
                              <td className="px-4 py-3 text-right">
                                {ejecutada.toLocaleString('es-CO')}
                              </td>
                              <td className="px-4 py-3 text-right font-semibold text-primary">
                                {avancePorcentaje(ejecutada, item.quantity).toFixed(2)}%
                              </td>
                            </tr>
                          );
                        })}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Costos por categoría */}
            <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
              <h2 className="mb-4 border-b border-border pb-4 text-base font-semibold">
                Costos por categoría
              </h2>
              {costsByCategory.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-subtle">
                  No hay egresos registrados.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-muted">
                    <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Categoría</th>
                        <th className="px-4 py-3 text-right">Total</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {costsByCategory.map((c) => (
                        <tr key={c.category} className="hover:bg-surface-hover">
                          <td className="px-4 py-3 font-semibold text-foreground">
                            {COST_CATEGORY_LABEL[c.category]}
                          </td>
                          <td className="px-4 py-3 text-right">{formatCurrency(c.value)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Cortes de subcontratistas */}
            <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
              <h2 className="mb-4 border-b border-border pb-4 text-base font-semibold">
                Cortes de subcontratistas
              </h2>
              {reportData.paymentCuts.length === 0 ? (
                <div className="rounded-xl border border-dashed border-border py-8 text-center text-sm text-subtle">
                  No hay cortes de cobro registrados.
                </div>
              ) : (
                <div className="overflow-x-auto">
                  <table className="w-full text-left text-sm text-muted">
                    <thead className="border-b border-border bg-surface-hover text-xs font-semibold uppercase tracking-wider">
                      <tr>
                        <th className="px-4 py-3">Subcontratista</th>
                        <th className="px-4 py-3">Ítem</th>
                        <th className="px-4 py-3 text-right">Cantidad</th>
                        <th className="px-4 py-3 text-right">Valor</th>
                        <th className="px-4 py-3 text-center">S.S.</th>
                        <th className="px-4 py-3">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border">
                      {reportData.paymentCuts.map((cut) => (
                        <tr key={cut.id} className="hover:bg-surface-hover">
                          <td className="px-4 py-3 font-semibold text-foreground">
                            {getSubName(cut.subcontractor_id)}
                          </td>
                          <td
                            className="max-w-[220px] truncate px-4 py-3"
                            title={getItemLabel(cut.item_id)}
                          >
                            {getItemLabel(cut.item_id)}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {cut.quantity_claimed.toLocaleString('es-CO')}
                          </td>
                          <td className="px-4 py-3 text-right">
                            {formatCurrency(cut.value_to_pay)}
                          </td>
                          <td className="px-4 py-3 text-center">
                            {cut.social_security_verified ? 'Sí' : 'No'}
                          </td>
                          <td className="px-4 py-3">{CUT_STATUS_LABEL[cut.status]}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </section>

            {/* Impuestos y deducciones */}
            <section className="rounded-xl border border-border bg-surface p-6 shadow-lg">
              <h2 className="mb-4 border-b border-border pb-4 text-base font-semibold">
                Impuestos y deducciones
              </h2>
              <div className="space-y-3 text-sm">
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted">Utilidad AIU (Base Imponible)</span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(metrics.uaiu)}
                  </span>
                </div>
                <div className="flex justify-between border-b border-border pb-2">
                  <span className="text-muted">IVA sobre Utilidad ({metrics.ivaPct}%)</span>
                  <span className="font-semibold text-foreground">
                    {formatCurrency(metrics.iva)}
                  </span>
                </div>
                {reportData.deductions.length === 0 ? (
                  <span className="italic text-subtle">No hay deducciones configuradas.</span>
                ) : (
                  metrics.deduccionesDetalle.map((d, index) => (
                    <div key={index} className="flex justify-between">
                      <span className="text-muted">{d.name}</span>
                      <span className="font-semibold text-foreground">
                        {formatCurrency(d.monto.toNumber())}
                      </span>
                    </div>
                  ))
                )}
              </div>
            </section>
          </div>
        )
      )}
    </div>
  );
}
