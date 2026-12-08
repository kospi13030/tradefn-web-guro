import "dotenv/config";
import buyers from "../data/buyers.json";
import { db } from "../lib/db";

// 처음 데이터 — data/buyers.json의 바이어를 DB에 넣는다(두 번 넣어도 같은 행 수).
// 실행: npm run db:seed
const GRADES = ["S", "A", "B", "C"] as const;

async function main() {
  // JSON의 16개 키를 같은 이름의 필드로 그대로 옮긴다(null · 배열 · 숫자 그대로).
  const data = buyers.map((b) => ({
    id: b.id,
    name: b.name,
    countryCode: b.countryCode,
    countryKo: b.countryKo,
    region: b.region,
    industry: b.industry,
    paymentMethod: b.paymentMethod,
    termsDays: b.termsDays,
    openArUsd: b.openArUsd,
    overdueUsd: b.overdueUsd,
    pctAr31p: b.pctAr31p,
    oldestOpenDays: b.oldestOpenDays,
    avgDaysLate12m: b.avgDaysLate12m,
    pd30d: b.pd30d,
    grade: b.grade,
    signals: b.signals,
  }));

  const created = await db().buyer.createMany({ data, skipDuplicates: true });

  // 넣은 뒤 DB에서 다시 센다.
  const total = await db().buyer.count();
  const groups = await db().buyer.groupBy({ by: ["grade"], _count: { _all: true } });
  const reviews = await db().review.count();

  const byGrade = Object.fromEntries(groups.map((g) => [g.grade, g._count._all]));
  const g = (k: (typeof GRADES)[number]) => byGrade[k] ?? 0;

  console.log(`새로 넣음 ${created.count}행 · 이미 있던 행 ${data.length - created.count}행`);
  console.log(`Buyer ${total}행 (S ${g("S")} · A ${g("A")} · B ${g("B")} · C ${g("C")})`);
  console.log(`Review ${reviews}행`);
}

main()
  .catch((e) => {
    console.error(e instanceof Error ? e.message : e);
    process.exitCode = 1;
  })
  .finally(async () => {
    await db().$disconnect();
  });
