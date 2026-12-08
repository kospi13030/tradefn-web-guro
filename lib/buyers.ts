import { db } from "@/lib/db";

// 바이어 데이터 — Supabase DB(Buyer 표)에서 읽는다.
// 4일차와 같은 함수 이름 · 인자 · 모양(Buyer 16칸) 그대로, 속만 JSON → DB.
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

// DB의 grade 칸은 글자(String)라 여기서 Grade 형으로 맞춘다(값은 S · A · B · C 그대로).
export async function getBuyers(): Promise<Buyer[]> {
  const rows = await db().buyer.findMany({ orderBy: { id: "asc" } });
  return rows as Buyer[];
}

export async function getBuyer(id: string): Promise<Buyer | null> {
  const row = await db().buyer.findUnique({ where: { id: id.toUpperCase() } });
  return row as Buyer | null;
}
