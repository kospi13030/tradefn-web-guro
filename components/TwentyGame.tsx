"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import Notice from "@/components/Notice";

// 바이어 스무고개 — 화면 움직임만. 바이어 값은 서버 쪽(app/game/twenty/page.tsx)이 props로 넘긴다.
export type GameBuyer = {
  id: string;
  name: string;
  countryKo: string;
  region: string;
  industry: string;
  paymentMethod: string;
  grade: string;
  overdue: boolean;
};

type Question = { key: string; group: string; label: string; test: (b: GameBuyer) => boolean };
type LogEntry = { text: string; answer: boolean; before: number; after: number };

const GUESS_AT = 10; // 후보가 이만큼 이하이면 찍기를 연다
const GRADE_ORDER = ["S", "A", "B", "C"];

function uniq(list: string[]) {
  return [...new Set(list)].sort((a, b) => a.localeCompare(b, "ko"));
}

function buildQuestions(buyers: GameBuyer[]): Question[] {
  const by = (group: string, field: "region" | "industry" | "paymentMethod", values: string[]) =>
    values.map((v) => ({ key: `${field}:${v}`, group, label: v, test: (b: GameBuyer) => b[field] === v }));
  const grades = GRADE_ORDER.filter((g) => buyers.some((b) => b.grade === g));
  return [
    ...by("지역이 …인가요?", "region", uniq(buyers.map((b) => b.region))),
    ...grades.map((g) => ({ key: `grade:${g}`, group: "등급이 …인가요?", label: `${g}등급`, test: (b: GameBuyer) => b.grade === g })),
    ...by("결제방식이 …인가요?", "paymentMethod", uniq(buyers.map((b) => b.paymentMethod))),
    ...by("업종이 …인가요?", "industry", uniq(buyers.map((b) => b.industry))),
    { key: "overdue", group: "연체", label: "연체가 있나요?", test: (b: GameBuyer) => b.overdue },
  ];
}

export default function TwentyGame({ buyers }: { buyers: GameBuyer[] }) {
  const questions = useMemo(() => buildQuestions(buyers), [buyers]);
  const groups = useMemo(() => [...new Set(questions.map((q) => q.group))], [questions]);

  const [secret, setSecret] = useState<GameBuyer | null>(null);
  const [asked, setAsked] = useState<{ key: string; answer: boolean }[]>([]);
  const [wrong, setWrong] = useState<string[]>([]);
  const [log, setLog] = useState<LogEntry[]>([]);
  const [won, setWon] = useState(false);

  const candidates = useMemo(() => {
    const qmap = new Map(questions.map((q) => [q.key, q]));
    return buyers.filter(
      (b) => !wrong.includes(b.id) && asked.every((a) => qmap.get(a.key)!.test(b) === a.answer),
    );
  }, [buyers, questions, asked, wrong]);

  function start() {
    setSecret(buyers[Math.floor(Math.random() * buyers.length)]);
    setAsked([]);
    setWrong([]);
    setLog([]);
    setWon(false);
  }

  function ask(q: Question) {
    if (!secret) return;
    const answer = q.test(secret);
    const after = candidates.filter((b) => q.test(b) === answer).length;
    const text = q.group === "연체" ? q.label : q.group.replace("…", q.label);
    setAsked((prev) => [...prev, { key: q.key, answer }]);
    setLog((prev) => [...prev, { text, answer, before: candidates.length, after }]);
  }

  function guess(b: GameBuyer) {
    if (!secret) return;
    const hit = b.id === secret.id;
    setLog((prev) => [
      ...prev,
      { text: `${b.id} · ${b.name} 인가요?`, answer: hit, before: candidates.length, after: hit ? 1 : candidates.length - 1 },
    ]);
    if (hit) setWon(true);
    else setWrong((prev) => [...prev, b.id]);
  }

  if (!secret) {
    return (
      <div className="space-y-3">
        <p className="text-ink">
          앱이 바이어 <span className="num">{buyers.length}곳</span> 가운데 한 곳을 몰래 고릅니다. 예 · 아니요 질문으로 후보를
          좁혀, 되도록 적은 질문으로 맞혀 보세요.
        </p>
        <button
          type="button"
          onClick={start}
          className="inline-flex min-h-11 items-center rounded-md bg-accent px-4 font-semibold text-white"
        >
          시작하기
        </button>
      </div>
    );
  }

  const count = log.length;
  const askedKeys = new Set(asked.map((a) => a.key));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-x-4 gap-y-2 rounded-lg border border-line bg-surface p-4">
        <p className="text-lg font-semibold text-ink">
          후보 <span className="num">{candidates.length}곳</span> · 질문 <span className="num">{count}번</span>
        </p>
        <button
          type="button"
          onClick={start}
          className="inline-flex min-h-11 items-center rounded-md border border-line bg-bg px-4 text-sm text-ink hover:bg-surface"
        >
          새 게임
        </button>
      </div>

      {won ? (
        <Notice tone="ok" title={`질문 ${count}번 만에 맞혔습니다 — ${secret.id} · ${secret.name}`}>
          <Link href={`/buyers/${secret.id}`} className="inline-flex min-h-11 items-center text-accent hover:underline">
            이 바이어의 상세 쪽 보기
          </Link>
        </Notice>
      ) : (
        <>
          {candidates.length <= GUESS_AT ? (
            <section aria-labelledby="guess" className="space-y-2">
              <h2 id="guess" className="font-semibold text-ink">
                이 곳인가요? <span className="text-sm font-normal text-muted">(찍기도 질문 1번)</span>
              </h2>
              <ul className="flex flex-wrap gap-2">
                {candidates.map((b) => (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => guess(b)}
                      className="inline-flex min-h-11 flex-col items-start justify-center rounded-md border border-accent bg-bg px-3 text-left text-sm text-ink hover:bg-surface"
                    >
                      <span>{b.name}</span>
                      <span className="num text-xs text-muted">
                        {b.id} · {b.countryKo}
                      </span>
                    </button>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <section aria-labelledby="questions" className="space-y-4">
            <h2 id="questions" className="font-semibold text-ink">
              질문 고르기
            </h2>
            {groups.map((g) => (
              <div key={g} className="space-y-2">
                <h3 className="text-sm text-muted">{g}</h3>
                <div className="flex flex-wrap gap-2">
                  {questions
                    .filter((q) => q.group === g)
                    .map((q) => {
                      const yes = candidates.filter(q.test).length;
                      // 이미 물었거나, 후보 모두가 같은 답이면 새로 알 것이 없다
                      const useless = askedKeys.has(q.key) || yes === 0 || yes === candidates.length;
                      return (
                        <button
                          key={q.key}
                          type="button"
                          disabled={useless}
                          onClick={() => ask(q)}
                          className="inline-flex min-h-11 items-center rounded-md border border-line bg-bg px-3 text-sm text-ink hover:bg-surface disabled:cursor-not-allowed disabled:opacity-40"
                        >
                          {q.label}
                        </button>
                      );
                    })}
                </div>
              </div>
            ))}
          </section>
        </>
      )}

      {log.length > 0 ? (
        <section aria-labelledby="log" className="space-y-2">
          <h2 id="log" className="font-semibold text-ink">
            지금까지
          </h2>
          <ol className="divide-y divide-line rounded-lg border border-line">
            {log.map((e, i) => (
              <li key={i} className="flex flex-wrap items-center gap-x-3 gap-y-1 p-3 text-sm">
                <span className="num text-muted">{i + 1}.</span>
                <span className="text-ink">{e.text}</span>
                <span className={`font-semibold ${e.answer ? "text-accent" : "text-warn"}`}>{e.answer ? "예" : "아니요"}</span>
                <span className="num text-muted">
                  {e.before}곳 → {e.after}곳
                </span>
              </li>
            ))}
          </ol>
        </section>
      ) : null}
    </div>
  );
}
