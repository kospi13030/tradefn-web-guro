import data from "@/data/buyers.json";

// 바이어 데이터 — 지금은 data/buyers.json을 돌려준다.
// 5일차에 DB로 바꿀 때 getBuyers · getBuyer의 속만 바뀐다(그래서 async).
export type Grade = "S" | "A" | "B" | "C";

export type Buyer = {
  id: string;
  name: string;
  countryCode: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  termsDays: number;
  openArUsd: number;
  overdueUsd: number;
  /** 0–1, 채권이 없으면 null */
  pctAr31p: number | null;
  oldestOpenDays: number;
  /** 없으면 null */
  avgDaysLate12m: number | null;
  /** 0–1 */
  pd30d: number;
  grade: Grade;
  signals: string[];
};

const buyers = data as Buyer[];

export async function getBuyers(): Promise<Buyer[]> {
  return buyers;
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  const key = id.trim().toUpperCase();
  return buyers.find((b) => b.id === key) ?? null;
}
