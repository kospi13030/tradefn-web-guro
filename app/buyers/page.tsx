import Link from "next/link";
import BarRow from "@/components/BarRow";
import DataTable, { type Column } from "@/components/DataTable";
import GradeBadge from "@/components/GradeBadge";
import KpiCard from "@/components/KpiCard";
import PageHeader from "@/components/PageHeader";
import { getBuyers, type Buyer } from "@/lib/buyers";
import { byRegion, filterByGrade, GRADES, gradeCounts, kpis, parseGrade, topRisk } from "@/lib/metrics";
import { int, pct, usd } from "@/lib/format";

export const dynamic = "force-dynamic";

export const metadata = { title: "바이어" };

function BuyerLink({ buyer, rank }: { buyer: Buyer; rank?: number }) {
  return (
    <Link href={`/buyers/${buyer.id}`} className="inline-flex min-h-11 flex-col justify-center text-accent hover:underline">
      <span>{rank ? `${rank}. ${buyer.name}` : buyer.name}</span>
      <span className="num text-xs text-muted">{buyer.id}</span>
    </Link>
  );
}

const TOP_COLUMNS: Column[] = [
  { key: "buyer", label: "바이어" },
  { key: "country", label: "나라" },
  { key: "grade", label: "등급" },
  { key: "pd", label: "위험 점수", align: "right" },
  { key: "ar", label: "채권", align: "right" },
  { key: "overdue", label: "연체", align: "right" },
  { key: "signal", label: "첫 신호" },
];

const LIST_COLUMNS: Column[] = TOP_COLUMNS.filter((c) => c.key !== "signal");

function row(b: Buyer, rank?: number) {
  return {
    buyer: <BuyerLink buyer={b} rank={rank} />,
    country: b.countryKo,
    grade: <GradeBadge grade={b.grade} />,
    pd: pct(b.pd30d),
    ar: usd(b.openArUsd),
    overdue: usd(b.overdueUsd),
    signal: b.signals[0] ?? "—",
  };
}

export default async function Page({ searchParams }: { searchParams: Promise<{ grade?: string | string[] }> }) {
  const { grade: gradeParam } = await searchParams;
  const selected = parseGrade(gradeParam);

  const buyers = await getBuyers();
  const k = kpis(buyers);
  const counts = gradeCounts(buyers);
  const top = topRisk(buyers, 10);
  const regions = byRegion(buyers);
  const regionMax = regions.reduce((m, r) => Math.max(m, r.ar), 0);
  const strongRegion = regions.reduce<(typeof regions)[number] | null>(
    (best, r) => (r.cShare !== null && (best === null || r.cShare > (best.cShare ?? -1)) ? r : best),
    null,
  );
  const list = filterByGrade(buyers, selected);

  const chips = [
    { label: "전체", count: k.totalCount, href: "/buyers", active: selected === null },
    ...GRADES.map((g) => ({ label: g, count: counts[g], href: `/buyers?grade=${g}`, active: selected === g })),
  ];

  return (
    <div className="space-y-10">
      <PageHeader
        title={`바이어 ${int(k.totalCount)}곳`}
        asof="2026-09-30 · (가상) 합성 데이터"
        line="위험 점수는 판단을 돕는 값이고, 결정은 사람이 합니다."
      />

      <section aria-label="요약 숫자" className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <KpiCard label="위험 바이어(C등급)" value={`${int(k.cCount)}곳`} />
        <KpiCard label="C등급 채권" value={usd(k.cAr)} sub={`전체의 ${pct(k.cShare)}`} />
        <KpiCard label="전체 채권" value={usd(k.totalAr)} sub={`${int(k.totalCount)}곳`} />
        <KpiCard label="연체 금액" value={usd(k.overdue)} sub={`${int(k.overdueCount)}곳`} />
      </section>

      <section aria-labelledby="top-risk" className="space-y-3">
        <h2 id="top-risk" className="text-lg font-semibold text-ink">
          위험 상위 10
        </h2>
        <DataTable columns={TOP_COLUMNS} rows={top.map((b, i) => row(b, i + 1))} caption="위험 점수 큰 순 · 같으면 번호 순" />
      </section>

      <section aria-labelledby="by-region" className="space-y-3">
        <h2 id="by-region" className="text-lg font-semibold text-ink">
          지역별 채권
        </h2>
        <ul className="divide-y divide-line">
          {regions.map((r) => {
            const strong = r.region === strongRegion?.region;
            return (
              <li key={r.region} className="py-1">
                <BarRow label={r.region} value={r.ar} max={regionMax} display={usd(r.ar)} strong={strong} />
                <p className={`num text-xs ${strong ? "font-semibold text-warn" : "text-muted"}`}>
                  C등급 {usd(r.cAr)} · {pct(r.cShare)}
                </p>
              </li>
            );
          })}
        </ul>
      </section>

      <section aria-labelledby="all-list" className="space-y-3">
        <h2 id="all-list" className="text-lg font-semibold text-ink">
          전체 목록
        </h2>
        <nav aria-label="등급으로 거르기">
          <ul className="flex flex-wrap gap-2">
            {chips.map((c) => (
              <li key={c.label}>
                <Link
                  href={c.href}
                  aria-current={c.active ? "page" : undefined}
                  className={`num inline-flex min-h-11 items-center rounded-md border px-4 text-sm ${
                    c.active ? "border-accent bg-accent text-white" : "border-line bg-bg text-ink hover:bg-surface"
                  }`}
                >
                  {c.label} {int(c.count)}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
        <p className="text-sm text-muted">
          {selected ? `${selected}등급` : "전체"} <span className="num">{int(list.length)}곳</span>
        </p>
        <DataTable columns={LIST_COLUMNS} rows={list.map((b) => row(b))} />
      </section>
    </div>
  );
}
