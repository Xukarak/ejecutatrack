import { Document, Page, Text, View, StyleSheet, Font } from '@react-pdf/renderer';
import { ReportData } from '@/services/reports';
import { ContractMetrics, CategoryTotal } from '@/lib/reportMetrics';
import {
  valorTotalItem,
  valorTotalPresupuesto,
  pesoPorcentual,
  avancePorcentaje,
} from '@/lib/finance';
import { CostCategory, PaymentCutStatus, ContractItem } from '@/types/schema';

/**
 * Fuentes estáticas (no variables) de Inter: fontkit/@react-pdf-renderer no embebe
 * correctamente los .woff2 de @fontsource-variable/inter (RangeError al hacer subset de
 * glifos, ver spike previo a esta implementación) — los .woff estáticos sí funcionan.
 */
Font.register({
  family: 'Inter',
  fonts: [
    { src: '/fonts/inter-400.woff', fontWeight: 400 },
    { src: '/fonts/inter-700.woff', fontWeight: 700 },
  ],
});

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

const formatDateTime = (iso: string) =>
  new Date(iso).toLocaleString('es-CO', { dateStyle: 'medium', timeStyle: 'short' });

const styles = StyleSheet.create({
  page: { fontFamily: 'Inter', fontSize: 9, color: '#111827', padding: 32 },
  h1: { fontSize: 16, fontWeight: 700, marginBottom: 2 },
  subtitle: { fontSize: 9, color: '#6b7280', marginBottom: 4 },
  generatedAt: { fontSize: 8, color: '#9ca3af', marginBottom: 14 },
  kpiRow: { flexDirection: 'row', marginBottom: 18 },
  kpiBox: {
    flexGrow: 1,
    flexBasis: 0,
    borderWidth: 1,
    borderColor: '#e5e7eb',
    borderRadius: 4,
    padding: 8,
    marginRight: 8,
  },
  kpiLabel: { fontSize: 7, color: '#6b7280', marginBottom: 4 },
  kpiValue: { fontSize: 12, fontWeight: 700 },
  section: { marginBottom: 16 },
  sectionTitle: {
    fontSize: 11,
    fontWeight: 700,
    marginBottom: 6,
    paddingBottom: 4,
    borderBottomWidth: 1,
    borderBottomColor: '#e5e7eb',
  },
  chapterTitle: { fontSize: 9, fontWeight: 700, marginTop: 8, marginBottom: 3, color: '#374151' },
  thRow: { flexDirection: 'row', backgroundColor: '#f3f4f6' },
  tr: { flexDirection: 'row', borderBottomWidth: 0.5, borderBottomColor: '#e5e7eb' },
  th: { padding: 4, fontSize: 7, fontWeight: 700, color: '#374151' },
  td: { padding: 4, fontSize: 8 },
  empty: { fontSize: 8, color: '#9ca3af', fontStyle: 'italic', padding: 6 },
  taxRow: { flexDirection: 'row', justifyContent: 'space-between', paddingVertical: 3 },
});

interface Column {
  key: string;
  header: string;
  width: string;
  align?: 'left' | 'right' | 'center';
}

function Table({
  columns,
  rows,
  emptyLabel,
}: {
  columns: Column[];
  rows: Record<string, string>[];
  emptyLabel: string;
}) {
  if (rows.length === 0) {
    return <Text style={styles.empty}>{emptyLabel}</Text>;
  }
  return (
    <View>
      <View style={styles.thRow}>
        {columns.map((c) => (
          <Text key={c.key} style={[styles.th, { width: c.width, textAlign: c.align ?? 'left' }]}>
            {c.header}
          </Text>
        ))}
      </View>
      {rows.map((row, i) => (
        <View key={i} style={styles.tr}>
          {columns.map((c) => (
            <Text key={c.key} style={[styles.td, { width: c.width, textAlign: c.align ?? 'left' }]}>
              {row[c.key]}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}

export interface ReportDocumentProps {
  data: ReportData;
  metrics: ContractMetrics;
  costsByCategory: CategoryTotal[];
}

export function ReportDocument({ data, metrics, costsByCategory }: ReportDocumentProps) {
  const { contract, items, reports, subcontractors, paymentCuts, deductions, generatedAt } = data;

  // Presupuesto agrupado por capítulos (mismo criterio que la pantalla de Presupuesto).
  const groupedItems = items.reduce<Record<string, ContractItem[]>>((acc, item) => {
    const ch = item.chapter || 'General';
    (acc[ch] ||= []).push(item);
    return acc;
  }, {});
  const chapters = Object.keys(groupedItems);
  const vtp = valorTotalPresupuesto(
    items.map((i) => ({ cantidad: i.quantity, valorUnitario: i.unit_value })),
  );

  // Cantidad ejecutada acumulada por ítem (mismo cálculo que Dashboard/Subcontratistas).
  const accumulatedByItem: Record<string, number> = {};
  for (const r of reports) {
    accumulatedByItem[r.item_id] = (accumulatedByItem[r.item_id] || 0) + r.quantity;
  }

  const getSubName = (subId: string) => subcontractors.find((s) => s.id === subId)?.name ?? '—';
  const getItemLabel = (itemId: string) => {
    const item = items.find((i) => i.id === itemId);
    return item ? `${item.code} — ${item.description}` : '—';
  };

  return (
    <Document>
      <Page size="A4" style={styles.page}>
        <Text style={styles.h1}>{contract.name}</Text>
        <Text style={styles.subtitle}>
          {contract.code} · {contract.client}
        </Text>
        <Text style={styles.generatedAt}>Generado el {formatDateTime(generatedAt)}</Text>

        <View style={styles.kpiRow}>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>PRESUPUESTO BASE (VTP)</Text>
            <Text style={styles.kpiValue}>{formatCurrency(metrics.vtp)}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>VALOR EJECUTADO (VEF)</Text>
            <Text style={styles.kpiValue}>{formatCurrency(metrics.vef)}</Text>
          </View>
          <View style={styles.kpiBox}>
            <Text style={styles.kpiLabel}>COSTO REAL (CRA)</Text>
            <Text style={styles.kpiValue}>{formatCurrency(metrics.cra)}</Text>
          </View>
          <View style={[styles.kpiBox, { marginRight: 0 }]}>
            <Text style={styles.kpiLabel}>UTILIDAD NETA ESTIMADA</Text>
            <Text style={styles.kpiValue}>{formatCurrency(metrics.utilidadNeta)}</Text>
            <Text style={styles.kpiLabel}>Margen: {metrics.margen.toFixed(2)}%</Text>
          </View>
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Presupuesto por capítulos</Text>
          {items.length === 0 ? (
            <Text style={styles.empty}>Este contrato aún no tiene ítems de presupuesto.</Text>
          ) : (
            chapters.map((chapter) => (
              <View key={chapter}>
                <Text style={styles.chapterTitle}>{chapter}</Text>
                <Table
                  emptyLabel="Sin ítems"
                  columns={[
                    { key: 'code', header: 'Código', width: '10%' },
                    { key: 'description', header: 'Descripción', width: '32%' },
                    { key: 'unit', header: 'Unidad', width: '8%' },
                    { key: 'quantity', header: 'Cantidad', width: '12%', align: 'right' },
                    { key: 'unitValue', header: 'Valor Unitario', width: '15%', align: 'right' },
                    { key: 'total', header: 'Total', width: '15%', align: 'right' },
                    { key: 'weight', header: 'Peso %', width: '8%', align: 'right' },
                  ]}
                  rows={groupedItems[chapter].map((item) => {
                    const total = valorTotalItem(item.quantity, item.unit_value);
                    return {
                      code: item.code,
                      description: item.description,
                      unit: item.unit,
                      quantity: item.quantity.toLocaleString('es-CO'),
                      unitValue: formatCurrency(item.unit_value),
                      total: formatCurrency(total.toNumber()),
                      weight: `${pesoPorcentual(total, vtp).toFixed(2)}%`,
                    };
                  })}
                />
              </View>
            ))
          )}
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Avance físico por ítem</Text>
          <Table
            emptyLabel="No hay avance físico registrado."
            columns={[
              { key: 'code', header: 'Código', width: '12%' },
              { key: 'description', header: 'Descripción', width: '38%' },
              { key: 'contratada', header: 'Cant. Contratada', width: '17%', align: 'right' },
              { key: 'ejecutada', header: 'Cant. Ejecutada', width: '17%', align: 'right' },
              { key: 'avance', header: 'Avance %', width: '16%', align: 'right' },
            ]}
            rows={items
              .filter((item) => (accumulatedByItem[item.id] || 0) > 0)
              .map((item) => {
                const ejecutada = accumulatedByItem[item.id] || 0;
                return {
                  code: item.code,
                  description: item.description,
                  contratada: item.quantity.toLocaleString('es-CO'),
                  ejecutada: ejecutada.toLocaleString('es-CO'),
                  avance: `${avancePorcentaje(ejecutada, item.quantity).toFixed(2)}%`,
                };
              })}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Costos por categoría</Text>
          <Table
            emptyLabel="No hay egresos registrados."
            columns={[
              { key: 'category', header: 'Categoría', width: '70%' },
              { key: 'value', header: 'Total', width: '30%', align: 'right' },
            ]}
            rows={costsByCategory.map((c) => ({
              category: COST_CATEGORY_LABEL[c.category],
              value: formatCurrency(c.value),
            }))}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Cortes de subcontratistas</Text>
          <Table
            emptyLabel="No hay cortes de cobro registrados."
            columns={[
              { key: 'subcontractor', header: 'Subcontratista', width: '25%' },
              { key: 'item', header: 'Ítem', width: '30%' },
              { key: 'quantity', header: 'Cantidad', width: '12%', align: 'right' },
              { key: 'value', header: 'Valor', width: '15%', align: 'right' },
              { key: 'ssv', header: 'S.S.', width: '8%', align: 'center' },
              { key: 'status', header: 'Estado', width: '10%' },
            ]}
            rows={paymentCuts.map((cut) => ({
              subcontractor: getSubName(cut.subcontractor_id),
              item: getItemLabel(cut.item_id),
              quantity: cut.quantity_claimed.toLocaleString('es-CO'),
              value: formatCurrency(cut.value_to_pay),
              ssv: cut.social_security_verified ? 'Sí' : 'No',
              status: CUT_STATUS_LABEL[cut.status],
            }))}
          />
        </View>

        <View style={styles.section}>
          <Text style={styles.sectionTitle}>Impuestos y deducciones</Text>
          <View style={styles.taxRow}>
            <Text>Utilidad AIU (base imponible)</Text>
            <Text>{formatCurrency(metrics.uaiu)}</Text>
          </View>
          <View style={styles.taxRow}>
            <Text>IVA sobre Utilidad ({metrics.ivaPct}%)</Text>
            <Text>{formatCurrency(metrics.iva)}</Text>
          </View>
          {deductions.length === 0 ? (
            <Text style={styles.empty}>No hay deducciones configuradas.</Text>
          ) : (
            metrics.deduccionesDetalle.map((d, i) => (
              <View key={i} style={styles.taxRow}>
                <Text>{d.name}</Text>
                <Text>{formatCurrency(d.monto.toNumber())}</Text>
              </View>
            ))
          )}
        </View>
      </Page>
    </Document>
  );
}
