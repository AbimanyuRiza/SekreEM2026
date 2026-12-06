import { MainLayout } from "@/components/layout/MainLayout";
import { RobotMascot } from "@/components/common/RobotMascot";
import { Building2, FileCheck, Send, ArrowLeft } from "lucide-react";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";

const steps = [
  {
    number: 1,
    title: "Pastikan SIK Sudah Terbit",
    description:
      "Surat Izin Kegiatan (SIK) adalah syarat MUTLAK. Pastikan sudah terbit sebelum mengajukan ruangan.",
    icon: <FileCheck size={28} />,
    iconBoxClass: "bg-baby-blue/30",
    robotPosition: "left" as const,
  },
  {
    number: 2,
    title: "Ajukan Surat Peminjaman",
    description:
      "Buat surat ditujukan ke: Bagian Umum Sekolah Vokasi & Wakil Dekan III.",
    icon: <Send size={28} />,
    iconBoxClass: "bg-pink-pastel/30",
    robotPosition: "right" as const,
  },
  {
    number: 3,
    title: "Lampirkan Dokumen",
    description:
      "Surat harus ditandatangani Ketua Kegiatan & Ketua Ormawa, serta dilampiri SIK. Namun jika hanya meminjam ruangan di area prodi, tanpa SIK tidak masalah.",
    icon: <Building2 size={28} />,
    iconBoxClass: "bg-lavender/40",
    robotPosition: "left" as const,
  },
];

export default function SOPPeminjamanRuang() {
  return (
    <MainLayout>
      <div className="max-w-4xl mx-auto animate-fade-in pb-10">
        {/* Tombol Back */}
        <div className="mb-6">
          <Link
            to="/kenal-administrasi"
            className="inline-flex items-center gap-2 text-muted-foreground hover:text-pink-pastel transition-colors font-medium"
          >
            <ArrowLeft size={20} /> Kembali ke Menu
          </Link>
        </div>

        <div className="text-center mb-12">
          <h1 className="text-3xl font-bold text-pink-pastel mb-2 flex items-center justify-center gap-3">
            Alur Peminjaman Ruang 🏫
          </h1>
          <p className="text-muted-foreground">
            Prosedur peminjaman fasilitas di Sekolah Vokasi
          </p>
        </div>

        <div className="relative space-y-8">
          <div className="absolute left-1/2 top-0 bottom-0 w-0.5 bg-gradient-to-b from-baby-blue via-pink-pastel to-lavender -translate-x-1/2 hidden md:block" />
          {steps.map((step, index) => (
            <div
              key={step.number}
              className={cn(
                "flex items-center gap-6 animate-fade-in flex-col",
                step.robotPosition === "right"
                  ? "md:flex-row-reverse"
                  : "md:flex-row"
              )}
              style={{ animationDelay: `${index * 0.08}s` }}
            >
              <div className="flex-shrink-0 hidden md:block">
                <RobotMascot variant="blue" emotion="pointing" />
              </div>
              <div className="flex-1 w-full max-w-md">
                <div className="card-pastel p-6 relative hover:scale-[1.02] transition-transform duration-300">
                  <div className="absolute -top-3 -left-3 w-10 h-10 bg-gradient-to-br from-baby-blue to-pink-pastel rounded-2xl flex items-center justify-center shadow-button text-white font-bold">
                    {step.number}
                  </div>
                  <div className="flex items-start gap-4 pt-2">
                    <div
                      className={cn(
                        "w-14 h-14 rounded-2xl flex items-center justify-center flex-shrink-0 text-foreground",
                        step.iconBoxClass
                      )}
                    >
                      {step.icon}
                    </div>
                    <div>
                      <h3 className="font-bold text-foreground mb-1.5">
                        {step.title}
                      </h3>
                      <p className="text-sm text-muted-foreground leading-relaxed">
                        {step.description}
                      </p>
                    </div>
                  </div>
                </div>
              </div>
              <div className="flex-shrink-0 w-20 hidden md:block" />
            </div>
          ))}
        </div>
      </div>
    </MainLayout>
  );
}
