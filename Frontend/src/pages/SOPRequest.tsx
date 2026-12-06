import { MainLayout } from "@/components/layout/MainLayout";
import { RobotMascot } from "@/components/common/RobotMascot";
import { copyToClipboard } from "@/lib/surat-utils";
import { cn } from "@/lib/utils";
import {
  Globe,
  MousePointer,
  FileText,
  MessageCircle,
  UserCheck,
  FileCheck,
  PenLine,
  Copy,
  Check,
  ArrowRight,
} from "lucide-react";
import { useState } from "react";
import { Link } from "react-router-dom";
import { toast } from "sonner";

const TEMPLATE_CHAT =
  "Aku .... dari divisi .... mau meminta surat (perihal atau isi) untuk .... dan sudah mengisi Form Request di WebSekre.";

const steps = [
  {
    number: 1,
    title: "Membuka Web Sekretaris",
    description:
      "Akses halaman WebSekre E-MAILKOMP untuk memulai proses request surat.",
    icon: <Globe size={24} />,
    iconBoxClass: "bg-baby-blue/30 text-blue-600",
  },
  {
    number: 2,
    title: "Memilih Menu Request Surat",
    description:
      "Buka menu Form Request dan pilih jenis surat yang diperlukan sesuai kebutuhan.",
    icon: <MousePointer size={24} />,
    iconBoxClass: "bg-soft-peach/50 text-orange-600",
  },
  {
    number: 3,
    title: "Mengisi Form Request di Web",
    description:
      "Lengkapi formulir request dengan data kegiatan, tujuan, dan deadline yang akurat.",
    icon: <FileText size={24} />,
    iconBoxClass: "bg-pink-pastel/30 text-pink-600",
  },
  {
    number: 4,
    title: "Konfirmasi Request via Template Chat",
    description:
      "Konfirmasi request ke Contact Person Sekretaris melalui tombol WhatsApp yang tersedia.",
    icon: <MessageCircle size={24} />,
    iconBoxClass: "bg-lavender/40 text-lavender-dark",
  },
  {
    number: 5,
    title: "Contact Person Memproses Request",
    description:
      "Contact Person meninjau, menyetujui, dan memproses pembuatan nomor & dokumen surat.",
    icon: <UserCheck size={24} />,
    iconBoxClass: "bg-baby-blue/30 text-blue-600",
  },
  {
    number: 6,
    title: "Surat Selesai Dibuat",
    description:
      "Surat request selesai dibuat oleh Sekum dan siap digunakan untuk kegiatan.",
    icon: <FileCheck size={24} />,
    iconBoxClass: "bg-emerald-100 text-emerald-600",
  },
  {
    number: 7,
    title: "Meminta Tanda Tangan",
    description:
      "Minta tanda tangan dari pihak yang bersangkutan sebelum surat dikirimkan.",
    icon: <PenLine size={24} />,
    iconBoxClass: "bg-pink-pastel/30 text-pink-600",
  },
];

export default function SOPRequest() {
  const [copied, setCopied] = useState(false);

  const handleCopyTemplate = async () => {
    const ok = await copyToClipboard(TEMPLATE_CHAT);
    if (ok) {
      setCopied(true);
      toast.success("Template chat konfirmasi berhasil disalin!");
      window.setTimeout(() => setCopied(false), 2000);
    } else {
      toast.error("Gagal menyalin template chat.");
    }
  };

  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto animate-fade-in pb-10">
        {/* Page Header */}
        <div className="text-center mb-10">
          <h1 className="text-3xl font-bold text-pink-pastel mb-2 flex items-center justify-center gap-3">
            SOP Request Surat
            <span className="text-2xl">📮</span>
          </h1>
          <p className="text-muted-foreground">
            Panduan lengkap untuk melakukan request surat melalui Sekretaris
          </p>
        </div>

        {/* Template Chat Card */}
        <div className="card-pastel p-6 mb-10 border-l-4 border-baby-blue">
          <div className="flex flex-col sm:flex-row sm:items-start gap-4">
            <MessageCircle
              size={24}
              className="text-baby-blue flex-shrink-0 mt-1"
            />
            <div className="flex-1 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h3 className="font-bold text-foreground">
                  Template Chat Konfirmasi
                </h3>
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    onClick={handleCopyTemplate}
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3 py-1.5 rounded-full bg-baby-blue/25 hover:bg-baby-blue/40 text-foreground transition-colors"
                  >
                    {copied ? <Check size={14} /> : <Copy size={14} />}
                    {copied ? "Tersalin!" : "Salin Template"}
                  </button>
                  <Link
                    to="/form-request"
                    className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-1.5 rounded-full bg-gradient-to-r from-baby-blue to-pink-pastel text-white shadow-sm hover:opacity-95 transition-opacity"
                  >
                    Buka Form Request <ArrowRight size={14} />
                  </Link>
                </div>
              </div>
              <p className="text-muted-foreground italic bg-muted/50 p-3.5 rounded-xl text-sm leading-relaxed">
                &ldquo;{TEMPLATE_CHAT}&rdquo;
              </p>
            </div>
          </div>
        </div>

        {/* Steps */}
        <div className="space-y-6">
          {steps.map((step, index) => (
            <div
              key={step.number}
              className={cn(
                "flex items-start gap-4 md:gap-6 animate-fade-in",
                index % 2 === 0 ? "md:flex-row" : "md:flex-row-reverse"
              )}
              style={{ animationDelay: `${index * 0.08}s` }}
            >
              {/* Robot */}
              <div className="hidden md:flex items-center justify-center w-20 flex-shrink-0">
                <RobotMascot variant="pink" />
              </div>

              {/* Step Number */}
              <div className="flex-shrink-0">
                <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-baby-blue to-pink-pastel flex items-center justify-center shadow-button">
                  <span className="text-white font-bold">{step.number}</span>
                </div>
              </div>

              {/* Content */}
              <div className="flex-1 card-pastel p-5 hover:scale-[1.01] transition-transform">
                <div className="flex items-start gap-4">
                  <div
                    className={cn(
                      "w-12 h-12 rounded-xl flex items-center justify-center flex-shrink-0",
                      step.iconBoxClass
                    )}
                  >
                    {step.icon}
                  </div>
                  <div>
                    <h3 className="font-bold text-foreground mb-1">
                      {step.title}
                    </h3>
                    <p className="text-sm text-muted-foreground leading-relaxed">
                      {step.description}
                    </p>
                  </div>
                </div>
              </div>

              {/* Spacer */}
              <div className="hidden md:block w-20 flex-shrink-0" />
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
