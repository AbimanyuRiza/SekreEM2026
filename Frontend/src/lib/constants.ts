export interface ContactPerson {
  id: "abimanyu" | "aldifa";
  name: string;
  role: string;
  phone: string; // International format without leading +
}

export const CONTACT_PERSONS: readonly ContactPerson[] = [
  {
    id: "abimanyu",
    name: "Abimanyu",
    role: "Sekretaris Umum",
    phone: "6282133751840",
  },
  {
    id: "aldifa",
    name: "Aldifa",
    role: "Ketua Divisi Sekretaris Umum",
    phone: "6285720243561",
  },
] as const;

export function buildWhatsAppUrl(phone: string, message?: string): string {
  const cleanPhone = phone.replace(/[^\d]/g, "");
  if (!message) {
    return `https://wa.me/${cleanPhone}`;
  }
  return `https://wa.me/${cleanPhone}?text=${encodeURIComponent(message)}`;
}

export interface DivisionConfig {
  value: string;
  label: string;
  color: string;
  badgeTextClass?: string;
}

export const DIVISIONS: readonly DivisionConfig[] = [
  { value: "wakahim", label: "Wakil Ketua Umum", color: "bg-purple-500" },
  { value: "sekretaris", label: "Sekretaris Umum", color: "bg-pink-500" },
  { value: "bendahara", label: "Bendahara Umum", color: "bg-yellow-500" },
  { value: "personalia", label: "Biro Personalia", color: "bg-blue-500" },
  { value: "ekraf", label: "Ekonomi Kreatif", color: "bg-green-500" },
  { value: "psdm", label: "PSDM", color: "bg-orange-500" },
  { value: "mikat", label: "Minat & Bakat", color: "bg-red-500" },
  { value: "humas", label: "Hubungan Masyarakat", color: "bg-teal-500" },
  { value: "sosma", label: "Sosial Masyarakat", color: "bg-indigo-500" },
  { value: "medinfo", label: "Media & Informasi", color: "bg-cyan-500" },
  { value: "rnd", label: "Riset & Data", color: "bg-gray-500" },
] as const;

export function getDivisionColor(division: string): string {
  return DIVISIONS.find((d) => d.value === division)?.color ?? "bg-gray-400";
}

export function getDivisionLabel(division: string): string {
  return DIVISIONS.find((d) => d.value === division)?.label ?? "Lainnya";
}

/**
 * Resolves division logo path from email.
 * NOTE: Checks "waketum" BEFORE "ketum" because "waketum" contains "ketum".
 */
export function getLogoByEmail(email?: string): string {
  const lower = (email ?? "").trim().toLowerCase();
  if (lower === "emailkomp@em.uns.ac.id") return "/favicon.ico";
  if (lower.includes("waketum")) return "/logo-waketum.png";
  if (lower.includes("ketum")) return "/logo-ketuaumum.png";
  if (lower.includes("sekum") || lower.includes("sekretaris")) return "/logo-sekum.png";
  if (lower.includes("bendum") || lower.includes("bendahara")) return "/logo-bendum.png";
  if (lower.includes("personalia")) return "/logo-personalia.png";
  if (lower.includes("ekraf")) return "/logo-ekraf.png";
  if (lower.includes("psdm")) return "/logo-psdm.png";
  if (lower.includes("mikat")) return "/logo-mikat.png";
  if (lower.includes("humas")) return "/logo-humas.png";
  if (lower.includes("sosma")) return "/logo-sosma.png";
  if (lower.includes("medinfo")) return "/logo-medinfo.png";
  if (lower.includes("rnd")) return "/logo-rnd.png";
  return "/placeholder.svg";
}

export function resolveDivisionKeyFromEmail(email?: string): string {
  const lower = (email ?? "").trim().toLowerCase();
  if (lower === "emailkomp@em.uns.ac.id" || lower.includes("admin")) return "all";
  if (lower.includes("waketum")) return "wakahim";
  if (lower.includes("ketum")) return "all";
  if (lower.includes("sekum") || lower.includes("sekretaris")) return "sekretaris";
  if (lower.includes("bendum") || lower.includes("bendahara")) return "bendahara";
  if (lower.includes("personalia")) return "personalia";
  if (lower.includes("ekraf")) return "ekraf";
  if (lower.includes("psdm")) return "psdm";
  if (lower.includes("mikat")) return "mikat";
  if (lower.includes("humas")) return "humas";
  if (lower.includes("sosma")) return "sosma";
  if (lower.includes("medinfo")) return "medinfo";
  if (lower.includes("rnd")) return "rnd";
  return "unknown";
}

export function getRoleDisplayLabel(email?: string): string {
  const lower = (email ?? "").trim().toLowerCase();
  if (lower === "emailkomp@em.uns.ac.id") return "Super Admin • Akses Penuh";
  if (lower.includes("waketum")) return "Admin Kalender • Waketum";
  if (lower.includes("ketum")) return "Admin Kalender • Ketum";
  if (lower.includes("sekum") || lower.includes("sekretaris")) {
    return "Akses Sekretaris Umum";
  }
  if (lower.includes("admin")) return "Administrator";
  return "Pengurus E-MAILKOMP 2026";
}

export const EXTERNAL_LINKS = {
  INVENTARIS: "https://invensekre.zaza.my.id/",
  YANMA: "https://yanma.vokasi.uns.ac.id/",
  CANVA_KENAL_ADMIN:
    "https://www.canva.com/design/DAGd0CetuYQ/T2RAFJYpDD4mWIterH_dFw/view",
} as const;

export const SCRIPT_ENDPOINTS = {
  FORM_REQUEST:
    import.meta.env.VITE_REQUEST_SCRIPT_URL ||
    "https://script.google.com/macros/s/AKfycbzyUE_BCEGzgFvYhOp3l64J4sHDdRqsyv3vZD0kZFhMVCsngocv28QzLjU-j7EAEiZc/exec",
  GENERATE_SURAT:
    import.meta.env.VITE_GENERATE_SCRIPT_URL ||
    "https://script.google.com/macros/s/AKfycbyt7onMCaqLNWJl6hKg2i26BRqM3HAGAIaMi4uWkU3Ls6uMs8_ctygTUyoEIfnP0jvl/exec",
} as const;
