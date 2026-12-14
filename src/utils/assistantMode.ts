import { AssistantMode, ResolvedAssistantMode } from "../types";

const EXPERT_PATTERNS: RegExp[] = [
  /\badi\b/i,
  /kabul edilebilir günlük alım/i,
  /\befsa\b/i,
  /\bjecfa\b/i,
  /\btgk\b/i,
  /gkgm/i,
  /kodeks/i,
  /yönetmeli[kğ]/i,
  /tüzü[kğ]/i,
  /1333\/2008/i,
  /mevzuat/i,
  /regülasyon/i,
  /biyokimya/i,
  /mekanizma/i,
  /metabolik/i,
  /metabolizma/i,
  /patofizyoloji/i,
  /hidrofilik/i,
  /lipofilik/i,
  /\bhlb\b/i,
  /\bph\b/i,
  /\bpka\b/i,
  /tamponlama/i,
  /demineralizasyon/i,
  /inorganik fosfat/i,
  /fosfat yükü/i,
  /\brenal\b/i,
  /pürin/i,
  /ürik asit/i,
  /fenilalanin hidroksilaz/i,
  /toksikoloji/i,
  /toksikolojik/i,
  /mikrobiyal inhibisyon/i,
  /iyonik/i,
  /molekül/i,
  /mg\/kg/i,
  /uzman modu/i,
  /bilimsel\s*(&|ve)?\s*mevzuat/i,
  /tarım ve orman/i,
];

export function detectQuestionMode(question: string): ResolvedAssistantMode {
  const text = question.trim();
  if (!text) return "simple";
  for (const pattern of EXPERT_PATTERNS) {
    if (pattern.test(text)) {
      return "expert";
    }
  }
  return "simple";
}

export function resolveAssistantMode(
  mode: AssistantMode,
  question: string
): ResolvedAssistantMode {
  if (mode === "simple") return "simple";
  if (mode === "expert") return "expert";
  return detectQuestionMode(question);
}
