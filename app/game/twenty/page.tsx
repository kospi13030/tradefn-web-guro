import PageHeader from "@/components/PageHeader";
import TwentyGame, { type GameBuyer } from "@/components/TwentyGame";
import { getBuyers } from "@/lib/buyers";

export const dynamic = "force-dynamic";

export const metadata = { title: "바이어 스무고개" };

// 서버에서 DB를 읽고, 게임에 필요한 칸만 넘긴다(채권 금액 · 위험 점수는 넘기지 않는다).
export default async function Page() {
  const buyers = await getBuyers();
  const list: GameBuyer[] = buyers.map((b) => ({
    id: b.id,
    name: b.name,
    countryKo: b.countryKo,
    region: b.region,
    industry: b.industry,
    paymentMethod: b.paymentMethod,
    grade: b.grade,
    overdue: b.overdueUsd > 0,
  }));

  return (
    <div className="space-y-6">
      <PageHeader
        title="바이어 스무고개"
        asof="2026-09-30 · (가상) 합성 데이터"
        line="앱이 몰래 고른 바이어 한 곳을 예 · 아니요 질문으로 좁혀 맞힙니다."
      />
      <TwentyGame buyers={list} />
    </div>
  );
}
