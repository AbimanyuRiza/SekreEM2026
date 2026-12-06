import React, { useMemo } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Link } from "react-router-dom";
import { cn } from "@/lib/utils";
import { useProkers } from "@/hooks/useProkers";
import { isSekumUser } from "@/lib/auth";
import {
  CONTACT_PERSONS,
  EXTERNAL_LINKS,
  buildWhatsAppUrl,
  getDivisionColor,
  getDivisionLabel,
} from "@/lib/constants";
import {
  Calendar,
  FileText,
  FileBadge,
  PenTool,
  FileUp,
  FileDown,
  ClipboardCheck,
  Mail,
  File,
  List,
  MessageCircle,
  PackageOpen,
  ShieldPlus,
  FileSignature,
  ArrowRight,
  CalendarClock,
  ExternalLink,
} from "lucide-react";

function formatShortIndoDate(date: Date): string {
  return new Intl.DateTimeFormat("id-ID", {
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(date);
}

// --- KOMPONEN KARTU DASHBOARD ---
interface DashboardCardProps {
  icon: React.ReactNode;
  title: string;
  subtitle?: string;
  badge?: string;
  iconBg: string;
  to?: string;
  external?: boolean;
}

const DashboardCard = ({
  icon,
  title,
  subtitle,
  badge,
  iconBg,
  to,
  external,
}: DashboardCardProps) => {
  const styledIcon = React.cloneElement(icon as React.ReactElement, {
    className:
      "text-foreground group-hover:text-pink-pastel transition-colors duration-300",
    size: 28,
  });

  const content = (
    <div className="card-pastel p-6 h-full cursor-pointer group hover:shadow-card transition-all duration-300 border border-transparent hover:border-pink-pastel/30 flex flex-col justify-between">
      <div>
        <div className="flex items-start justify-between gap-2 mb-4">
          <div
            className={cn(
              "w-16 h-16 rounded-3xl flex items-center justify-center transition-transform duration-300 group-hover:scale-110",
              iconBg
            )}
          >
            {styledIcon}
          </div>
          {badge && (
            <span className="text-[10px] font-bold uppercase tracking-wide px-2.5 py-1 rounded-full bg-pink-pastel/25 text-foreground">
              {badge}
            </span>
          )}
          {external && !badge && (
            <ExternalLink
              size={15}
              className="text-muted-foreground/60 group-hover:text-pink-pastel transition-colors mt-1"
            />
          )}
        </div>
        <h3 className="font-bold text-foreground group-hover:text-pink-pastel transition-colors leading-snug">
          {title}
        </h3>
        {subtitle && (
          <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
            {subtitle}
          </p>
        )}
      </div>
    </div>
  );

  if (external && to) {
    return (
      <a
        href={to}
        target="_blank"
        rel="noopener noreferrer"
        className="block h-full"
      >
        {content}
      </a>
    );
  }

  if (to) {
    return (
      <Link to={to} className="block h-full">
        {content}
      </Link>
    );
  }

  return content;
};

// --- KOMPONEN SECTION WRAPPER ---
interface SectionProps {
  title: string;
  children: React.ReactNode;
}

const Section = ({ title, children }: SectionProps) => (
  <section className="mb-8 animate-fade-in">
    <div className="flex items-center gap-3 mb-4">
      <div className="section-indicator" />
      <h2 className="text-lg font-bold text-foreground">{title}</h2>
    </div>
    <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 lg:grid-cols-4 xl:grid-cols-5 gap-4 stagger-children">
      {children}
    </div>
  </section>
);

// --- HALAMAN UTAMA DASHBOARD ---
export default function Dashboard() {
  const isSekum = isSekumUser();
  const {
    data: prokers = [],
    isLoading: loadingProkers,
    isError: prokerError,
  } = useProkers();

  const upcomingProkers = useMemo(() => {
    const today = new Date();
    today.setHours(0, 0, 0, 0);

    return prokers
      .filter((item) => item.endDate.getTime() >= today.getTime())
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime())
      .slice(0, 3);
  }, [prokers]);

  return (
    <MainLayout>
      <div className="max-w-7xl mx-auto pb-10">
        {/* === Agenda Proker Terdekat (Live Summary) === */}
        <section className="mb-8 animate-fade-in">
          <div className="card-pastel p-5 md:p-6 bg-gradient-to-r from-baby-blue/15 via-white to-pink-pastel/15 border border-baby-blue/25">
            <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
              <div className="flex items-center gap-3">
                <div className="w-10 h-10 rounded-2xl bg-lavender flex items-center justify-center text-foreground shadow-sm">
                  <CalendarClock size={20} />
                </div>
                <div>
                  <h2 className="text-base md:text-lg font-bold text-foreground">
                    Agenda Proker Terdekat
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    Jadwal kegiatan E-MAILKOMP yang sedang berlangsung atau akan datang
                  </p>
                </div>
              </div>
              <Link
                to="/calendar"
                className="inline-flex items-center gap-1.5 text-xs font-bold px-3.5 py-2 rounded-full bg-white hover:bg-pink-pastel/20 text-foreground border border-border/60 transition-colors"
              >
                Lihat Kalender <ArrowRight size={14} />
              </Link>
            </div>

            {loadingProkers ? (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {[0, 1, 2].map((idx) => (
                  <div
                    key={idx}
                    className="h-20 rounded-2xl bg-white/70 animate-pulse border border-border/40"
                  />
                ))}
              </div>
            ) : prokerError ? (
              <div className="rounded-2xl bg-white/80 border border-border/50 px-4 py-3 text-xs text-muted-foreground">
                Ringkasan agenda sedang tidak dapat dimuat. Buka halaman{" "}
                <Link to="/calendar" className="font-bold text-pink-pastel underline">
                  Kalender Proker
                </Link>{" "}
                untuk mencoba ulang.
              </div>
            ) : upcomingProkers.length === 0 ? (
              <div className="rounded-2xl bg-white/80 border border-border/50 px-4 py-3 text-xs text-muted-foreground flex flex-wrap items-center justify-between gap-2">
                <span>Belum ada agenda proker mendatang yang tercatat di kalender.</span>
                <Link
                  to="/calendar"
                  className="font-bold text-pink-pastel hover:underline"
                >
                  Tambah Proker →
                </Link>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {upcomingProkers.map((item) => {
                  const sameDay = item.startDateStr === item.endDateStr;
                  return (
                    <Link
                      key={item.id}
                      to="/calendar"
                      className="rounded-2xl bg-white/90 hover:bg-white p-3.5 border border-border/50 hover:border-pink-pastel/40 transition-all shadow-sm flex flex-col justify-between gap-2 group"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <span className="inline-flex items-center gap-1.5 text-[11px] font-bold px-2.5 py-0.5 rounded-full bg-muted text-foreground">
                          <span
                            className={cn(
                              "w-2 h-2 rounded-full shrink-0",
                              getDivisionColor(item.division)
                            )}
                          />
                          {getDivisionLabel(item.division)}
                        </span>
                      </div>
                      <div>
                        <p className="font-bold text-sm text-foreground group-hover:text-pink-pastel transition-colors line-clamp-1">
                          {item.name}
                        </p>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          {sameDay
                            ? formatShortIndoDate(item.startDate)
                            : `${formatShortIndoDate(item.startDate)} – ${formatShortIndoDate(item.endDate)}`}
                        </p>
                      </div>
                    </Link>
                  );
                })}
              </div>
            )}
          </div>
        </section>

        {/* === General Info === */}
        <Section title="Informasi Umum">
          <DashboardCard
            icon={<Calendar />}
            title="Kalender Proker 2026"
            subtitle="Jadwal & timeline kegiatan divisi"
            iconBg="bg-lavender"
            to="/calendar"
          />
          <DashboardCard
            icon={<FileText />}
            title="Kenal Administrasi"
            subtitle="SOP, format dokumen & slide Canva"
            iconBg="bg-soft-peach"
            to="/kenal-administrasi"
          />
          <DashboardCard
            icon={<FileBadge />}
            title="SOP Perizinan Proposal"
            subtitle="Alur SIK, TTD internal & Yanma"
            iconBg="bg-pink-pastel"
            to="/sop/perizinan"
          />
          <DashboardCard
            icon={<PackageOpen />}
            title="Inventarisasi"
            subtitle="Cek & pinjam inventaris sekre"
            iconBg="bg-baby-blue"
            to={EXTERNAL_LINKS.INVENTARIS}
            external
          />
        </Section>

        {/* === Template Nyekre === */}
        <Section title="Seputar Template Nyekre">
          <DashboardCard
            icon={<PenTool />}
            title="Notulensi"
            iconBg="bg-pink-pastel"
            to="/template/notulensi"
          />
          <DashboardCard
            icon={<FileUp />}
            title="Proposal"
            iconBg="bg-soft-peach"
            to="/template/proposal"
          />
          <DashboardCard
            icon={<FileDown />}
            title="LPJ"
            iconBg="bg-baby-blue"
            to="/template/lpj"
          />
          <DashboardCard
            icon={<ClipboardCheck />}
            title="Presensi"
            iconBg="bg-pink-pastel"
            to="/template/presensi"
          />
          <DashboardCard
            icon={<Mail />}
            title="Persuratan"
            iconBg="bg-lavender"
            to="/template/persuratan"
          />
          <DashboardCard
            icon={<ShieldPlus />}
            title="ARK"
            subtitle="Analisis Risiko Kegiatan"
            iconBg="bg-soft-peach"
            to="/template/ARK"
          />
        </Section>

        {/* === Request Surat === */}
        <Section title="Permintaan Surat">
          <DashboardCard
            icon={<File />}
            title="SOP Request Surat"
            subtitle="Langkah & template konfirmasi WA"
            iconBg="bg-soft-peach"
            to="/sop-request"
          />
          <DashboardCard
            icon={<List />}
            title="Form Request"
            subtitle="Ajukan pembuatan surat ke Sekum"
            iconBg="bg-baby-blue"
            to="/form-request"
          />
          {isSekum && (
            <DashboardCard
              icon={<FileSignature />}
              title="Generate Surat"
              subtitle="Buat & arsipkan nomor surat resmi"
              badge="Sekum"
              iconBg="bg-pink-pastel"
              to="/generate-surat"
            />
          )}
        </Section>

        {/* === Contact Person === */}
        <Section title="Kontak Person WhatsApp">
          {CONTACT_PERSONS.map((cp) => (
            <DashboardCard
              key={cp.id}
              icon={<MessageCircle />}
              title={`Chat ${cp.name}`}
              subtitle={cp.role}
              iconBg="bg-whatsapp-pastel"
              to={buildWhatsAppUrl(
                cp.phone,
                `Halo ${cp.name}, aku mau tanya dong tentang administrasi WebSekre.`
              )}
              external
            />
          ))}
        </Section>
      </div>
    </MainLayout>
  );
}
