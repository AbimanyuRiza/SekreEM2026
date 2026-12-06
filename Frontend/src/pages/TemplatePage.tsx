import { MainLayout } from "@/components/layout/MainLayout";
import { FolderOpen, ExternalLink, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Link, useParams } from "react-router-dom";

interface TemplateInfo {
  title: string;
  description: string;
  link: string;
  isDoc?: boolean;
}

const templateData: Record<string, TemplateInfo> = {
  notulensi: {
    title: "Template Notulensi",
    description: "Template notulensi rapat organisasi",
    link: "https://drive.google.com/drive/folders/1maI41dzuvG57LRhscGHKox6_ZuiC9yEe",
  },
  proposal: {
    title: "Template Proposal",
    description: "Template proposal kegiatan",
    link: "https://drive.google.com/drive/folders/1GjVfXBOe1FfC386of3uE9TxPKvhiMLEN",
  },
  lpj: {
    title: "Template LPJ",
    description: "Template Laporan Pertanggungjawaban",
    link: "https://drive.google.com/drive/folders/1mzCMgWFHGQvbf7fylzoNn-KYtCqWewYT",
  },
  presensi: {
    title: "Template Presensi",
    description: "Template daftar hadir kegiatan",
    link: "https://drive.google.com/drive/folders/1ETXnpPUC24SFByfd1ihi7Ct1l5_5j1p4",
  },
  persuratan: {
    title: "Template Persuratan",
    description: "Template surat-menyurat organisasi",
    link: "https://drive.google.com/drive/folders/1MuNlsZ3y30lzK-UoclyJGUZz8p4cZxuE",
  },
  ark: {
    title: "Template ARK",
    description: "Template Analisis Risiko Kegiatan",
    link: "https://docs.google.com/document/d/1Q7pP-WHcQO390wJc3wXsZ231qpFfXaP_/edit?usp=sharing&ouid=117447629839833109359&rtpof=true&sd=true",
    isDoc: true,
  },
};

export default function TemplatePage() {
  const { type } = useParams();
  const normalizedKey = (type || "notulensi").toLowerCase();
  const template = templateData[normalizedKey];

  if (!template) {
    return (
      <MainLayout>
        <div className="max-w-md mx-auto text-center py-20 space-y-4">
          <div className="card-pastel p-8 space-y-4">
            <h1 className="text-xl font-bold text-foreground">
              Template Tidak Ditemukan
            </h1>
            <p className="text-sm text-muted-foreground">
              Jenis template{" "}
              <span className="font-mono font-semibold">{type}</span> tidak
              tersedia.
            </p>
            <Button
              asChild
              className="rounded-full bg-gradient-to-r from-baby-blue to-pink-pastel text-white"
            >
              <Link to="/dashboard">
                <ArrowLeft size={16} className="mr-2" />
                Kembali ke Dashboard
              </Link>
            </Button>
          </div>
        </div>
      </MainLayout>
    );
  }

  return (
    <MainLayout>
      <div className="max-w-2xl mx-auto animate-fade-in pb-10">
        <div className="mb-5">
          <Link
            to="/dashboard"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-pink-pastel transition-colors font-medium text-sm"
          >
            <ArrowLeft size={18} /> Kembali ke Dashboard
          </Link>
        </div>

        {/* Card */}
        <div className="card-pastel overflow-hidden">
          {/* Header */}
          <div className="bg-gradient-to-r from-lavender/35 to-baby-blue/35 p-6 flex items-center gap-4">
            <div className="w-14 h-14 bg-white/80 rounded-2xl flex items-center justify-center shadow-sm">
              <FolderOpen size={28} className="text-baby-blue" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-foreground">
                {template.title}
              </h1>
              <p className="text-sm text-muted-foreground">
                {template.description}
              </p>
            </div>
          </div>

          {/* Content */}
          <div className="p-6">
            <div className="bg-muted/50 rounded-2xl p-4 mb-6">
              <p className="text-sm text-muted-foreground mb-2">
                Klik tombol di bawah untuk membuka{" "}
                {template.isDoc ? "dokumen Google Docs" : "folder Google Drive"}{" "}
                yang berisi template {template.title.replace("Template ", "")}.
              </p>
              <p className="text-xs text-muted-foreground/70 break-all font-mono">
                {template.link}
              </p>
            </div>

            <Button
              asChild
              className="w-full h-14 bg-lavender hover:bg-lavender/90 text-foreground font-bold rounded-2xl shadow-sm"
            >
              <a
                href={template.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-center gap-2"
              >
                <FolderOpen size={20} />
                {template.isDoc
                  ? "Buka di Google Docs"
                  : "Buka di Google Drive"}
                <ExternalLink size={18} />
              </a>
            </Button>
          </div>
        </div>
      </div>
    </MainLayout>
  );
}
