import "server-only";

import {
  Circle,
  Defs,
  Document,
  LinearGradient,
  Page,
  Path,
  RadialGradient,
  Rect,
  renderToBuffer,
  Stop,
  StyleSheet,
  Svg,
  Text,
  View,
} from "@react-pdf/renderer";

import { type Dictionary, formatDate, formatMoney } from "@/lib";

import type { TransactionDTO } from "../types";

export type StatementData = {
  holderName: string;
  holderEmail: string | null;
  /** Fecha y hora ya formateadas en la zona horaria del usuario. */
  generatedAt: string;
  period: string;
  filters: { label: string; value: string }[];
  transactions: TransactionDTO[];
  truncated: boolean;
  limit: number;
};

// Paleta de la marca (app/icon.svg y escena de la landing).
const C = {
  ink: "#0f172a",
  muted: "#64748b",
  line: "#e2e8f0",
  soft: "#f8fafc",
  indigo: "#1e1b4b",
  indigoMid: "#4f46e5",
  amber: "#f59e0b",
  income: "#059669",
  expense: "#dc2626",
};

const styles = StyleSheet.create({
  page: {
    paddingTop: 36,
    paddingBottom: 56,
    paddingHorizontal: 36,
    fontSize: 9,
    color: C.ink,
    fontFamily: "Helvetica",
  },
  header: { flexDirection: "row", justifyContent: "space-between", alignItems: "flex-start" },
  brand: { flexDirection: "row", alignItems: "center", gap: 10 },
  brandName: { fontSize: 18, fontFamily: "Helvetica-Bold", color: C.indigo },
  docTitle: { fontSize: 10, color: C.muted, marginTop: 2 },
  meta: { alignItems: "flex-end", gap: 3 },
  metaRow: { flexDirection: "row", gap: 4 },
  metaLabel: { color: C.muted },
  metaValue: { fontFamily: "Helvetica-Bold" },
  accent: { height: 3, marginTop: 14, marginBottom: 16, flexDirection: "row" },
  section: { marginBottom: 14 },
  sectionTitle: {
    fontSize: 8,
    color: C.muted,
    textTransform: "uppercase",
    letterSpacing: 0.8,
    marginBottom: 5,
  },
  filters: { flexDirection: "row", flexWrap: "wrap", gap: 6 },
  chip: {
    backgroundColor: C.soft,
    borderWidth: 1,
    borderColor: C.line,
    borderRadius: 8,
    paddingVertical: 3,
    paddingHorizontal: 7,
  },
  kpis: { flexDirection: "row", gap: 8, marginBottom: 16 },
  kpi: { flex: 1, borderWidth: 1, borderColor: C.line, borderRadius: 6, padding: 9 },
  kpiLabel: { fontSize: 8, color: C.muted, marginBottom: 4 },
  kpiValue: { fontSize: 12, fontFamily: "Helvetica-Bold" },
  tableHead: {
    flexDirection: "row",
    backgroundColor: C.indigo,
    color: "#ffffff",
    fontFamily: "Helvetica-Bold",
    fontSize: 8,
    paddingVertical: 6,
    borderTopLeftRadius: 4,
    borderTopRightRadius: 4,
  },
  row: { flexDirection: "row", paddingVertical: 5, borderBottomWidth: 1, borderBottomColor: C.line },
  rowAlt: { backgroundColor: C.soft },
  cDate: { width: "15%", paddingHorizontal: 6 },
  cCategory: { width: "24%", paddingHorizontal: 6 },
  cDescription: { width: "33%", paddingHorizontal: 6 },
  cType: { width: "10%", paddingHorizontal: 6 },
  cAmount: { width: "18%", paddingHorizontal: 6, textAlign: "right" },
  group: { color: C.muted, fontSize: 7, marginTop: 1 },
  dot: { width: 6, height: 6, borderRadius: 3, marginRight: 4, marginTop: 1.5 },
  note: { marginTop: 10, color: C.muted, fontSize: 8 },
  empty: { padding: 24, textAlign: "center", color: C.muted },
  footer: {
    position: "absolute",
    bottom: 24,
    left: 36,
    right: 36,
    flexDirection: "row",
    justifyContent: "space-between",
    fontSize: 7,
    color: C.muted,
    borderTopWidth: 1,
    borderTopColor: C.line,
    paddingTop: 6,
  },
});

/** Ícono de la app (mismo dibujo que app/icon.svg). */
function AppIcon({ size = 36 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 64 64">
      <Defs>
        <LinearGradient id="bg" x1="0" y1="0" x2="0" y2="1">
          <Stop offset="0" stopColor="#1e1b4b" />
          <Stop offset="1" stopColor="#070a17" />
        </LinearGradient>
        <RadialGradient id="sun" cx="0.5" cy="0.45" r="0.55">
          <Stop offset="0" stopColor="#fff7d6" />
          <Stop offset="0.55" stopColor="#fbbf24" />
          <Stop offset="1" stopColor="#f97316" />
        </RadialGradient>
        <LinearGradient id="arc" x1="0" y1="0" x2="1" y2="0">
          <Stop offset="0" stopColor="#6366f1" />
          <Stop offset="1" stopColor="#22d3ee" />
        </LinearGradient>
      </Defs>
      <Rect width="64" height="64" rx="14" fill="url(#bg)" />
      <Circle cx="32" cy="22" r="13" fill="#fbbf24" opacity={0.18} />
      <Circle cx="32" cy="22" r="8.5" fill="url(#sun)" />
      <Path d="M9 51 Q32 31 55 51" fill="none" stroke="url(#arc)" strokeWidth={4.5} strokeLinecap="round" />
    </Svg>
  );
}

// Helvetica estándar no tiene "−" (U+2212): se usa el guion ASCII.
const signed = (tx: TransactionDTO) => `${tx.type === "INCOME" ? "+" : "-"}${formatMoney(tx.amount)}`;

/**
 * Se renderiza desde un Route Handler, sin contexto de React ni root params: el idioma llega
 * como props (`t` y el locale de Intl para las fechas).
 */
function StatementDocument({
  data,
  t,
  intlLocale,
}: {
  data: StatementData;
  t: Dictionary;
  intlLocale: string;
}) {
  const s = t.statement;
  const income = data.transactions
    .filter((tx) => tx.type === "INCOME")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const expense = data.transactions
    .filter((tx) => tx.type === "EXPENSE")
    .reduce((sum, tx) => sum + tx.amount, 0);
  const balance = income - expense;

  return (
    <Document
      title={`${s.title} · ${data.holderName}`}
      author="Zenit"
      creator="Zenit"
      producer="Zenit"
      language={intlLocale}
    >
      <Page size="A4" style={styles.page}>
        {/* ---------- Encabezado ---------- */}
        <View style={styles.header}>
          <View style={styles.brand}>
            <AppIcon />
            <View>
              <Text style={styles.brandName}>Zenit</Text>
              <Text style={styles.docTitle}>{s.title}</Text>
            </View>
          </View>
          <View style={styles.meta}>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{s.holder}:</Text>
              <Text style={styles.metaValue}>{data.holderName}</Text>
            </View>
            {data.holderEmail && <Text style={styles.metaLabel}>{data.holderEmail}</Text>}
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{s.generatedAt}:</Text>
              <Text>{data.generatedAt}</Text>
            </View>
            <View style={styles.metaRow}>
              <Text style={styles.metaLabel}>{s.period}:</Text>
              <Text>{data.period}</Text>
            </View>
          </View>
        </View>

        {/* Franja con los colores del ícono: índigo, ámbar, cian. */}
        <View style={styles.accent}>
          <View style={{ flex: 3, backgroundColor: C.indigoMid }} />
          <View style={{ flex: 1, backgroundColor: C.amber }} />
          <View style={{ flex: 1, backgroundColor: "#22d3ee" }} />
        </View>

        {/* ---------- Filtros ---------- */}
        <View style={styles.section}>
          <Text style={styles.sectionTitle}>{s.filters}</Text>
          {data.filters.length === 0 ? (
            <Text style={styles.metaLabel}>{s.noFilters}</Text>
          ) : (
            <View style={styles.filters}>
              {data.filters.map((f) => (
                <Text key={f.label} style={styles.chip}>
                  <Text style={styles.metaLabel}>{f.label}: </Text>
                  {f.value}
                </Text>
              ))}
            </View>
          )}
        </View>

        {/* ---------- Totales ---------- */}
        <View style={styles.kpis}>
          <Kpi label={t.dashboard.income} value={formatMoney(income)} color={C.income} />
          <Kpi label={t.dashboard.expense} value={formatMoney(expense)} color={C.expense} />
          <Kpi
            label={t.dashboard.balance}
            value={`${balance < 0 ? "-" : ""}${formatMoney(Math.abs(balance))}`}
            color={balance < 0 ? C.expense : C.ink}
          />
          <Kpi label={s.count} value={String(data.transactions.length)} color={C.ink} />
        </View>

        {/* ---------- Tabla ---------- */}
        <View style={styles.tableHead} fixed>
          <Text style={styles.cDate}>{t.transactions.date}</Text>
          <Text style={styles.cCategory}>{t.transactions.category}</Text>
          <Text style={styles.cDescription}>{t.transactions.description}</Text>
          <Text style={styles.cType}>{s.type}</Text>
          <Text style={styles.cAmount}>{t.transactions.amount}</Text>
        </View>
        {data.transactions.length === 0 ? (
          <Text style={styles.empty}>{s.empty}</Text>
        ) : (
          data.transactions.map((tx, i) => (
            <View key={tx.id} style={i % 2 ? [styles.row, styles.rowAlt] : styles.row} wrap={false}>
              <Text style={styles.cDate}>{formatDate(tx.date, intlLocale)}</Text>
              <View style={[styles.cCategory, { flexDirection: "row" }]}>
                <View style={[styles.dot, { backgroundColor: tx.category.color }]} />
                <View>
                  <Text>{tx.category.name}</Text>
                  {tx.category.groupName && <Text style={styles.group}>{tx.category.groupName}</Text>}
                </View>
              </View>
              <Text style={[styles.cDescription, { color: C.muted }]}>{tx.description ?? ""}</Text>
              <Text style={styles.cType}>{t.type[tx.type]}</Text>
              <Text
                style={[
                  styles.cAmount,
                  { fontFamily: "Helvetica-Bold", color: tx.type === "INCOME" ? C.income : C.expense },
                ]}
              >
                {signed(tx)}
              </Text>
            </View>
          ))
        )}
        {data.truncated && <Text style={styles.note}>{s.truncated(data.limit)}</Text>}

        {/* ---------- Pie ---------- */}
        <View style={styles.footer} fixed>
          <Text>{s.footer}</Text>
          <Text render={({ pageNumber, totalPages }) => s.page(pageNumber, totalPages)} />
        </View>
      </Page>
    </Document>
  );
}

function Kpi({ label, value, color }: { label: string; value: string; color: string }) {
  return (
    <View style={styles.kpi}>
      <Text style={styles.kpiLabel}>{label}</Text>
      <Text style={[styles.kpiValue, { color }]}>{value}</Text>
    </View>
  );
}

export function renderStatementPdf(data: StatementData, t: Dictionary, intlLocale: string) {
  return renderToBuffer(<StatementDocument data={data} t={t} intlLocale={intlLocale} />);
}
