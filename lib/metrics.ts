import type { Buyer, Grade } from "@/lib/buyers";

// 계산만 하는 순수 함수 — 화면 글자는 만들지 않는다(형식은 lib/format.ts).
// 등급은 데이터의 grade 칸 그대로 쓴다(pd30d로 다시 매기지 않는다).

export const GRADES: Grade[] = ["S", "A", "B", "C"];

const sum = (list: Buyer[], pick: (b: Buyer) => number) => list.reduce((s, b) => s + pick(b), 0);

export function kpis(buyers: Buyer[]) {
  const c = buyers.filter((b) => b.grade === "C");
  const totalAr = sum(buyers, (b) => b.openArUsd);
  const cAr = sum(c, (b) => b.openArUsd);
  return {
    cCount: c.length,
    cAr,
    cShare: totalAr > 0 ? cAr / totalAr : null,
    totalAr,
    totalCount: buyers.length,
    overdue: sum(buyers, (b) => b.overdueUsd),
    overdueCount: buyers.filter((b) => b.overdueUsd > 0).length,
  };
}

export function gradeCounts(buyers: Buyer[]): Record<Grade, number> {
  const out: Record<Grade, number> = { S: 0, A: 0, B: 0, C: 0 };
  for (const b of buyers) if (b.grade in out) out[b.grade] += 1;
  return out;
}

/** pd30d 큰 순, 같으면 id 순 */
function byRisk(a: Buyer, b: Buyer) {
  return b.pd30d - a.pd30d || (a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
}

export function topRisk(buyers: Buyer[], n = 10): Buyer[] {
  return [...buyers].sort(byRisk).slice(0, n);
}

export type RegionRow = { region: string; count: number; ar: number; cAr: number; cShare: number | null };

export function byRegion(buyers: Buyer[]): RegionRow[] {
  const map = new Map<string, RegionRow>();
  for (const b of buyers) {
    const row = map.get(b.region) ?? { region: b.region, count: 0, ar: 0, cAr: 0, cShare: null };
    row.count += 1;
    row.ar += b.openArUsd;
    if (b.grade === "C") row.cAr += b.openArUsd;
    map.set(b.region, row);
  }
  return [...map.values()]
    .map((r) => ({ ...r, cShare: r.ar > 0 ? r.cAr / r.ar : null }))
    .sort((a, b) => b.ar - a.ar);
}

/** "S" · "A" · "B" · "C"(대소문자 무관)면 그 등급, 아니면 null */
export function parseGrade(value: string | string[] | undefined): Grade | null {
  const v = (Array.isArray(value) ? value[0] : value)?.trim().toUpperCase();
  return GRADES.find((g) => g === v) ?? null;
}

export function filterByGrade(buyers: Buyer[], grade: string | null | undefined): Buyer[] {
  const g = parseGrade(grade ?? undefined);
  const list = g ? buyers.filter((b) => b.grade === g) : buyers;
  return [...list].sort(byRisk);
}
