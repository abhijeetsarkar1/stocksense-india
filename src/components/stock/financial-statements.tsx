import { useState } from "react";
import { Building2, CalendarClock, ExternalLink, FileText, Layers, Sparkles, TrendingDown, TrendingUp } from "lucide-react";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import type {
  FinancialStatements,
  SourceMeta,
  StatementRow,
  StatementTable,
  UpcomingQuarterExpectation,
} from "@/lib/stock-data";
import { cn } from "@/lib/utils";
import { SectionHeader } from "./badges";

type StatementKey = "quarterly" | "profitLoss" | "balanceSheet" | "cashFlow";

const STATEMENT_META: {
  key: StatementKey;
  label: string;
  subtitle: string;
  beginnerTip: string;
}[] = [
  {
    key: "quarterly",
    label: "Quarterly Results",
    subtitle: "Consolidated figures in ₹ Crores · Quarter-by-quarter performance driving near-term sentiment.",
    beginnerTip:
      "Shaded columns highlight the same quarter each year so you can compare year-on-year growth at a glance.",
  },
  {
    key: "profitLoss",
    label: "Profit & Loss",
    subtitle: "Consolidated figures in ₹ Crores · Multi-year Sales, YoY Growth, OPM %, Net Profit, and TTM.",
    beginnerTip:
      "Look for steadily rising Sales and Net Profit with stable or expanding OPM % over 5–10 years.",
  },
  {
    key: "balanceSheet",
    label: "Balance Sheet",
    subtitle: "Consolidated figures in ₹ Crores · Equity, Reserves, Borrowings, Liabilities, and Total Assets.",
    beginnerTip:
      "Strong companies grow Reserves faster than Borrowings, keeping debt manageable through downturns.",
  },
  {
    key: "cashFlow",
    label: "Cash Flows",
    subtitle: "Consolidated figures in ₹ Crores · Operating, Investing, Financing, Free Cash Flow, and CFO/EBITDA.",
    beginnerTip:
      "Cash from Operating Activity should stay positive and closely track EBITDA/Net Profit—proving earnings are real cash.",
  },
];

function isGrowthRow(row: StatementRow): boolean {
  return /yoy|growth/i.test(row.label);
}

function formatCell(row: StatementRow, val: number | null): string {
  if (val === null || !Number.isFinite(val)) return "—";
  if (row.isPercent) {
    if (isGrowthRow(row)) {
      return `${val > 0 ? "+" : ""}${val.toFixed(2)}%`;
    }
    return `${val.toFixed(2)}%`;
  }
  if (row.isPerShare) return val.toFixed(2);
  if (Math.abs(val) > 0 && Math.abs(val) < 10) {
    return val.toFixed(2);
  }
  return Math.round(val).toLocaleString("en-IN");
}

function splitPeriodHeader(period: string): { top: string; bottom?: string } {
  const cleaned = period.trim();
  const match = cleaned.match(/^([A-Za-z]+)\s+(\d{4}(?:\s*\(S\))?)$/);
  if (match) {
    return { top: match[1]!, bottom: match[2]! };
  }
  return { top: cleaned };
}

function getLinkHostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./i, "");
  } catch {
    return "official source";
  }
}

function ExpectationBanner({ exp }: { exp: UpcomingQuarterExpectation }) {
  const isPositive = (exp.expectedYoYGrowthPct ?? 0) >= 0;
  return (
    <div
      data-testid="upcoming-quarter-expectation"
      className="mb-4 rounded-xl border border-primary/25 bg-primary/5 p-3.5 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <span className="inline-flex items-center gap-1 rounded-full bg-primary/15 px-2.5 py-0.5 font-semibold text-primary">
            <Sparkles className="size-3" aria-hidden />
            Market Expectation · {exp.nextQuarterLabel}
          </span>
          <span className="rounded-md bg-muted px-2 py-0.5 text-[11px] font-medium text-muted-foreground">
            {exp.sourceLabel}
          </span>
          {exp.earningsDate ? (
            <span className="inline-flex items-center gap-1 text-[11px] text-muted-foreground">
              <CalendarClock className="size-3" aria-hidden />
              Est. Results: {exp.earningsDate}
            </span>
          ) : null}
        </div>

        <div className="flex flex-wrap items-center gap-3 font-mono tabular-nums">
          {exp.expectedNetProfitCr !== null ? (
            <span className="text-foreground">
              Exp. Net Profit:{" "}
              <strong className="text-sm font-bold">
                ₹{exp.expectedNetProfitCr.toLocaleString("en-IN")} Cr
              </strong>
            </span>
          ) : null}
          {exp.expectedEps !== null ? (
            <span className="text-muted-foreground">
              Exp. EPS: <strong className="text-foreground">₹{exp.expectedEps.toFixed(2)}</strong>
            </span>
          ) : null}
          {exp.expectedYoYGrowthPct !== null ? (
            <span
              className={cn(
                "inline-flex items-center gap-1 rounded-full px-2 py-0.5 font-semibold",
                isPositive ? "bg-positive-soft text-positive" : "bg-negative-soft text-negative",
              )}
            >
              {isPositive ? (
                <TrendingUp className="size-3" aria-hidden />
              ) : (
                <TrendingDown className="size-3" aria-hidden />
              )}
              {isPositive ? "+" : ""}
              {exp.expectedYoYGrowthPct.toFixed(2)}% YoY
            </span>
          ) : null}
        </div>
      </div>

      <p className="mt-2 leading-relaxed text-muted-foreground">{exp.marketNote}</p>
    </div>
  );
}

function StatementCard({
  statementKey,
  title,
  subtitle,
  table,
  expectation,
  investorRelationsUrl,
  bseFilingsUrl,
}: {
  statementKey: StatementKey;
  title: string;
  subtitle: string;
  table: StatementTable;
  expectation?: UpcomingQuarterExpectation | undefined;
  investorRelationsUrl?: string | undefined;
  bseFilingsUrl?: string | undefined;
}) {
  if (!table.periods.length || !table.rows.length) {
    return (
      <div className="rounded-xl border bg-card p-5 text-sm text-muted-foreground">
        {title} data is not available for this stock yet.
      </div>
    );
  }

  // On Quarterly Results, highlight every column sharing the latest quarter's month (YoY alignment, just like Screener!)
  const latestMonth =
    statementKey === "quarterly"
      ? (table.periods.at(-1)?.match(/^([A-Za-z]+)/)?.[1]?.toLowerCase() ?? null)
      : null;

  const isYoYColumn = (period: string) =>
    Boolean(latestMonth && period.toLowerCase().startsWith(latestMonth));

  const hasStandalone = table.periods.some((p) => /\(S\)/i.test(p));
  const hasPdfLinks = Boolean(table.pdfLinks?.some((l) => l !== null));

  return (
    <div className="rounded-2xl border bg-card p-4 sm:p-5">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
        <div>
          <h3 className="text-base font-bold tracking-tight text-foreground">{title}</h3>
          <p className="mt-0.5 text-xs text-muted-foreground">{subtitle}</p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {investorRelationsUrl ? (
            <a
              href={investorRelationsUrl}
              target="_blank"
              rel="noopener noreferrer"
              data-testid="company-financials-link"
              title={`Open official financial statements page on ${getLinkHostLabel(investorRelationsUrl)}`}
              className="inline-flex items-center gap-1 rounded-md border border-primary/30 bg-primary/5 px-2.5 py-1 text-[11px] font-semibold text-primary transition-colors hover:bg-primary/15"
            >
              <Building2 className="size-3" aria-hidden />
              Company Financials
              <ExternalLink className="size-3" aria-hidden />
            </a>
          ) : null}
          {bseFilingsUrl ? (
            <a
              href={bseFilingsUrl}
              target="_blank"
              rel="noopener noreferrer"
              title="Open official corporate filings on bseindia.com"
              className="inline-flex items-center gap-1 rounded-md border border-border bg-muted/40 px-2 py-1 text-[11px] font-medium text-muted-foreground transition-colors hover:bg-accent hover:text-foreground"
            >
              BSE Filings
              <ExternalLink className="size-3" aria-hidden />
            </a>
          ) : null}
          <span className="text-[11px] font-medium text-muted-foreground">
            {table.periods.length} periods
          </span>
        </div>
      </div>

      {expectation ? <ExpectationBanner exp={expectation} /> : null}

      <div className="overflow-x-auto rounded-xl border border-border/70">
        <Table>
          <TableHeader>
            <TableRow className="border-b border-border/70 hover:bg-transparent">
              <TableHead className="sticky left-0 z-10 min-w-[185px] border-r border-border/50 bg-card text-xs font-semibold text-muted-foreground">
                Particulars
              </TableHead>
              {table.periods.map((period) => {
                const { top, bottom } = splitPeriodHeader(period);
                const shaded = isYoYColumn(period);
                return (
                  <TableHead
                    key={period}
                    className={cn(
                      "whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs font-semibold text-muted-foreground",
                      shaded && "bg-muted/45 text-foreground",
                    )}
                  >
                    <span className="block leading-tight">{top}</span>
                    {bottom ? <span className="block leading-tight">{bottom}</span> : null}
                  </TableHead>
                );
              })}
            </TableRow>
          </TableHeader>

          <TableBody>
            {table.rows.map((row, rowIdx) => {
              const growth = isGrowthRow(row);
              const striped = rowIdx % 2 === 1;
              return (
                <TableRow
                  key={row.label}
                  className={cn(
                    "border-b border-border/40 transition-colors hover:bg-accent/35",
                    striped && !row.isHighlight && "bg-muted/15",
                    row.isHighlight && "border-border/70 bg-muted/25",
                    row.isDerived && "bg-muted/10",
                  )}
                >
                  <TableCell
                    className={cn(
                      "sticky left-0 z-10 whitespace-nowrap border-r border-border/50 bg-card py-2.5 text-xs sm:text-[13px]",
                      striped && !row.isHighlight && "bg-card",
                      row.isHighlight
                        ? "font-bold text-foreground"
                        : row.isDerived
                          ? "italic text-muted-foreground"
                          : "font-medium text-foreground/85",
                    )}
                  >
                    {row.label}
                  </TableCell>

                  {table.periods.map((period, idx) => {
                    const val = row.values[idx] ?? null;
                    const isNeg = typeof val === "number" && val < 0;
                    const isPos = typeof val === "number" && val > 0;
                    const shaded = isYoYColumn(period);
                    return (
                      <TableCell
                        key={idx}
                        className={cn(
                          "whitespace-nowrap px-3 py-2.5 text-right font-mono text-xs tabular-nums sm:text-[13px]",
                          shaded && "bg-muted/35",
                          row.isHighlight && "font-bold text-foreground",
                          row.isDerived && !growth && "text-muted-foreground",
                          growth && isPos && "font-medium text-positive",
                          growth && isNeg && "font-medium text-negative",
                          !growth && isNeg && "text-negative",
                        )}
                      >
                        {formatCell(row, val)}
                      </TableCell>
                    );
                  })}
                </TableRow>
              );
            })}

            {/* Clickable Direct Official Filing PDF Row (Company Website / BSE Official Filings — never Screener) */}
            {hasPdfLinks ? (
              <TableRow
                data-testid="raw-pdf-row"
                className="border-t border-border/70 bg-muted/10 hover:bg-muted/20"
              >
                <TableCell className="sticky left-0 z-10 whitespace-nowrap border-r border-border/50 bg-card py-2.5 text-xs font-medium text-muted-foreground">
                  {table.pdfRowLabel ?? "Filing PDF"}
                </TableCell>
                {table.periods.map((period, idx) => {
                  const pdfUrl = table.pdfLinks?.[idx] ?? null;
                  const shaded = isYoYColumn(period);
                  const host = pdfUrl ? getLinkHostLabel(pdfUrl) : "";
                  return (
                    <TableCell
                      key={idx}
                      className={cn("px-3 py-2 text-right", shaded && "bg-muted/35")}
                    >
                      {pdfUrl ? (
                        <a
                          href={pdfUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          title={`Open ${period} official PDF (${host})`}
                          aria-label={`Open ${period} official PDF on ${host}`}
                          className="inline-flex items-center justify-center rounded-md p-1 text-muted-foreground transition-colors hover:bg-primary/15 hover:text-primary"
                        >
                          <FileText className="size-4" aria-hidden />
                        </a>
                      ) : (
                        <span className="text-xs text-muted-foreground/40">—</span>
                      )}
                    </TableCell>
                  );
                })}
              </TableRow>
            ) : null}
          </TableBody>
        </Table>
      </div>

      {hasStandalone ? (
        <p className="mt-2.5 text-[11px] text-muted-foreground">
          (S): Standalone figures, shown where consolidated figures are not available.
        </p>
      ) : null}
    </div>
  );
}

export function FinancialStatementsSection({
  statements,
  meta,
}: {
  statements: FinancialStatements;
  meta: SourceMeta;
}) {
  const [active, setActive] = useState<StatementKey>("quarterly");
  const [showAll, setShowAll] = useState(false);

  const visibleDefs = showAll
    ? STATEMENT_META
    : STATEMENT_META.filter((d) => d.key === active);

  return (
    <TooltipProvider delayDuration={150}>
      <section data-testid="financial-statements">
        <SectionHeader
          title="Financial statements"
          description="Quarterly earnings momentum, annual Profit & Loss, Balance Sheet, and Cash Flows."
          meta={meta}
        />

        {/* Statement Switcher + View All 4 Toggle */}
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div
            className="inline-flex flex-wrap gap-1 rounded-lg border bg-muted/60 p-1 text-xs"
            role="tablist"
            aria-label="Financial statements"
          >
            {STATEMENT_META.map((item) => {
              const isSelected = !showAll && active === item.key;
              return (
                <Tooltip key={item.key}>
                  <TooltipTrigger asChild>
                    <button
                      type="button"
                      role="tab"
                      aria-selected={isSelected}
                      onClick={() => {
                        setShowAll(false);
                        setActive(item.key);
                      }}
                      className={cn(
                        "rounded-md px-3 py-1.5 font-semibold transition-colors",
                        isSelected
                          ? "bg-card text-foreground shadow-xs"
                          : "text-muted-foreground hover:text-foreground",
                      )}
                    >
                      {item.label}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent
                    side="top"
                    className="w-72 rounded-xl border border-border bg-popover p-3 text-left text-xs leading-relaxed text-popover-foreground shadow-xl"
                  >
                    <p className="font-semibold text-foreground">{item.label}</p>
                    <p className="mt-1 text-muted-foreground">{item.subtitle}</p>
                    <p className="mt-1.5 rounded-md bg-muted/70 px-2 py-1 text-[11px] text-foreground">
                      <span className="font-semibold text-primary">What to check: </span>
                      {item.beginnerTip}
                    </p>
                  </TooltipContent>
                </Tooltip>
              );
            })}
          </div>

          <button
            type="button"
            onClick={() => setShowAll((v) => !v)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors",
              showAll
                ? "border-primary bg-primary/10 text-primary"
                : "bg-card text-muted-foreground hover:bg-accent hover:text-foreground",
            )}
          >
            <Layers className="size-3.5" aria-hidden />
            {showAll ? "Single view" : "View all 4"}
          </button>
        </div>

        <div className="space-y-5">
          {visibleDefs.map((def) => (
            <StatementCard
              key={def.key}
              statementKey={def.key}
              title={def.label}
              subtitle={def.subtitle}
              table={statements[def.key]}
              expectation={def.key === "quarterly" ? statements.upcomingExpectation : undefined}
              investorRelationsUrl={statements.investorRelationsUrl ?? statements.companyWebsiteUrl}
              bseFilingsUrl={statements.bseFilingsUrl}
            />
          ))}
        </div>
      </section>
    </TooltipProvider>
  );
}
