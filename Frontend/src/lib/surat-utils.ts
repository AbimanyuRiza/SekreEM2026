export type BidangCode = "K" | "WK" | "SB" | "PO" | "JN" | "LB" | "MW" | "UU";
export type SifatCode = "01" | "02";

export interface BidangOption {
  value: BidangCode;
  label: string;
  shortLabel: string;
  badgeClass: string;
}

export interface LetterRecord {
  no: number | string;
  noSurat: string;
  tanggal: string;
  tujuan: string;
  perihal: string;
  pj: string;
}

export interface LetterPayload {
  no: number;
  noSurat: string;
  tanggal: string;
  tujuan: string;
  perihal: string;
  pj: string;
}

export interface PreviewLetter extends LetterPayload {
  sourceLineIndex: number;
  bidang: BidangCode;
  sifat: SifatCode;
  monthRoman: string;
  year: number;
  paddedUrut: string;
}

export interface SavedSuratDraft {
  perihal: string;
  bidang: BidangCode;
  sifat: SifatCode;
  tujuanBulk: string;
  updatedAt: string;
}

export const KODE_SV = "UNS27.21";
export const KODE_EM = "V21";

export const ROMAN_MONTHS = [
  "I",
  "II",
  "III",
  "IV",
  "V",
  "VI",
  "VII",
  "VIII",
  "IX",
  "X",
  "XI",
  "XII",
] as const;

export const SURAT_BIDANG_OPTIONS: readonly BidangOption[] = [
  {
    value: "K",
    label: "Ketua Umum (K)",
    shortLabel: "Ketum",
    badgeClass: "bg-slate-100 text-slate-700 border-slate-200",
  },
  {
    value: "WK",
    label: "Wakil Ketua Umum (WK)",
    shortLabel: "Waketum",
    badgeClass: "bg-blue-50 text-blue-700 border-blue-200",
  },
  {
    value: "SB",
    label: "Sekretaris Bendahara (SB)",
    shortLabel: "Sekbend",
    badgeClass: "bg-pink-50 text-pink-700 border-pink-200",
  },
  {
    value: "PO",
    label: "Pengembangan Organisasi Kewirausahaan (POK)",
    shortLabel: "POK",
    badgeClass: "bg-purple-50 text-purple-700 border-purple-200",
  },
  {
    value: "JN",
    label: "Jaringan (JN)",
    shortLabel: "Jaringan",
    badgeClass: "bg-cyan-50 text-cyan-800 border-cyan-200",
  },
  {
    value: "LB",
    label: "Litbang (LB)",
    shortLabel: "Litbang",
    badgeClass: "bg-amber-50 text-amber-800 border-amber-200",
  },
  {
    value: "MW",
    label: "Kemahasiswaan (MW)",
    shortLabel: "Mawa",
    badgeClass: "bg-emerald-50 text-emerald-800 border-emerald-200",
  },
  {
    value: "UU",
    label: "Umum (UU)",
    shortLabel: "Umum",
    badgeClass: "bg-rose-50 text-rose-700 border-rose-200",
  },
] as const;

export const SURAT_SIFAT_OPTIONS = [
  { value: "01" as SifatCode, label: "Internal (01)" },
  { value: "02" as SifatCode, label: "Eksternal (02)" },
] as const;

const VALID_BIDANG = new Set<string>(SURAT_BIDANG_OPTIONS.map((b) => b.value));

const ID_SHORT_DAYS = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"] as const;
const ID_SHORT_MONTHS = [
  "Jan",
  "Feb",
  "Mar",
  "Apr",
  "Mei",
  "Jun",
  "Jul",
  "Agu",
  "Sep",
  "Okt",
  "Nov",
  "Des",
] as const;

export function getInputDateFromDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function parseDateInput(
  dateStr: string
): { year: number; monthIndex: number; day: number } | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(dateStr.trim());
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  if (month < 1 || month > 12 || day < 1 || day > 31) return null;
  return { year, monthIndex: month - 1, day };
}

export function formatLetterDate(dateStr: string): string {
  const parsed = parseDateInput(dateStr);
  if (!parsed) return "";
  return `${String(parsed.day).padStart(2, "0")}/${String(
    parsed.monthIndex + 1
  ).padStart(2, "0")}/${parsed.year}`;
}

export function formatRealtimeDateParts(date: Date) {
  const dayName = ID_SHORT_DAYS[date.getDay()];
  const dayNum = String(date.getDate()).padStart(2, "0");
  const monthName = ID_SHORT_MONTHS[date.getMonth()];
  const year = date.getFullYear();
  const hours = String(date.getHours()).padStart(2, "0");
  const minutes = String(date.getMinutes()).padStart(2, "0");
  const seconds = String(date.getSeconds()).padStart(2, "0");
  return {
    fullDate: `${dayName}, ${dayNum} ${monthName} ${year}`,
    shortDate: `${dayNum} ${monthName} ${year}`,
    timeWithSeconds: `${hours}:${minutes}:${seconds}`,
    timeShort: `${hours}:${minutes}`,
  };
}

export function buildLetterNumber(params: {
  urut: number;
  bidang: BidangCode;
  sifat: SifatCode;
  monthIndex: number;
  year: number;
}) {
  const paddedUrut = String(params.urut).padStart(3, "0");
  const monthRoman = ROMAN_MONTHS[params.monthIndex] ?? "I";
  const noSurat = `${paddedUrut}/${KODE_SV}/${KODE_EM}.${params.bidang}${params.sifat}.${monthRoman}/${params.year}`;
  return { noSurat, paddedUrut, monthRoman };
}

export function generatePreviewLetters(params: {
  tujuanBulk: string;
  perihal: string;
  pj: string;
  bidang: BidangCode;
  sifat: SifatCode;
  tanggal: string;
  startNoUrut: number;
}): PreviewLetter[] {
  const parsedDate = parseDateInput(params.tanggal);
  if (!parsedDate) return [];

  const formattedTanggal = `${String(parsedDate.day).padStart(2, "0")}/${String(
    parsedDate.monthIndex + 1
  ).padStart(2, "0")}/${parsedDate.year}`;
  const rawLines = params.tujuanBulk.split(/\r?\n/);

  const results: PreviewLetter[] = [];
  let offset = 0;

  rawLines.forEach((rawLine, lineIndex) => {
    const trimmed = rawLine.trim();
    if (!trimmed) return;

    const currentUrut = params.startNoUrut + offset;
    offset += 1;

    const { noSurat, paddedUrut, monthRoman } = buildLetterNumber({
      urut: currentUrut,
      bidang: params.bidang,
      sifat: params.sifat,
      monthIndex: parsedDate.monthIndex,
      year: parsedDate.year,
    });

    results.push({
      no: currentUrut,
      noSurat,
      tanggal: formattedTanggal,
      tujuan: trimmed,
      perihal: params.perihal.trim(),
      pj: params.pj.trim(),
      sourceLineIndex: lineIndex,
      bidang: params.bidang,
      sifat: params.sifat,
      monthRoman,
      year: parsedDate.year,
      paddedUrut,
    });
  });

  return results;
}

export function toAppsScriptPayload(letters: PreviewLetter[]): LetterPayload[] {
  return letters.map(({ no, noSurat, tanggal, tujuan, perihal, pj }) => ({
    no,
    noSurat,
    tanggal,
    tujuan,
    perihal,
    pj,
  }));
}

export function getNextSequenceNumber(records: LetterRecord[]): number {
  if (records.length === 0) return 1;
  let maxNo = 0;
  for (const record of records) {
    const parsed = Number.parseInt(String(record.no ?? ""), 10);
    if (!Number.isNaN(parsed) && parsed > maxNo) {
      maxNo = parsed;
    }
  }
  return maxNo + 1;
}

export function parseLetterCodeMetadata(noSurat: string): {
  bidang: BidangCode | null;
  sifat: SifatCode | null;
} {
  if (!noSurat) return { bidang: null, sifat: null };
  const match = /\.([A-Z]{1,3})(01|02)\./i.exec(noSurat);
  if (!match) return { bidang: null, sifat: null };
  const rawBidang = match[1].toUpperCase();
  const rawSifat = match[2] as SifatCode;
  return {
    bidang: VALID_BIDANG.has(rawBidang) ? (rawBidang as BidangCode) : null,
    sifat: rawSifat,
  };
}

export function getBidangOption(code: BidangCode | null): BidangOption | null {
  if (!code) return null;
  return SURAT_BIDANG_OPTIONS.find((opt) => opt.value === code) ?? null;
}

export function formatDisplayRecordDate(raw: string): {
  dateText: string;
  timeText: string | null;
} {
  const trimmed = String(raw ?? "").trim();
  if (!trimmed) return { dateText: "-", timeText: null };

  if (/^\d{4}-\d{2}-\d{2}T/.test(trimmed)) {
    const parsed = new Date(trimmed);
    if (!Number.isNaN(parsed.getTime())) {
      const dd = String(parsed.getDate()).padStart(2, "0");
      const mm = String(parsed.getMonth() + 1).padStart(2, "0");
      const yyyy = parsed.getFullYear();
      const hasTime =
        parsed.getHours() !== 0 ||
        parsed.getMinutes() !== 0 ||
        parsed.getSeconds() !== 0;
      return {
        dateText: `${dd}/${mm}/${yyyy}`,
        timeText: hasTime
          ? `${String(parsed.getHours()).padStart(2, "0")}:${String(
              parsed.getMinutes()
            ).padStart(2, "0")}`
          : null,
      };
    }
  }

  return { dateText: trimmed, timeText: null };
}

export function countLettersInCurrentMonth(records: LetterRecord[]): number {
  const now = new Date();
  const currentMonth = now.getMonth() + 1;
  const currentYear = now.getFullYear();

  let count = 0;
  for (const item of records) {
    const tgl = String(item.tanggal ?? "").trim();
    if (/^\d{4}-\d{2}-\d{2}T/.test(tgl)) {
      const parsed = new Date(tgl);
      if (
        !Number.isNaN(parsed.getTime()) &&
        parsed.getMonth() + 1 === currentMonth &&
        parsed.getFullYear() === currentYear
      ) {
        count += 1;
      }
      continue;
    }
    const dmy = /^(\d{1,2})\/(\d{1,2})\/(\d{4})/.exec(tgl);
    if (dmy) {
      if (Number(dmy[2]) === currentMonth && Number(dmy[3]) === currentYear) {
        count += 1;
      }
      continue;
    }
    const ymd = /^(\d{4})-(\d{1,2})-(\d{1,2})$/.exec(tgl);
    if (ymd && Number(ymd[2]) === currentMonth && Number(ymd[1]) === currentYear) {
      count += 1;
    }
  }
  return count;
}

export function normalizeIncomingRecords(raw: unknown): LetterRecord[] {
  if (!Array.isArray(raw)) return [];
  return raw
    .filter(
      (item): item is Record<string, unknown> =>
        item !== null && typeof item === "object"
    )
    .map((item) => ({
      no:
        typeof item.no === "number" || typeof item.no === "string"
          ? item.no
          : "",
      noSurat: String(item.noSurat ?? ""),
      tanggal: String(item.tanggal ?? ""),
      tujuan: String(item.tujuan ?? ""),
      perihal: String(item.perihal ?? ""),
      pj: String(item.pj ?? ""),
    }));
}

export function formatCopyText(
  letters: Pick<LetterPayload, "noSurat" | "tujuan">[],
  mode: "numbers-only" | "with-destination"
): string {
  if (mode === "numbers-only") {
    return letters.map((item) => item.noSurat).join("\n");
  }
  return letters.map((item) => `${item.noSurat} — ${item.tujuan}`).join("\n");
}

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below
  }
  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "");
    textarea.style.position = "fixed";
    textarea.style.left = "-9999px";
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

// LocalStorage persistence for GenerateSurat PJ & unsaved draft
const KEY_SURAT_PJ = "websekre:surat-last-pj";
const KEY_SURAT_DRAFT = "websekre:surat-form-draft";

export function loadSavedSuratPj(): string {
  try {
    return localStorage.getItem(KEY_SURAT_PJ)?.trim() || "";
  } catch {
    return "";
  }
}

export function saveSuratPj(pj: string): void {
  const trimmed = pj.trim();
  if (!trimmed) return;
  try {
    localStorage.setItem(KEY_SURAT_PJ, trimmed);
  } catch {
    // Ignore storage errors
  }
}

export function loadSuratDraft(): SavedSuratDraft | null {
  try {
    const raw = localStorage.getItem(KEY_SURAT_DRAFT);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const c = parsed as Record<string, unknown>;
    const perihal = typeof c.perihal === "string" ? c.perihal : "";
    const tujuanBulk = typeof c.tujuanBulk === "string" ? c.tujuanBulk : "";
    if (!perihal.trim() && !tujuanBulk.trim()) return null;
    const bidang =
      typeof c.bidang === "string" && VALID_BIDANG.has(c.bidang)
        ? (c.bidang as BidangCode)
        : "WK";
    const sifat: SifatCode = c.sifat === "02" ? "02" : "01";
    return {
      perihal,
      bidang,
      sifat,
      tujuanBulk,
      updatedAt:
        typeof c.updatedAt === "string"
          ? c.updatedAt
          : new Date().toISOString(),
    };
  } catch {
    return null;
  }
}

export function saveSuratDraft(draft: Omit<SavedSuratDraft, "updatedAt">): void {
  try {
    if (!draft.perihal.trim() && !draft.tujuanBulk.trim()) {
      localStorage.removeItem(KEY_SURAT_DRAFT);
      return;
    }
    localStorage.setItem(
      KEY_SURAT_DRAFT,
      JSON.stringify({ ...draft, updatedAt: new Date().toISOString() })
    );
  } catch {
    // Ignore storage errors
  }
}

export function clearSuratDraft(): void {
  try {
    localStorage.removeItem(KEY_SURAT_DRAFT);
  } catch {
    // Ignore
  }
}
