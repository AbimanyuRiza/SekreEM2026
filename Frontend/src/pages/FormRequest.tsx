import { useEffect, useState } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { RadioGroup, RadioGroupItem } from "@/components/ui/radio-group";
import {
  FileText,
  Send,
  User,
  Calendar,
  MessageCircle,
  CheckCircle2,
  Loader2,
  MapPin,
  Copy,
  Check,
  RotateCcw,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getStoredUser } from "@/lib/auth";
import {
  CONTACT_PERSONS,
  SCRIPT_ENDPOINTS,
  buildWhatsAppUrl,
} from "@/lib/constants";
import { copyToClipboard, parseDateInput } from "@/lib/surat-utils";
import { toast } from "sonner";

const BIDANG_OPTIONS = [
  "Ketua",
  "Wakil Ketua",
  "Sekbend",
  "POK",
  "Mawa",
  "Jaringan",
  "Litbang",
  "Umum (External EM)",
] as const;

const PERIHAL_OPTIONS = [
  "Peminjaman Tempat",
  "Peminjaman Barang/Alat",
  "Undangan",
  "SIK (Surat Izin Kegiatan)",
  "Lainnya",
] as const;

const REQUEST_TYPE_OPTIONS = [
  "No. Surat/Sertifikat/Undangan",
  "No. Surat beserta isi Surat/Sertifikat/Undangan",
] as const;

const ID_LONG_MONTHS = [
  "Januari",
  "Februari",
  "Maret",
  "April",
  "Mei",
  "Juni",
  "Juli",
  "Agustus",
  "September",
  "Oktober",
  "November",
  "Desember",
];

function formatDateIndoSafe(dateStr: string): string {
  const parsed = parseDateInput(dateStr);
  if (!parsed) return "-";
  return `${parsed.day} ${ID_LONG_MONTHS[parsed.monthIndex]} ${parsed.year}`;
}

interface RequestFormState {
  nama: string;
  wa: string;
  jenisRequest: string;
  bidang: string;
  perihal: string;
  tujuan: string;
  kegiatan: string;
  tglPelaksanaan: string;
  deadline: string;
  lokasi: string;
}

const FORM_REQUEST_DRAFT_KEY = "websekre:form-request-draft";

const createInitialState = (): RequestFormState => ({
  nama: getStoredUser()?.name || "",
  wa: "",
  jenisRequest: "",
  bidang: "",
  perihal: "",
  tujuan: "",
  kegiatan: "",
  tglPelaksanaan: "",
  deadline: "",
  lokasi: "",
});

function loadInitialFormState(): RequestFormState {
  const defaults = createInitialState();
  try {
    const raw = localStorage.getItem(FORM_REQUEST_DRAFT_KEY);
    if (!raw) return defaults;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return defaults;
    const d = parsed as Partial<Record<keyof RequestFormState, unknown>>;
    return {
      nama: typeof d.nama === "string" && d.nama ? d.nama : defaults.nama,
      wa: typeof d.wa === "string" ? d.wa : "",
      jenisRequest: typeof d.jenisRequest === "string" ? d.jenisRequest : "",
      bidang: typeof d.bidang === "string" ? d.bidang : "",
      perihal: typeof d.perihal === "string" ? d.perihal : "",
      tujuan: typeof d.tujuan === "string" ? d.tujuan : "",
      kegiatan: typeof d.kegiatan === "string" ? d.kegiatan : "",
      tglPelaksanaan: typeof d.tglPelaksanaan === "string" ? d.tglPelaksanaan : "",
      deadline: typeof d.deadline === "string" ? d.deadline : "",
      lokasi: typeof d.lokasi === "string" ? d.lokasi : "",
    };
  } catch {
    return defaults;
  }
}

function hasAnyDraftContent(state: RequestFormState): boolean {
  return Boolean(
    state.wa.trim() ||
      state.jenisRequest ||
      state.bidang ||
      state.perihal ||
      state.tujuan.trim() ||
      state.kegiatan.trim() ||
      state.tglPelaksanaan ||
      state.deadline ||
      state.lokasi.trim()
  );
}

export default function FormRequest() {
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const [copiedWa, setCopiedWa] = useState(false);
  const [formData, setFormData] = useState<RequestFormState>(loadInitialFormState);

  // Auto-save form draft to localStorage so accidental refreshes never lose input
  useEffect(() => {
    if (isSuccess) return;
    try {
      if (hasAnyDraftContent(formData)) {
        localStorage.setItem(FORM_REQUEST_DRAFT_KEY, JSON.stringify(formData));
      } else {
        localStorage.removeItem(FORM_REQUEST_DRAFT_KEY);
      }
    } catch {
      // Ignore storage quota errors
    }
  }, [formData, isSuccess]);

  const handleResetForm = () => {
    try {
      localStorage.removeItem(FORM_REQUEST_DRAFT_KEY);
    } catch {
      // Ignore
    }
    setFormData(createInitialState());
    toast.info("Isian formulir direset.");
  };

  const handleChange = (field: keyof RequestFormState, value: string) => {
    setFormData((prev) => ({ ...prev, [field]: value }));
  };

  const buildWaMessage = (cpName: string) => {
    const lokasiText =
      formData.perihal === "Peminjaman Tempat"
        ? ` di *${formData.lokasi.trim()}*`
        : "";

    return `Halo ${cpName},

Aku *${formData.nama.trim()}* dengan nomor wa *${formData.wa.trim()}* mau request *${formData.jenisRequest}*

untuk acara proker bidang *${formData.bidang}*
dengan perihal/isi *${formData.perihal}*${lokasiText}
dengan tujuan surat *${formData.tujuan.trim() || "-"}*
dan untuk *${formData.kegiatan.trim() || "-"}*

pada tanggal *${formatDateIndoSafe(formData.tglPelaksanaan)}*
dengan maksimal tanggal surat *${formatDateIndoSafe(formData.deadline)}*`;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (
      !formData.nama.trim() ||
      !formData.wa.trim() ||
      !formData.jenisRequest ||
      !formData.bidang ||
      !formData.perihal ||
      !formData.deadline
    ) {
      toast.error("Harap lengkapi semua data yang bertanda bintang (*).");
      return;
    }

    if (formData.perihal === "Peminjaman Tempat" && !formData.lokasi.trim()) {
      toast.error("Harap isi nama tempat atau ruangan yang ingin dipinjam.");
      return;
    }

    setIsLoading(true);
    try {
      await fetch(SCRIPT_ENDPOINTS.FORM_REQUEST, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...formData,
          nama: formData.nama.trim(),
          wa: formData.wa.trim(),
          tujuan: formData.tujuan.trim(),
          kegiatan: formData.kegiatan.trim(),
          lokasi: formData.lokasi.trim(),
        }),
      });

      try {
        localStorage.removeItem(FORM_REQUEST_DRAFT_KEY);
      } catch {
        // Ignore
      }
      setIsSuccess(true);
      toast.success("Request berhasil dikirim ke sistem!");
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch (error) {
      console.error("[FormRequest] Error:", error);
      toast.error("Gagal mengirim data. Periksa koneksi internet Anda.");
    } finally {
      setIsLoading(false);
    }
  };

  const handleContactCP = (cpName: string, cpNumber: string) => {
    const url = buildWhatsAppUrl(cpNumber, buildWaMessage(cpName));
    window.open(url, "_blank", "noopener,noreferrer");
  };

  const handleCopyMessage = async () => {
    const ok = await copyToClipboard(buildWaMessage("Kak Sekum"));
    if (ok) {
      setCopiedWa(true);
      toast.success("Format pesan konfirmasi WA disalin!");
      window.setTimeout(() => setCopiedWa(false), 2000);
    } else {
      toast.error("Gagal menyalin pesan konfirmasi.");
    }
  };

  return (
    <MainLayout>
      <div className="max-w-3xl mx-auto animate-fade-in pb-10">
        {/* HEADER */}
        <div className="text-center mb-8 pt-2">
          <h1 className="text-3xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-600 mb-2 flex items-center justify-center gap-3">
            Form Request Surat
            <span className="text-2xl">📝</span>
          </h1>
          <p className="text-muted-foreground text-sm">
            Isi form Request Surat di bawah, data akan otomatis tercatat di
            sistem.
          </p>
        </div>

        <div className="card-pastel overflow-hidden shadow-xl border-white/50 bg-white/85 backdrop-blur-md rounded-3xl border">
          {/* === SCREEN 2: SUKSES & KONFIRMASI WA === */}
          {isSuccess ? (
            <div className="p-7 md:p-10 flex flex-col items-center text-center animate-scale-in">
              <div className="w-20 h-20 bg-green-100 rounded-full flex items-center justify-center mb-5 shadow-sm">
                <CheckCircle2 size={44} className="text-green-600" />
              </div>
              <h2 className="text-2xl font-bold text-gray-800 mb-2">
                Request Berhasil Disimpan! 🎉
              </h2>
              <p className="text-gray-600 max-w-md mb-6 text-sm leading-relaxed">
                Data kamu sudah masuk ke sistem. Silakan{" "}
                <strong>klik salah satu CP</strong> di bawah untuk konfirmasi
                via WhatsApp.
              </p>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 w-full mb-4">
                {CONTACT_PERSONS.map((cp) => (
                  <Button
                    key={cp.id}
                    type="button"
                    onClick={() => handleContactCP(cp.name, cp.phone)}
                    className="h-14 bg-gradient-to-r from-green-500 to-emerald-600 hover:opacity-90 rounded-2xl shadow-lg shadow-green-100 text-base font-bold text-white transition-transform hover:scale-[1.02]"
                  >
                    <MessageCircle className="mr-2" size={20} /> Chat {cp.name}
                  </Button>
                ))}
              </div>

              <Button
                type="button"
                variant="outline"
                onClick={handleCopyMessage}
                className="w-full sm:w-auto rounded-full border-baby-blue/50 text-foreground hover:bg-baby-blue/15 font-semibold"
              >
                {copiedWa ? (
                  <>
                    <Check size={16} className="mr-2 text-emerald-600" /> Format
                    Pesan Tersalin
                  </>
                ) : (
                  <>
                    <Copy size={16} className="mr-2" /> Salin Format Pesan WA
                  </>
                )}
              </Button>

              <Button
                type="button"
                variant="ghost"
                className="mt-5 text-muted-foreground hover:bg-transparent hover:text-pink-500"
                onClick={() => {
                  setIsSuccess(false);
                  setFormData(createInitialState());
                }}
              >
                Buat Request Lain
              </Button>
            </div>
          ) : (
            /* === SCREEN 1: FORM INPUT === */
            <form onSubmit={handleSubmit}>
              <div className="h-2 bg-gradient-to-r from-pink-300 via-purple-300 to-blue-300" />

              <div className="p-6 space-y-8">
                {/* SECTION: DATA DIRI */}
                <div className="space-y-4">
                  <div className="flex items-center justify-between border-b border-pink-100 pb-2">
                    <h3 className="text-lg font-bold text-pink-500 flex items-center gap-2">
                      <User size={20} /> Data Diri
                    </h3>
                    {hasAnyDraftContent(formData) && (
                      <button
                        type="button"
                        onClick={handleResetForm}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-muted-foreground hover:text-destructive transition-colors"
                      >
                        <RotateCcw size={13} /> Reset Form
                      </button>
                    )}
                  </div>
                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Siapa Namamu? <span className="text-red-500">*</span>
                      </label>
                      <Input
                        required
                        placeholder="Nama Panggilan/Lengkap"
                        value={formData.nama}
                        onChange={(e) => handleChange("nama", e.target.value)}
                        className="h-12 bg-white border-pink-100 focus:ring-pink-200 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Nomor WA Aktif <span className="text-red-500">*</span>
                      </label>
                      <Input
                        required
                        type="tel"
                        placeholder="08xxxxx / 628xxxxx"
                        value={formData.wa}
                        onChange={(e) => handleChange("wa", e.target.value)}
                        className="h-12 bg-white border-pink-100 focus:ring-pink-200 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION: DETAIL SURAT */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-purple-500 flex items-center gap-2 border-b border-purple-100 pb-2">
                    <FileText size={20} /> Detail Surat
                  </h3>

                  <div className="space-y-2">
                    <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                      Mau request apa nih?{" "}
                      <span className="text-red-500">*</span>
                    </label>
                    <RadioGroup
                      value={formData.jenisRequest}
                      onValueChange={(val) => handleChange("jenisRequest", val)}
                      className="grid grid-cols-1 md:grid-cols-2 gap-3"
                    >
                      {REQUEST_TYPE_OPTIONS.map((opt) => (
                        <label
                          key={opt}
                          htmlFor={opt}
                          className={cn(
                            "flex items-center space-x-3 border p-3.5 rounded-xl cursor-pointer transition-all hover:bg-purple-50",
                            formData.jenisRequest === opt
                              ? "border-purple-400 bg-purple-50 ring-1 ring-purple-200"
                              : "border-gray-200 bg-white"
                          )}
                        >
                          <RadioGroupItem
                            value={opt}
                            id={opt}
                            className="text-purple-500 border-purple-300"
                          />
                          <span className="text-sm w-full font-medium text-gray-700 leading-snug">
                            {opt}
                          </span>
                        </label>
                      ))}
                    </RadioGroup>
                  </div>

                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Proker Bidang Apa?{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.bidang}
                        onValueChange={(val) => handleChange("bidang", val)}
                      >
                        <SelectTrigger className="h-12 bg-white border-purple-100 rounded-xl">
                          <SelectValue placeholder="Pilih Bidang..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {BIDANG_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>

                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Perihal / Isi <span className="text-red-500">*</span>
                      </label>
                      <Select
                        value={formData.perihal}
                        onValueChange={(val) => handleChange("perihal", val)}
                      >
                        <SelectTrigger className="h-12 bg-white border-purple-100 rounded-xl">
                          <SelectValue placeholder="Pilih Perihal..." />
                        </SelectTrigger>
                        <SelectContent className="rounded-xl">
                          {PERIHAL_OPTIONS.map((opt) => (
                            <SelectItem key={opt} value={opt}>
                              {opt}
                            </SelectItem>
                          ))}
                        </SelectContent>
                      </Select>
                    </div>
                  </div>

                  {formData.perihal === "Peminjaman Tempat" && (
                    <div className="space-y-1.5 animate-fade-in">
                      <label className="text-xs font-bold text-purple-600 uppercase ml-1 flex items-center gap-1">
                        <MapPin size={14} /> Nama Tempat/Ruangan{" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <Input
                        required
                        placeholder="Misal: Ruangan Lab Jaringan, Teaching Factory, Mixed Reality, dll."
                        value={formData.lokasi}
                        onChange={(e) => handleChange("lokasi", e.target.value)}
                        className="h-12 bg-purple-50/50 border-purple-200 focus:ring-purple-300 rounded-xl"
                      />
                    </div>
                  )}

                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Tujuan Surat
                      </label>
                      <Input
                        placeholder="Yth. Siapa..."
                        value={formData.tujuan}
                        onChange={(e) => handleChange("tujuan", e.target.value)}
                        className="h-12 bg-white border-purple-100 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Nama Kegiatan/Acara
                      </label>
                      <Input
                        placeholder="Nama Acara..."
                        value={formData.kegiatan}
                        onChange={(e) =>
                          handleChange("kegiatan", e.target.value)
                        }
                        className="h-12 bg-white border-purple-100 rounded-xl"
                      />
                    </div>
                  </div>
                </div>

                {/* SECTION: WAKTU */}
                <div className="space-y-4">
                  <h3 className="text-lg font-bold text-blue-500 flex items-center gap-2 border-b border-blue-100 pb-2">
                    <Calendar size={20} /> Waktu Penting
                  </h3>
                  <div className="grid md:grid-cols-2 gap-5">
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-gray-500 uppercase ml-1">
                        Tanggal Pelaksanaan
                      </label>
                      <Input
                        type="date"
                        value={formData.tglPelaksanaan}
                        onChange={(e) =>
                          handleChange("tglPelaksanaan", e.target.value)
                        }
                        className="h-12 bg-white border-blue-100 rounded-xl"
                      />
                    </div>
                    <div className="space-y-1.5">
                      <label className="text-xs font-bold text-red-500 uppercase ml-1">
                        Deadline Request (H-1){" "}
                        <span className="text-red-500">*</span>
                      </label>
                      <Input
                        required
                        type="date"
                        value={formData.deadline}
                        onChange={(e) =>
                          handleChange("deadline", e.target.value)
                        }
                        className="h-12 bg-white border-red-200 focus:ring-red-200 rounded-xl"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* FOOTER */}
              <div className="p-6 pt-0 pb-8">
                <Button
                  type="submit"
                  disabled={isLoading}
                  className="w-full h-14 bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 rounded-2xl shadow-lg shadow-purple-200 text-white font-bold text-lg transition-transform active:scale-95 flex items-center justify-center gap-2"
                >
                  {isLoading ? (
                    <>
                      <Loader2 className="animate-spin" /> Sedang Mengirim...
                    </>
                  ) : (
                    <>
                      <Send size={20} /> Kirim Request Sekarang
                    </>
                  )}
                </Button>
              </div>
            </form>
          )}
        </div>
      </div>
    </MainLayout>
  );
}
