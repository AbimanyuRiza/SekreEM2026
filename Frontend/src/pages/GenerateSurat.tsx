import { useState, useEffect, useMemo, useCallback, useRef } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { RealtimeClock } from "@/components/common/RealtimeClock";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from "@/components/ui/dialog";
import {
  FileText,
  Save,
  Info,
  RefreshCw,
  Layers,
  User,
  PenTool,
  Hash,
  Copy,
  Check,
  Search,
  X,
  Maximize2,
  Minimize2,
  AlertTriangle,
  CheckCircle2,
  Wifi,
  WifiOff,
  Loader2,
  RotateCcw,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Eye,
  Database,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { getStoredUser } from "@/lib/auth";
import { SCRIPT_ENDPOINTS } from "@/lib/constants";
import {
  BidangCode,
  KODE_EM,
  KODE_SV,
  LetterRecord,
  PreviewLetter,
  SavedSuratDraft,
  SifatCode,
  SURAT_BIDANG_OPTIONS,
  SURAT_SIFAT_OPTIONS,
  buildLetterNumber,
  clearSuratDraft,
  copyToClipboard,
  countLettersInCurrentMonth,
  formatCopyText,
  formatDisplayRecordDate,
  formatLetterDate,
  generatePreviewLetters,
  getBidangOption,
  getInputDateFromDate,
  getNextSequenceNumber,
  loadSavedSuratPj,
  loadSuratDraft,
  normalizeIncomingRecords,
  parseDateInput,
  parseLetterCodeMetadata,
  saveSuratDraft,
  saveSuratPj,
  toAppsScriptPayload,
} from "@/lib/surat-utils";
import { toast } from "sonner";

type ConnectionStatus = "loading" | "connected" | "error";
type WorkspaceTab = "preview" | "riwayat";

const ITEMS_PER_PAGE = 20;

export default function GenerateSurat() {
  const [riwayatSurat, setRiwayatSurat] = useState<LetterRecord[]>([]);
  const [connectionStatus, setConnectionStatus] =
    useState<ConnectionStatus>("loading");
  const [hasLoadedArchive, setHasLoadedArchive] = useState(false);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);

  // Form states
  const [tanggal, setTanggal] = useState<string>(() =>
    getInputDateFromDate(new Date())
  );
  const [perihal, setPerihal] = useState("");
  const [pj, setPj] = useState<string>(
    () => loadSavedSuratPj() || getStoredUser()?.name || ""
  );
  const [bidang, setBidang] = useState<BidangCode>("WK");
  const [sifat, setSifat] = useState<SifatCode>("01");
  const [tujuanBulk, setTujuanBulk] = useState("");

  // Draft recovery state
  const [pendingDraft, setPendingDraft] = useState<SavedSuratDraft | null>(() =>
    loadSuratDraft()
  );
  const draftAutoSaveReady = useRef(false);

  // Workspace view states
  const [activeTab, setActiveTab] = useState<WorkspaceTab>("preview");
  const [isTableExpanded, setIsTableExpanded] = useState(false);

  // Confirmation modal & Anti-Bentrok states
  const [isConfirmOpen, setIsConfirmOpen] = useState(false);
  const [isCheckingCollision, setIsCheckingCollision] = useState(false);
  const [collisionNotice, setCollisionNotice] = useState<string | null>(null);
  const [lastSavedBatch, setLastSavedBatch] = useState<PreviewLetter[] | null>(
    null
  );

  // Copy feedback
  const [copiedKey, setCopiedKey] = useState<string | null>(null);

  // Archive filters & pagination
  const [searchQuery, setSearchQuery] = useState("");
  const [filterBidang, setFilterBidang] = useState<string>("ALL");
  const [filterSifat, setFilterSifat] = useState<string>("ALL");
  const [currentPage, setCurrentPage] = useState(1);

  const topAnchorRef = useRef<HTMLDivElement>(null);

  const triggerCopyFeedback = useCallback(async (key: string, text: string, label: string) => {
    const ok = await copyToClipboard(text);
    if (ok) {
      setCopiedKey(key);
      toast.success(label);
      window.setTimeout(() => {
        setCopiedKey((prev) => (prev === key ? null : prev));
      }, 1800);
    } else {
      toast.error("Gagal menyalin ke clipboard.");
    }
  }, []);

  // Raw fetch helper returning fresh normalized records
  const fetchLatestRecords = useCallback(async (): Promise<LetterRecord[]> => {
    const cacheBustUrl = `${SCRIPT_ENDPOINTS.GENERATE_SURAT}?t=${Date.now()}`;
    const response = await fetch(cacheBustUrl, { cache: "no-store" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }
    const raw: unknown = await response.json();
    if (!Array.isArray(raw)) {
      throw new Error("Format respons Spreadsheet tidak valid.");
    }
    return normalizeIncomingRecords(raw);
  }, []);

  const fetchRiwayat = useCallback(
    async (options?: { silent?: boolean }): Promise<LetterRecord[] | null> => {
      const silent = options?.silent ?? false;
      if (!silent) {
        setIsRefreshing(true);
        if (!hasLoadedArchive) {
          setConnectionStatus("loading");
        }
      }
      try {
        const records = await fetchLatestRecords();
        setRiwayatSurat(records);
        setConnectionStatus("connected");
        setHasLoadedArchive(true);
        return records;
      } catch (error) {
        console.error("[GenerateSurat] Gagal memuat riwayat Spreadsheet:", error);
        setConnectionStatus("error");
        if (!silent) {
          toast.error("Gagal menyinkronkan data dari Google Sheets.");
        }
        return null;
      } finally {
        if (!silent) {
          setIsRefreshing(false);
        }
      }
    },
    [fetchLatestRecords, hasLoadedArchive]
  );

  // Initial archive load
  useEffect(() => {
    fetchRiwayat();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Persist PJ whenever edited
  useEffect(() => {
    if (pj.trim()) {
      saveSuratPj(pj);
    }
  }, [pj]);

  // Persist draft after initial mount (avoid clobbering recoverable draft before user acts)
  useEffect(() => {
    if (!draftAutoSaveReady.current) {
      if (!pendingDraft) {
        draftAutoSaveReady.current = true;
      }
      return;
    }
    saveSuratDraft({ perihal, bidang, sifat, tujuanBulk });
  }, [perihal, bidang, sifat, tujuanBulk, pendingDraft]);

  const handleRestoreDraft = () => {
    if (!pendingDraft) return;
    setPerihal(pendingDraft.perihal);
    setBidang(pendingDraft.bidang);
    setSifat(pendingDraft.sifat);
    setTujuanBulk(pendingDraft.tujuanBulk);
    setPendingDraft(null);
    draftAutoSaveReady.current = true;
    toast.success("Draf sebelumnya berhasil dipulihkan.");
  };

  const handleDiscardDraft = () => {
    clearSuratDraft();
    setPendingDraft(null);
    draftAutoSaveReady.current = true;
  };

  // Next sequence number from archive
  const startNoUrut = useMemo(
    () => getNextSequenceNumber(riwayatSurat),
    [riwayatSurat]
  );

  // Current month stats
  const currentMonthCount = useMemo(
    () => countLettersInCurrentMonth(riwayatSurat),
    [riwayatSurat]
  );

  // Active pattern preview segments
  const patternParts = useMemo(() => {
    const parsed = parseDateInput(tanggal);
    const now = new Date();
    const monthIndex = parsed ? parsed.monthIndex : now.getMonth();
    const year = parsed ? parsed.year : now.getFullYear();
    return {
      ...buildLetterNumber({
        urut: startNoUrut,
        bidang,
        sifat,
        monthIndex,
        year,
      }),
      year,
      displayDate: formatLetterDate(tanggal) || "-",
    };
  }, [tanggal, startNoUrut, bidang, sifat]);

  // Real-time preview generation
  const generatedLetters = useMemo(
    () =>
      generatePreviewLetters({
        tujuanBulk,
        perihal,
        pj,
        bidang,
        sifat,
        tanggal,
        startNoUrut,
      }),
    [tujuanBulk, perihal, pj, bidang, sifat, tanggal, startNoUrut]
  );

  const handleRemovePreviewLine = (sourceLineIndex: number) => {
    const lines = tujuanBulk.split(/\r?\n/);
    if (sourceLineIndex < 0 || sourceLineIndex >= lines.length) return;
    lines.splice(sourceLineIndex, 1);
    setTujuanBulk(lines.join("\n"));
    draftAutoSaveReady.current = true;
  };

  // Open confirmation modal + run Anti-Bentrok freshness check
  const handleOpenConfirm = async () => {
    if (!hasLoadedArchive || connectionStatus === "error") {
      toast.error(
        "Tunggu koneksi Google Sheets tersinkron terlebih dahulu agar nomor urut akurat."
      );
      return;
    }
    if (!perihal.trim() || !pj.trim() || generatedLetters.length === 0) {
      toast.error(
        "Harap isi Perihal, Penanggung Jawab, dan minimal 1 Tujuan Surat."
      );
      return;
    }

    const expectedStart = startNoUrut;
    setCollisionNotice(null);
    setIsConfirmOpen(true);
    setIsCheckingCollision(true);

    try {
      const latest = await fetchLatestRecords();
      setRiwayatSurat(latest);
      setConnectionStatus("connected");
      const freshStart = getNextSequenceNumber(latest);
      if (freshStart !== expectedStart) {
        setCollisionNotice(
          `Nomor urut diperbarui otomatis dari #${String(expectedStart).padStart(
            3,
            "0"
          )} → #${String(freshStart).padStart(
            3,
            "0"
          )} karena ada surat baru di Google Sheets.`
        );
      }
    } catch (error) {
      console.warn("[GenerateSurat] Pre-check anti-bentrok gagal:", error);
      setCollisionNotice(
        "Tidak dapat mengecek pembaruan terbaru dari Sheets saat ini. Pastikan koneksi stabil sebelum menyimpan."
      );
    } finally {
      setIsCheckingCollision(false);
    }
  };

  // Confirmed save with final Pre-Submit Anti-Bentrok re-check
  const handleConfirmSave = async () => {
    if (isSaving) return;
    setIsSaving(true);

    try {
      // Final fresh sequence check right before POST
      let effectiveStart = startNoUrut;
      try {
        const latest = await fetchLatestRecords();
        setRiwayatSurat(latest);
        setConnectionStatus("connected");
        const freshStart = getNextSequenceNumber(latest);
        if (freshStart !== effectiveStart) {
          effectiveStart = freshStart;
          toast.info(
            `Anti-Bentrok: nomor urut disesuaikan otomatis ke #${String(
              freshStart
            ).padStart(3, "0")}.`
          );
        }
      } catch (checkError) {
        console.warn("[GenerateSurat] Final check dilewati:", checkError);
      }

      const finalLetters = generatePreviewLetters({
        tujuanBulk,
        perihal,
        pj,
        bidang,
        sifat,
        tanggal,
        startNoUrut: effectiveStart,
      });

      if (finalLetters.length === 0) {
        toast.error("Tidak ada baris tujuan surat yang valid untuk disimpan.");
        return;
      }

      const payload = toAppsScriptPayload(finalLetters);

      await fetch(SCRIPT_ENDPOINTS.GENERATE_SURAT, {
        method: "POST",
        mode: "no-cors",
        headers: { "Content-Type": "text/plain;charset=utf-8" },
        body: JSON.stringify(payload),
      });

      // Optimistically reflect saved records so user sees them immediately
      setRiwayatSurat((prev) => [...prev, ...payload]);
      setLastSavedBatch(finalLetters);
      setIsConfirmOpen(false);
      setActiveTab("riwayat");
      setCurrentPage(1);
      setTujuanBulk("");
      setPerihal("");
      clearSuratDraft();
      setPendingDraft(null);
      draftAutoSaveReady.current = true;

      toast.success(
        `Berhasil menyimpan ${finalLetters.length} nomor surat ke Google Sheets! 🎉`
      );
      topAnchorRef.current?.scrollIntoView({ behavior: "smooth", block: "start" });

      // Background sync after Apps Script finishes writing
      window.setTimeout(() => {
        fetchRiwayat({ silent: true });
      }, 1800);
    } catch (error) {
      console.error("[GenerateSurat] Gagal menyimpan:", error);
      toast.error("Gagal menyimpan data ke Spreadsheet. Periksa koneksi internet Anda.");
    } finally {
      setIsSaving(false);
    }
  };

  // Filtered & reversed archive records
  const filteredRiwayat = useMemo(() => {
    const query = searchQuery.trim().toLowerCase();
    const reversed = [...riwayatSurat].reverse();

    return reversed.filter((item) => {
      const meta = parseLetterCodeMetadata(item.noSurat);
      if (filterBidang !== "ALL" && meta.bidang !== filterBidang) {
        return false;
      }
      if (filterSifat !== "ALL" && meta.sifat !== filterSifat) {
        return false;
      }
      if (!query) return true;

      const displayDate = formatDisplayRecordDate(item.tanggal).dateText;
      const haystack = [
        String(item.no),
        item.noSurat,
        displayDate,
        item.tujuan,
        item.perihal,
        item.pj,
      ]
        .join(" ")
        .toLowerCase();
      return haystack.includes(query);
    });
  }, [riwayatSurat, searchQuery, filterBidang, filterSifat]);

  // Reset pagination whenever filters change
  useEffect(() => {
    setCurrentPage(1);
  }, [searchQuery, filterBidang, filterSifat]);

  const totalPages = Math.max(1, Math.ceil(filteredRiwayat.length / ITEMS_PER_PAGE));
  const safePage = Math.min(currentPage, totalPages);
  const paginatedRiwayat = useMemo(() => {
    const start = (safePage - 1) * ITEMS_PER_PAGE;
    return filteredRiwayat.slice(start, start + ITEMS_PER_PAGE);
  }, [filteredRiwayat, safePage]);

  const hasActiveFilters =
    searchQuery.trim() !== "" || filterBidang !== "ALL" || filterSifat !== "ALL";

  const canReviewSubmit =
    hasLoadedArchive &&
    connectionStatus !== "error" &&
    generatedLetters.length > 0 &&
    perihal.trim().length > 0 &&
    pj.trim().length > 0 &&
    !isSaving;

  const showFormColumn = !(activeTab === "riwayat" && isTableExpanded);

  return (
    <MainLayout>
      <div
        ref={topAnchorRef}
        className="max-w-[1440px] mx-auto space-y-5 animate-fade-in pb-10"
      >
        {/* === TOP HEADER STRIP === */}
        <div className="card-pastel p-4 md:p-5 bg-gradient-to-r from-baby-blue/15 via-white to-pink-pastel/15 border border-pink-pastel/20 flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="flex items-center gap-3.5">
            <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-pink-pastel to-purple-400 text-white flex items-center justify-center shadow-soft shrink-0">
              <Layers size={24} />
            </div>
            <div>
              <h1 className="text-xl md:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-500 to-purple-600">
                Generate Nomor Surat
              </h1>
              <p className="text-xs md:text-sm text-muted-foreground">
                Penomoran otomatis terhubung real-time ke Google Sheets Sekum
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <RealtimeClock onDateChange={setTanggal} />

            {/* Connection Status Pill */}
            <div
              className={cn(
                "inline-flex items-center gap-1.5 px-3 py-1.5 rounded-2xl text-xs font-bold border",
                connectionStatus === "connected" &&
                  "bg-emerald-50 text-emerald-700 border-emerald-200",
                connectionStatus === "loading" &&
                  "bg-amber-50 text-amber-700 border-amber-200",
                connectionStatus === "error" &&
                  "bg-red-50 text-red-700 border-red-200"
              )}
            >
              {connectionStatus === "connected" && <Wifi size={14} />}
              {connectionStatus === "loading" && (
                <Loader2 size={14} className="animate-spin" />
              )}
              {connectionStatus === "error" && <WifiOff size={14} />}
              <span>
                {connectionStatus === "connected"
                  ? "Terhubung Sheets"
                  : connectionStatus === "loading"
                  ? "Menyinkronkan..."
                  : "Koneksi Terputus"}
              </span>
            </div>

            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => fetchRiwayat()}
              disabled={isRefreshing}
              className="h-8 rounded-2xl border-baby-blue/50 bg-white hover:bg-baby-blue/15 text-foreground font-bold text-xs px-3"
            >
              <RefreshCw
                size={13}
                className={cn("mr-1.5", isRefreshing && "animate-spin")}
              />
              Sinkronkan
            </Button>
          </div>
        </div>

        {/* === 4 COMPACT PASTEL SUMMARY CARDS === */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-3.5">
          <div className="card-pastel p-4 border border-baby-blue/30 bg-gradient-to-br from-white to-baby-blue/10">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Nomor Berikutnya
            </p>
            <p className="text-2xl font-extrabold font-mono text-foreground mt-1">
              {hasLoadedArchive
                ? `#${String(startNoUrut).padStart(3, "0")}`
                : "..."}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Urut otomatis dari arsip
            </p>
          </div>

          <div className="card-pastel p-4 border border-lavender/40 bg-gradient-to-br from-white to-lavender/15">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Total Arsip
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-1 tabular-nums">
              {hasLoadedArchive ? riwayatSurat.length : "..."}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Surat tercatat di Sheets
            </p>
          </div>

          <div className="card-pastel p-4 border border-soft-peach/60 bg-gradient-to-br from-white to-soft-peach/25">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Terbit Bulan Ini
            </p>
            <p className="text-2xl font-extrabold text-foreground mt-1 tabular-nums">
              {hasLoadedArchive ? currentMonthCount : "..."}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Periode bulan berjalan
            </p>
          </div>

          <div className="card-pastel p-4 border border-pink-pastel/40 bg-gradient-to-br from-white to-pink-pastel/15">
            <p className="text-[11px] font-bold uppercase tracking-wider text-muted-foreground">
              Antrean Generate
            </p>
            <p className="text-2xl font-extrabold text-pink-500 mt-1 tabular-nums">
              {generatedLetters.length}
            </p>
            <p className="text-[11px] text-muted-foreground mt-0.5">
              Siap di-review &amp; simpan
            </p>
          </div>
        </div>

        {/* === DRAFT RECOVERY BANNER === */}
        {pendingDraft && (
          <div className="rounded-2xl bg-soft-peach/45 border border-orange-200 px-4 py-3 flex flex-wrap items-center justify-between gap-3 animate-fade-in">
            <div className="flex items-center gap-2.5 text-sm text-foreground">
              <Sparkles size={18} className="text-orange-500 shrink-0" />
              <span>
                Draf surat yang belum disimpan terdeteksi (
                <strong>{pendingDraft.perihal || "Tanpa perihal"}</strong>).
                Ingin memulihkannya?
              </span>
            </div>
            <div className="flex items-center gap-2">
              <Button
                type="button"
                size="sm"
                onClick={handleRestoreDraft}
                className="rounded-full bg-orange-500 hover:bg-orange-600 text-white font-bold text-xs h-8 px-4"
              >
                <RotateCcw size={13} className="mr-1.5" /> Pulihkan Draf
              </Button>
              <Button
                type="button"
                size="sm"
                variant="ghost"
                onClick={handleDiscardDraft}
                className="rounded-full text-xs text-muted-foreground hover:text-foreground h-8"
              >
                Abaikan
              </Button>
            </div>
          </div>
        )}

        {/* === MAIN WORKSPACE GRID === */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT COLUMN: FORM GENERATOR */}
          {showFormColumn && (
            <div className="lg:col-span-5 card-pastel p-5 md:p-6 border border-pink-pastel/25 bg-white/90 space-y-4">
              <div className="flex items-center justify-between gap-2">
                <h2 className="text-lg font-bold text-foreground flex items-center gap-2">
                  <PenTool size={18} className="text-pink-pastel" />
                  Form Generator
                </h2>
                <span className="text-[11px] font-bold px-2.5 py-1 rounded-full bg-baby-blue/25 text-foreground">
                  Tanggal Real-time: {patternParts.displayDate}
                </span>
              </div>

              {/* Live Pola Nomor Aktif */}
              <div className="rounded-2xl bg-gradient-to-r from-baby-blue/15 via-lavender/20 to-pink-pastel/15 border border-lavender/40 p-3.5">
                <p className="text-[10px] font-bold uppercase tracking-wider text-muted-foreground mb-1">
                  Pola Nomor Aktif
                </p>
                <div className="font-mono text-sm md:text-[15px] font-bold flex flex-wrap items-center gap-y-1 break-all">
                  <span className="px-1.5 py-0.5 rounded bg-pink-pastel/30 text-pink-700">
                    {hasLoadedArchive ? patternParts.paddedUrut : "..."}
                  </span>
                  <span className="text-muted-foreground mx-0.5">/</span>
                  <span className="text-foreground">{KODE_SV}</span>
                  <span className="text-muted-foreground mx-0.5">/</span>
                  <span className="text-foreground">{KODE_EM}.</span>
                  <span className="px-1.5 py-0.5 rounded bg-baby-blue/35 text-blue-800">
                    {bidang}
                  </span>
                  <span className="px-1.5 py-0.5 rounded bg-lavender/50 text-purple-800 ml-0.5">
                    {sifat}
                  </span>
                  <span className="text-muted-foreground mx-0.5">.</span>
                  <span className="px-1.5 py-0.5 rounded bg-soft-peach/70 text-orange-800">
                    {patternParts.monthRoman}
                  </span>
                  <span className="text-muted-foreground mx-0.5">/</span>
                  <span className="text-foreground">{patternParts.year}</span>
                </div>
              </div>

              {/* Perihal */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                  <PenTool size={12} className="text-pink-pastel" /> Perihal / Isi
                  Surat <span className="text-red-500">*</span>
                </label>
                <Input
                  value={perihal}
                  onChange={(e) => {
                    draftAutoSaveReady.current = true;
                    setPerihal(e.target.value);
                  }}
                  placeholder="Contoh: Undangan Rapat Kerja E-MAILKOMP 2026"
                  className="h-11 bg-white border-pink-100 rounded-xl focus-visible:ring-pink-pastel/50"
                />
              </div>

              {/* PJ & Bidang */}
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase flex items-center gap-1.5">
                    <User size={12} className="text-baby-blue" /> Penanggung
                    Jawab <span className="text-red-500">*</span>
                  </label>
                  <Input
                    value={pj}
                    onChange={(e) => setPj(e.target.value)}
                    placeholder="Nama PJ Sekum"
                    className="h-11 bg-white border-pink-100 rounded-xl focus-visible:ring-pink-pastel/50"
                  />
                </div>

                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Bidang Proker
                  </label>
                  <Select
                    value={bidang}
                    onValueChange={(val) => {
                      draftAutoSaveReady.current = true;
                      setBidang(val as BidangCode);
                    }}
                  >
                    <SelectTrigger className="h-11 bg-white border-pink-100 rounded-xl">
                      <SelectValue />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl border-pink-100 shadow-xl">
                      {SURAT_BIDANG_OPTIONS.map((opt) => (
                        <SelectItem
                          key={opt.value}
                          value={opt.value}
                          className="cursor-pointer"
                        >
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>
              </div>

              {/* Sifat 1-Click Segmented Toggle */}
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-muted-foreground uppercase">
                  Sifat Surat (1-Klik)
                </label>
                <div className="grid grid-cols-2 gap-2 p-1 rounded-2xl bg-muted/60 border border-border/40">
                  {SURAT_SIFAT_OPTIONS.map((opt) => {
                    const selected = sifat === opt.value;
                    return (
                      <button
                        key={opt.value}
                        type="button"
                        onClick={() => {
                          draftAutoSaveReady.current = true;
                          setSifat(opt.value);
                        }}
                        className={cn(
                          "py-2.5 px-3 rounded-xl text-xs font-bold transition-all",
                          selected
                            ? "bg-gradient-to-r from-baby-blue to-pink-pastel text-white shadow-sm"
                            : "text-muted-foreground hover:text-foreground hover:bg-white/60"
                        )}
                      >
                        {opt.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Tujuan Surat Bulk */}
              <div className="space-y-1.5">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="text-xs font-bold text-muted-foreground uppercase">
                    Tujuan Surat <span className="text-red-500">*</span>
                  </label>
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] text-pink-600 bg-pink-100 px-2.5 py-0.5 rounded-full font-bold inline-flex items-center gap-1">
                      <Info size={11} /> 1 baris = 1 nomor
                    </span>
                    {tujuanBulk.trim() && (
                      <button
                        type="button"
                        onClick={() => {
                          draftAutoSaveReady.current = true;
                          setTujuanBulk("");
                        }}
                        className="text-[11px] font-bold text-muted-foreground hover:text-destructive inline-flex items-center gap-0.5"
                      >
                        <Trash2 size={11} /> Bersihkan
                      </button>
                    )}
                  </div>
                </div>
                <Textarea
                  value={tujuanBulk}
                  onChange={(e) => {
                    draftAutoSaveReady.current = true;
                    setTujuanBulk(e.target.value);
                    if (activeTab !== "preview" && e.target.value.trim()) {
                      setActiveTab("preview");
                    }
                  }}
                  rows={6}
                  className="bg-white border-pink-100 rounded-xl p-3.5 focus-visible:ring-pink-pastel/50 leading-relaxed text-sm"
                  placeholder={"Ketik atau tempel tujuan (Enter untuk surat berikutnya)...\nGubernur BEM SV UNS\nWakil Dekan Bidang Kemahasiswaan"}
                />
                <p className="text-[11px] text-muted-foreground flex justify-between">
                  <span>Baris kosong otomatis diabaikan</span>
                  <span className="font-bold text-foreground">
                    {generatedLetters.length} tujuan valid
                  </span>
                </p>
              </div>

              {/* Primary Review & Save CTA */}
              <Button
                type="button"
                onClick={handleOpenConfirm}
                disabled={!canReviewSubmit}
                className="w-full h-12 rounded-2xl bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-95 text-white font-bold shadow-lg shadow-purple-200 transition-all active:scale-[0.99]"
              >
                <Save size={18} className="mr-2" />
                Review &amp; Simpan
                {generatedLetters.length > 0
                  ? ` (${generatedLetters.length} Surat)`
                  : ""}
              </Button>

              {connectionStatus === "error" && (
                <p className="text-xs text-destructive bg-red-50 border border-red-100 rounded-xl px-3 py-2 flex items-center gap-2">
                  <AlertTriangle size={14} className="shrink-0" />
                  Koneksi ke Sheets terputus. Klik &ldquo;Sinkronkan&rdquo; agar
                  nomor urut akurat sebelum menyimpan.
                </p>
              )}
            </div>
          )}

          {/* RIGHT COLUMN: LIVE PREVIEW & RIWAYAT DATABASE */}
          <div
            className={cn(
              "card-pastel p-5 md:p-6 border border-baby-blue/25 bg-white/90 space-y-4 min-w-0",
              showFormColumn ? "lg:col-span-7" : "lg:col-span-12"
            )}
          >
            {/* Single Clean Tab Bar + Expand Toggle */}
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-border/50 pb-3.5">
              <div className="inline-flex p-1 rounded-2xl bg-muted/70 border border-border/40">
                <button
                  type="button"
                  onClick={() => {
                    setActiveTab("preview");
                    setIsTableExpanded(false);
                  }}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all",
                    activeTab === "preview"
                      ? "bg-white text-pink-600 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Eye size={15} />
                  Live Preview
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-pink-pastel/25 text-pink-700">
                    {generatedLetters.length}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab("riwayat")}
                  className={cn(
                    "inline-flex items-center gap-2 px-4 py-2 rounded-xl text-xs sm:text-sm font-bold transition-all",
                    activeTab === "riwayat"
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <Database size={15} />
                  Riwayat Database
                  <span className="px-2 py-0.5 rounded-full text-[11px] bg-baby-blue/30 text-blue-800">
                    {riwayatSurat.length}
                  </span>
                </button>
              </div>

              {activeTab === "riwayat" && (
                <Button
                  type="button"
                  variant="outline"
                  size="sm"
                  onClick={() => setIsTableExpanded((prev) => !prev)}
                  className="hidden lg:inline-flex h-9 rounded-xl border-lavender text-foreground hover:bg-lavender/20 font-bold text-xs"
                >
                  {isTableExpanded ? (
                    <>
                      <Minimize2 size={14} className="mr-1.5" /> Tampilkan Form
                    </>
                  ) : (
                    <>
                      <Maximize2 size={14} className="mr-1.5" /> Perluas Tabel
                    </>
                  )}
                </Button>
              )}
            </div>

            {/* === TAB 1: LIVE PREVIEW === */}
            {activeTab === "preview" ? (
              <div className="space-y-4">
                {generatedLetters.length > 0 && (
                  <div className="flex flex-wrap items-center justify-between gap-2 bg-pink-pastel/15 border border-pink-pastel/30 rounded-2xl p-3">
                    <span className="text-xs font-bold text-foreground">
                      Salin cepat ({generatedLetters.length} nomor surat)
                    </span>
                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          triggerCopyFeedback(
                            "preview-all-num",
                            formatCopyText(generatedLetters, "numbers-only"),
                            `${generatedLetters.length} nomor surat disalin!`
                          )
                        }
                        className="h-8 rounded-xl bg-white text-xs font-bold border-pink-200"
                      >
                        {copiedKey === "preview-all-num" ? (
                          <Check size={13} className="mr-1.5 text-emerald-600" />
                        ) : (
                          <Copy size={13} className="mr-1.5" />
                        )}
                        Salin Semua Nomor
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          triggerCopyFeedback(
                            "preview-all-dest",
                            formatCopyText(
                              generatedLetters,
                              "with-destination"
                            ),
                            `${generatedLetters.length} nomor & tujuan surat disalin!`
                          )
                        }
                        className="h-8 rounded-xl bg-white text-xs font-bold border-purple-200"
                      >
                        {copiedKey === "preview-all-dest" ? (
                          <Check size={13} className="mr-1.5 text-emerald-600" />
                        ) : (
                          <Copy size={13} className="mr-1.5" />
                        )}
                        Salin Nomor + Tujuan
                      </Button>
                    </div>
                  </div>
                )}

                {generatedLetters.length === 0 ? (
                  <div className="rounded-3xl border-2 border-dashed border-pink-pastel/40 bg-pink-pastel/5 py-16 px-6 text-center space-y-2">
                    <Hash size={38} className="text-pink-pastel mx-auto" />
                    <h3 className="font-bold text-foreground">
                      Belum Ada Antrean Surat
                    </h3>
                    <p className="text-xs sm:text-sm text-muted-foreground max-w-sm mx-auto">
                      Ketik tujuan surat di kolom sebelah kiri (satu baris per
                      tujuan) untuk melihat hasil penomoran utuh secara
                      real-time.
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[560px] overflow-y-auto pr-1 scrollbar-pastel">
                    {generatedLetters.map((item) => {
                      const rowKey = `prev-${item.no}-${item.sourceLineIndex}`;
                      const bidangOpt = getBidangOption(item.bidang);
                      return (
                        <div
                          key={rowKey}
                          className="rounded-2xl border border-border/60 bg-white hover:border-pink-pastel/50 p-4 transition-all shadow-sm space-y-2"
                        >
                          <div className="flex flex-wrap items-start justify-between gap-2">
                            <div className="flex flex-wrap items-center gap-2 min-w-0">
                              <span className="inline-flex items-center justify-center px-2 py-0.5 rounded-lg bg-pink-pastel/25 text-pink-700 font-mono text-xs font-extrabold">
                                #{item.paddedUrut}
                              </span>
                              <span className="font-mono font-bold text-xs sm:text-sm text-foreground break-all">
                                {item.noSurat}
                              </span>
                            </div>

                            <div className="flex items-center gap-1.5 shrink-0">
                              <button
                                type="button"
                                onClick={() =>
                                  triggerCopyFeedback(
                                    rowKey,
                                    item.noSurat,
                                    `Nomor ${item.noSurat} disalin!`
                                  )
                                }
                                className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-baby-blue/25 hover:bg-baby-blue/40 text-foreground text-xs font-bold transition-colors"
                              >
                                {copiedKey === rowKey ? (
                                  <>
                                    <Check
                                      size={12}
                                      className="text-emerald-600"
                                    />{" "}
                                    Disalin
                                  </>
                                ) : (
                                  <>
                                    <Copy size={12} /> Salin
                                  </>
                                )}
                              </button>
                              <button
                                type="button"
                                onClick={() =>
                                  handleRemovePreviewLine(item.sourceLineIndex)
                                }
                                aria-label={`Hapus tujuan ${item.tujuan}`}
                                title="Hapus baris ini"
                                className="p-1.5 rounded-xl text-muted-foreground hover:text-destructive hover:bg-red-50 transition-colors"
                              >
                                <X size={14} />
                              </button>
                            </div>
                          </div>

                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 text-xs">
                            <div>
                              <span className="text-muted-foreground font-semibold">
                                Tujuan:{" "}
                              </span>
                              <span className="font-bold text-foreground break-words">
                                {item.tujuan}
                              </span>
                            </div>
                            <div>
                              <span className="text-muted-foreground font-semibold">
                                Perihal:{" "}
                              </span>
                              <span className="text-foreground break-words">
                                {item.perihal || (
                                  <em className="text-amber-600">
                                    (belum diisi)
                                  </em>
                                )}
                              </span>
                            </div>
                          </div>

                          <div className="flex flex-wrap items-center gap-2 pt-1 text-[11px] text-muted-foreground">
                            {bidangOpt && (
                              <span
                                className={cn(
                                  "px-2 py-0.5 rounded-full border font-bold",
                                  bidangOpt.badgeClass
                                )}
                              >
                                {bidangOpt.shortLabel}
                              </span>
                            )}
                            <span className="px-2 py-0.5 rounded-full bg-muted font-semibold">
                              {item.sifat === "01" ? "Internal" : "Eksternal"}
                            </span>
                            <span>{item.tanggal}</span>
                            <span>·</span>
                            <span>PJ: {item.pj || "-"}</span>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            ) : (
              /* === TAB 2: RIWAYAT DATABASE === */
              <div className="space-y-4">
                {/* Post-Save Quick Copy Banner */}
                {lastSavedBatch && lastSavedBatch.length > 0 && (
                  <div className="rounded-2xl bg-emerald-50 border border-emerald-200 p-4 space-y-3 animate-fade-in">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <CheckCircle2
                          size={20}
                          className="text-emerald-600 shrink-0 mt-0.5"
                        />
                        <div>
                          <h3 className="text-sm font-bold text-emerald-900">
                            {lastSavedBatch.length} Nomor Surat Berhasil Disimpan!
                          </h3>
                          <p className="text-xs text-emerald-800/90 mt-0.5 font-mono break-all">
                            {lastSavedBatch.length === 1
                              ? lastSavedBatch[0].noSurat
                              : `${lastSavedBatch[0].noSurat} s/d ${
                                  lastSavedBatch[lastSavedBatch.length - 1]
                                    .noSurat
                                }`}
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setLastSavedBatch(null)}
                        aria-label="Tutup banner salin cepat"
                        className="p-1 rounded-lg text-emerald-700 hover:bg-emerald-100"
                      >
                        <X size={15} />
                      </button>
                    </div>

                    <div className="flex flex-wrap gap-2">
                      <Button
                        type="button"
                        size="sm"
                        onClick={() =>
                          triggerCopyFeedback(
                            "saved-all-num",
                            formatCopyText(lastSavedBatch, "numbers-only"),
                            "Semua nomor surat yang baru disimpan disalin!"
                          )
                        }
                        className="h-8 rounded-xl bg-emerald-600 hover:bg-emerald-700 text-white text-xs font-bold"
                      >
                        {copiedKey === "saved-all-num" ? (
                          <Check size={13} className="mr-1.5" />
                        ) : (
                          <Copy size={13} className="mr-1.5" />
                        )}
                        Salin Semua Nomor
                      </Button>
                      <Button
                        type="button"
                        size="sm"
                        variant="outline"
                        onClick={() =>
                          triggerCopyFeedback(
                            "saved-all-dest",
                            formatCopyText(lastSavedBatch, "with-destination"),
                            "Nomor beserta tujuan surat disalin!"
                          )
                        }
                        className="h-8 rounded-xl bg-white border-emerald-300 text-emerald-900 hover:bg-emerald-100 text-xs font-bold"
                      >
                        {copiedKey === "saved-all-dest" ? (
                          <Check size={13} className="mr-1.5" />
                        ) : (
                          <Copy size={13} className="mr-1.5" />
                        )}
                        Salin Nomor + Tujuan
                      </Button>
                    </div>
                  </div>
                )}

                {/* Search & Filter Bar */}
                <div className="flex flex-col sm:flex-row gap-2.5">
                  <div className="relative flex-1">
                    <Search
                      size={15}
                      className="absolute left-3.5 top-1/2 -translate-y-1/2 text-muted-foreground"
                    />
                    <Input
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Cari nomor, tujuan, perihal, PJ..."
                      className="pl-9 pr-8 h-10 bg-white border-border/70 rounded-xl text-xs sm:text-sm"
                    />
                    {searchQuery && (
                      <button
                        type="button"
                        onClick={() => setSearchQuery("")}
                        aria-label="Hapus pencarian"
                        className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                      >
                        <X size={14} />
                      </button>
                    )}
                  </div>

                  <Select value={filterBidang} onValueChange={setFilterBidang}>
                    <SelectTrigger className="w-full sm:w-[155px] h-10 rounded-xl bg-white text-xs font-semibold">
                      <SelectValue placeholder="Semua Bidang" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="ALL">Semua Bidang</SelectItem>
                      {SURAT_BIDANG_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.shortLabel} ({opt.value})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  <Select value={filterSifat} onValueChange={setFilterSifat}>
                    <SelectTrigger className="w-full sm:w-[135px] h-10 rounded-xl bg-white text-xs font-semibold">
                      <SelectValue placeholder="Semua Sifat" />
                    </SelectTrigger>
                    <SelectContent className="rounded-xl">
                      <SelectItem value="ALL">Semua Sifat</SelectItem>
                      {SURAT_SIFAT_OPTIONS.map((opt) => (
                        <SelectItem key={opt.value} value={opt.value}>
                          {opt.label}
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>

                  {hasActiveFilters && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => {
                        setSearchQuery("");
                        setFilterBidang("ALL");
                        setFilterSifat("ALL");
                      }}
                      className="h-10 rounded-xl text-xs font-bold text-pink-600 hover:bg-pink-50"
                    >
                      Reset
                    </Button>
                  )}
                </div>

                {/* Desktop 7-Column Full-Wrap Table */}
                <div className="hidden md:block overflow-x-auto rounded-2xl border border-border/60 bg-white">
                  <table className="w-full text-xs text-left border-collapse">
                    <thead className="bg-gradient-to-r from-baby-blue/35 via-lavender/35 to-pink-pastel/35 text-foreground border-b border-border/60">
                      <tr>
                        <th className="p-3 font-bold text-center w-14">No</th>
                        <th className="p-3 font-bold min-w-[205px]">
                          Nomor Surat
                        </th>
                        <th className="p-3 font-bold min-w-[96px]">Tanggal</th>
                        <th className="p-3 font-bold min-w-[175px]">Tujuan</th>
                        <th className="p-3 font-bold min-w-[180px]">Perihal</th>
                        <th className="p-3 font-bold min-w-[100px]">PJ</th>
                        <th className="p-3 font-bold text-center w-20">Aksi</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-border/40">
                      {connectionStatus === "loading" && !hasLoadedArchive ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="text-center p-10 text-muted-foreground"
                          >
                            <Loader2
                              size={20}
                              className="animate-spin mx-auto mb-2 text-pink-pastel"
                            />
                            Membaca data arsip dari Google Sheets...
                          </td>
                        </tr>
                      ) : paginatedRiwayat.length === 0 ? (
                        <tr>
                          <td
                            colSpan={7}
                            className="text-center p-10 text-muted-foreground"
                          >
                            <FileText
                              size={28}
                              className="mx-auto mb-2 opacity-40"
                            />
                            {hasActiveFilters
                              ? "Tidak ada surat yang cocok dengan filter pencarian."
                              : "Belum ada data surat di Spreadsheet."}
                          </td>
                        </tr>
                      ) : (
                        paginatedRiwayat.map((surat, idx) => {
                          const rowKey = `tbl-${surat.no}-${surat.noSurat}-${idx}`;
                          const meta = parseLetterCodeMetadata(surat.noSurat);
                          const bidangOpt = getBidangOption(meta.bidang);
                          const formattedDate = formatDisplayRecordDate(
                            surat.tanggal
                          );

                          return (
                            <tr
                              key={rowKey}
                              className="hover:bg-baby-blue/10 transition-colors align-top"
                            >
                              <td className="p-3 text-center font-bold text-muted-foreground font-mono">
                                {surat.no}
                              </td>
                              <td className="p-3 space-y-1">
                                <div className="font-mono font-bold text-foreground break-all">
                                  {surat.noSurat}
                                </div>
                                {(bidangOpt || meta.sifat) && (
                                  <div className="flex flex-wrap gap-1">
                                    {bidangOpt && (
                                      <span
                                        className={cn(
                                          "text-[10px] px-1.5 py-0.5 rounded-md border font-bold",
                                          bidangOpt.badgeClass
                                        )}
                                      >
                                        {bidangOpt.shortLabel}
                                      </span>
                                    )}
                                    {meta.sifat && (
                                      <span className="text-[10px] px-1.5 py-0.5 rounded-md bg-muted text-muted-foreground font-semibold">
                                        {meta.sifat === "01"
                                          ? "Internal"
                                          : "Eksternal"}
                                      </span>
                                    )}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 whitespace-nowrap text-muted-foreground font-medium">
                                <div>{formattedDate.dateText}</div>
                                {formattedDate.timeText && (
                                  <div className="text-[10px] font-mono opacity-75">
                                    {formattedDate.timeText}
                                  </div>
                                )}
                              </td>
                              <td className="p-3 text-foreground font-medium whitespace-normal break-words leading-relaxed">
                                {surat.tujuan || "-"}
                              </td>
                              <td className="p-3 text-muted-foreground whitespace-normal break-words leading-relaxed">
                                {surat.perihal || "-"}
                              </td>
                              <td className="p-3">
                                <span className="inline-block bg-muted/80 text-foreground font-semibold px-2 py-0.5 rounded-lg whitespace-normal break-words">
                                  {surat.pj || "-"}
                                </span>
                              </td>
                              <td className="p-3 text-center">
                                <button
                                  type="button"
                                  onClick={() =>
                                    triggerCopyFeedback(
                                      rowKey,
                                      surat.noSurat,
                                      `Nomor ${surat.noSurat} disalin!`
                                    )
                                  }
                                  className="inline-flex items-center justify-center gap-1 px-2.5 py-1.5 rounded-xl bg-baby-blue/20 hover:bg-baby-blue/40 text-foreground font-bold transition-colors"
                                  title="Salin Nomor Surat"
                                >
                                  {copiedKey === rowKey ? (
                                    <Check
                                      size={13}
                                      className="text-emerald-600"
                                    />
                                  ) : (
                                    <Copy size={13} />
                                  )}
                                </button>
                              </td>
                            </tr>
                          );
                        })
                      )}
                    </tbody>
                  </table>
                </div>

                {/* Mobile Stacked Cards */}
                <div className="md:hidden space-y-2.5">
                  {connectionStatus === "loading" && !hasLoadedArchive ? (
                    <div className="text-center py-10 text-muted-foreground text-sm">
                      <Loader2
                        size={20}
                        className="animate-spin mx-auto mb-2 text-pink-pastel"
                      />
                      Membaca data arsip...
                    </div>
                  ) : paginatedRiwayat.length === 0 ? (
                    <div className="text-center py-10 text-muted-foreground text-sm">
                      {hasActiveFilters
                        ? "Tidak ada surat yang cocok dengan filter."
                        : "Belum ada data surat di Spreadsheet."}
                    </div>
                  ) : (
                    paginatedRiwayat.map((surat, idx) => {
                      const rowKey = `mob-${surat.no}-${surat.noSurat}-${idx}`;
                      const formattedDate = formatDisplayRecordDate(
                        surat.tanggal
                      );
                      return (
                        <div
                          key={rowKey}
                          className="rounded-2xl border border-border/60 bg-white p-3.5 space-y-2 shadow-sm"
                        >
                          <div className="flex items-start justify-between gap-2">
                            <div className="min-w-0">
                              <span className="text-[11px] font-mono font-bold text-pink-600">
                                #{surat.no} · {formattedDate.dateText}
                              </span>
                              <p className="font-mono font-bold text-xs text-foreground break-all mt-0.5">
                                {surat.noSurat}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() =>
                                triggerCopyFeedback(
                                  rowKey,
                                  surat.noSurat,
                                  `Nomor ${surat.noSurat} disalin!`
                                )
                              }
                              className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-baby-blue/25 text-xs font-bold shrink-0"
                            >
                              {copiedKey === rowKey ? (
                                <Check size={12} className="text-emerald-600" />
                              ) : (
                                <Copy size={12} />
                              )}
                              Salin
                            </button>
                          </div>
                          <div className="text-xs space-y-1">
                            <p className="break-words">
                              <span className="text-muted-foreground">
                                Tujuan:{" "}
                              </span>
                              <strong className="text-foreground">
                                {surat.tujuan || "-"}
                              </strong>
                            </p>
                            <p className="break-words text-muted-foreground">
                              <span>Perihal: </span>
                              {surat.perihal || "-"}
                            </p>
                            <p className="text-[11px] text-muted-foreground">
                              PJ: <span className="font-semibold">{surat.pj || "-"}</span>
                            </p>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>

                {/* Pagination Bar */}
                {filteredRiwayat.length > ITEMS_PER_PAGE && (
                  <div className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-muted-foreground">
                    <span>
                      Menampilkan {(safePage - 1) * ITEMS_PER_PAGE + 1}–
                      {Math.min(
                        safePage * ITEMS_PER_PAGE,
                        filteredRiwayat.length
                      )}{" "}
                      dari {filteredRiwayat.length} surat
                    </span>
                    <div className="flex items-center gap-1.5">
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={safePage <= 1}
                        onClick={() =>
                          setCurrentPage((p) => Math.max(1, p - 1))
                        }
                        className="h-8 rounded-xl px-2.5"
                      >
                        <ChevronLeft size={14} />
                      </Button>
                      <span className="px-2 font-bold text-foreground">
                        Hal {safePage} / {totalPages}
                      </span>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        disabled={safePage >= totalPages}
                        onClick={() =>
                          setCurrentPage((p) => Math.min(totalPages, p + 1))
                        }
                        className="h-8 rounded-xl px-2.5"
                      >
                        <ChevronRight size={14} />
                      </Button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* === MODAL KONFIRMASI & ANTI-BENTROK === */}
      <Dialog open={isConfirmOpen} onOpenChange={setIsConfirmOpen}>
        <DialogContent className="sm:max-w-xl rounded-3xl border-0 shadow-2xl bg-white/95 backdrop-blur-xl p-0 overflow-hidden">
          <div className="bg-gradient-to-r from-pink-500 to-purple-600 p-5 text-white">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-2">
                <Save size={20} />
                Konfirmasi Simpan ke Google Sheets
              </DialogTitle>
              <DialogDescription className="text-white/85">
                Periksa kembali {generatedLetters.length} nomor surat sebelum
                dicatat permanen ke arsip.
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-5 space-y-4 max-h-[60vh] overflow-y-auto scrollbar-pastel">
            {isCheckingCollision ? (
              <div className="rounded-xl bg-baby-blue/20 border border-baby-blue/40 px-3.5 py-2.5 text-xs font-semibold text-foreground flex items-center gap-2">
                <Loader2 size={14} className="animate-spin text-blue-600" />
                Mengecek nomor urut terbaru ke Google Sheets (Anti-Bentrok)...
              </div>
            ) : collisionNotice ? (
              <div className="rounded-xl bg-amber-50 border border-amber-200 px-3.5 py-2.5 text-xs font-semibold text-amber-800 flex items-start gap-2">
                <AlertTriangle
                  size={15}
                  className="shrink-0 mt-0.5 text-amber-600"
                />
                <span>{collisionNotice}</span>
              </div>
            ) : (
              <div className="rounded-xl bg-emerald-50 border border-emerald-200 px-3.5 py-2.5 text-xs font-semibold text-emerald-800 flex items-center gap-2">
                <CheckCircle2 size={15} className="text-emerald-600 shrink-0" />
                Nomor urut tersinkron dan aman dari bentrok.
              </div>
            )}

            <div className="grid grid-cols-2 gap-2 text-xs bg-muted/50 rounded-2xl p-3.5">
              <div>
                <span className="text-muted-foreground">Perihal:</span>
                <p className="font-bold text-foreground break-words">
                  {perihal}
                </p>
              </div>
              <div>
                <span className="text-muted-foreground">
                  PJ &amp; Tanggal:
                </span>
                <p className="font-bold text-foreground">
                  {pj} · {patternParts.displayDate}
                </p>
              </div>
            </div>

            <div className="space-y-2">
              {generatedLetters.map((item) => (
                <div
                  key={`confirm-${item.no}-${item.sourceLineIndex}`}
                  className="rounded-xl border border-border/60 bg-white px-3.5 py-2.5 text-xs flex flex-col sm:flex-row sm:items-center sm:justify-between gap-1"
                >
                  <span className="font-mono font-bold text-foreground break-all">
                    {item.noSurat}
                  </span>
                  <span className="text-muted-foreground font-medium break-words sm:text-right">
                    {item.tujuan}
                  </span>
                </div>
              ))}
            </div>
          </div>

          <DialogFooter className="p-4 border-t bg-gray-50/70 gap-2 sm:gap-2">
            <Button
              type="button"
              variant="outline"
              disabled={isSaving}
              onClick={() => setIsConfirmOpen(false)}
              className="rounded-xl"
            >
              Batal
            </Button>
            <Button
              type="button"
              disabled={isSaving || isCheckingCollision || generatedLetters.length === 0}
              onClick={handleConfirmSave}
              className="rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-95 text-white font-bold px-6"
            >
              {isSaving ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 size={15} className="animate-spin" />
                  Menyimpan ke Sheets...
                </span>
              ) : (
                `Konfirmasi & Simpan (${generatedLetters.length})`
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
