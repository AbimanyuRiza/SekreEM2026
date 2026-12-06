import { useState, useEffect, useMemo, useCallback } from "react";
import { MainLayout } from "@/components/layout/MainLayout";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
} from "@/components/ui/dialog";
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from "@/components/ui/alert-dialog";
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
  ChevronLeft,
  ChevronRight,
  Plus,
  Calendar as CalendarIcon,
  Clock,
  Link2,
  Trash2,
  Lock,
  AlertCircle,
  Eye,
  Edit3,
  HelpCircle,
  ExternalLink,
  Loader2,
  RefreshCw,
  Search,
  X,
  LayoutGrid,
  List as ListIcon,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { apiClient } from "@/lib/api";
import { Proker, useInvalidateProkers, useProkers } from "@/hooks/useProkers";
import { getStoredUser, isCalendarAdminUser } from "@/lib/auth";
import {
  DIVISIONS,
  getDivisionColor,
  getDivisionLabel,
  resolveDivisionKeyFromEmail,
} from "@/lib/constants";
import axios from "axios";
import { toast } from "sonner";

const daysOfWeek = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const monthNames = [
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

function formatDateLocal(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function isValidHttpUrl(value: string): boolean {
  try {
    const parsed = new URL(value);
    return parsed.protocol === "http:" || parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export default function Calendar() {
  const [currentDate, setCurrentDate] = useState<Date>(() => new Date());
  const [selectedDivisions, setSelectedDivisions] = useState<string[]>(() =>
    DIVISIONS.map((d) => d.value)
  );
  const [viewMode, setViewMode] = useState<"grid" | "list">("grid");
  const [searchQuery, setSearchQuery] = useState("");
  const [listScope, setListScope] = useState<"all" | "month">("all");

  // Modal & loading states
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [isListOpen, setIsListOpen] = useState(false);
  const [isGuideOpen, setIsGuideOpen] = useState(false);
  const [isDeleteConfirmOpen, setIsDeleteConfirmOpen] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);

  const [selectedDate, setSelectedDate] = useState<Date | null>(null);
  const [selectedDateProkers, setSelectedDateProkers] = useState<Proker[]>([]);
  const [editingProker, setEditingProker] = useState<Proker | null>(null);

  const {
    data: prokers = [],
    isFetching: isLoading,
    refetch,
  } = useProkers();
  const invalidateProkers = useInvalidateProkers();

  const [formData, setFormData] = useState({
    name: "",
    division: "",
    startDate: "",
    endDate: "",
    time: "",
    description: "",
    link: "",
  });

  // Derive user role & division cleanly from auth state
  const storedUser = getStoredUser();
  const isAdmin = isCalendarAdminUser(storedUser);
  const userDivision = resolveDivisionKeyFromEmail(storedUser?.email);

  const fetchProkers = useCallback(async () => {
    const result = await refetch();
    if (result.isError) {
      toast.error("Gagal memuat data kalender proker.");
    }
  }, [refetch]);

  useEffect(() => {
    const hasSeenGuide = sessionStorage.getItem("hasSeenCalendarGuide");
    if (!hasSeenGuide) {
      setIsGuideOpen(true);
      sessionStorage.setItem("hasSeenCalendarGuide", "true");
    }
  }, []);

  const yearOptions = useMemo(() => {
    const base = new Set([2025, 2026, 2027, new Date().getFullYear(), currentDate.getFullYear()]);
    return Array.from(base).sort((a, b) => a - b);
  }, [currentDate]);

  const daysInCurrentMonth = useMemo(() => {
    const year = currentDate.getFullYear();
    const month = currentDate.getMonth();
    const firstDay = new Date(year, month, 1);
    const lastDay = new Date(year, month + 1, 0);
    const totalDays = lastDay.getDate();
    const startingDay = firstDay.getDay();

    const days: (number | null)[] = [];
    for (let i = 0; i < startingDay; i++) days.push(null);
    for (let i = 1; i <= totalDays; i++) days.push(i);
    return days;
  }, [currentDate]);

  const filteredProkers = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return prokers.filter((p) => {
      if (!selectedDivisions.includes(p.division)) return false;
      if (!q) return true;
      const divLabel = getDivisionLabel(p.division).toLowerCase();
      return (
        p.name.toLowerCase().includes(q) ||
        divLabel.includes(q) ||
        p.description.toLowerCase().includes(q)
      );
    });
  }, [prokers, selectedDivisions, searchQuery]);

  const agendaGroups = useMemo(() => {
    const list = filteredProkers
      .filter((p) => {
        if (listScope === "all" || searchQuery.trim() !== "") return true;
        const m = currentDate.getMonth();
        const y = currentDate.getFullYear();
        const monthStart = new Date(y, m, 1).getTime();
        const monthEnd = new Date(y, m + 1, 0, 23, 59, 59, 999).getTime();
        return p.endDate.getTime() >= monthStart && p.startDate.getTime() <= monthEnd;
      })
      .sort((a, b) => a.startDate.getTime() - b.startDate.getTime());

    const groups: { key: string; label: string; items: Proker[] }[] = [];
    for (const item of list) {
      const key = `${item.startDate.getFullYear()}-${String(
        item.startDate.getMonth() + 1
      ).padStart(2, "0")}`;
      const label = `${monthNames[item.startDate.getMonth()]} ${item.startDate.getFullYear()}`;
      const existing = groups.find((g) => g.key === key);
      if (existing) {
        existing.items.push(item);
      } else {
        groups.push({ key, label, items: [item] });
      }
    }
    return groups;
  }, [filteredProkers, listScope, searchQuery, currentDate]);

  const getProkerForDate = useCallback(
    (day: number): Proker[] => {
      const checkTime = new Date(
        currentDate.getFullYear(),
        currentDate.getMonth(),
        day
      ).getTime();

      return filteredProkers.filter((p) => {
        const startTime = new Date(
          p.startDate.getFullYear(),
          p.startDate.getMonth(),
          p.startDate.getDate()
        ).getTime();
        const endTime = new Date(
          p.endDate.getFullYear(),
          p.endDate.getMonth(),
          p.endDate.getDate(),
          23,
          59,
          59,
          999
        ).getTime();
        return checkTime >= startTime && checkTime <= endTime;
      });
    },
    [currentDate, filteredProkers]
  );

  const resetForm = () => {
    setFormData({
      name: "",
      division: "",
      startDate: "",
      endDate: "",
      time: "",
      description: "",
      link: "",
    });
    setEditingProker(null);
  };

  const openCreateForm = (date: Date) => {
    const dateString = formatDateLocal(date);
    setEditingProker(null);
    setFormData({
      name: "",
      division: isAdmin ? "" : userDivision !== "unknown" ? userDivision : "",
      startDate: dateString,
      endDate: dateString,
      time: "",
      description: "",
      link: "",
    });
    setIsListOpen(false);
    setIsFormOpen(true);
  };

  const handleDateClick = (day: number) => {
    const clickedDate = new Date(
      currentDate.getFullYear(),
      currentDate.getMonth(),
      day
    );
    const prokersOnDate = getProkerForDate(day);
    setSelectedDate(clickedDate);

    if (prokersOnDate.length > 0) {
      setSelectedDateProkers(prokersOnDate);
      setIsListOpen(true);
    } else {
      openCreateForm(clickedDate);
    }
  };

  const handleProkerSelect = (proker: Proker) => {
    setEditingProker(proker);
    setFormData({
      name: proker.name,
      division: proker.division,
      startDate: formatDateLocal(proker.startDate),
      endDate: formatDateLocal(proker.endDate),
      time: proker.time || "",
      description: proker.description || "",
      link: proker.link || "",
    });
    setIsListOpen(false);
    setIsFormOpen(true);
  };

  const handleSave = async () => {
    const trimmedName = formData.name.trim();
    const finalDivision = isAdmin ? formData.division : userDivision;

    if (!trimmedName) {
      toast.error("Nama kegiatan wajib diisi.");
      return;
    }
    if (!finalDivision || finalDivision === "unknown") {
      toast.error("Divisi penanggung jawab harus dipilih.");
      return;
    }
    if (!formData.startDate || !formData.endDate) {
      toast.error("Tanggal mulai dan selesai wajib diisi.");
      return;
    }
    if (formData.endDate < formData.startDate) {
      toast.error("Tanggal selesai tidak boleh lebih awal dari tanggal mulai.");
      return;
    }
    const trimmedLink = formData.link.trim();
    if (trimmedLink && !isValidHttpUrl(trimmedLink)) {
      toast.error("Link dokumen harus berupa URL valid (diawali https:// atau http://).");
      return;
    }
    if (editingProker && !isAdmin && editingProker.division !== userDivision) {
      toast.error("Akses ditolak: Anda tidak dapat mengedit proker divisi lain.");
      return;
    }

    const payload = {
      name: trimmedName,
      division: finalDivision,
      startDate: formData.startDate,
      endDate: formData.endDate,
      time: formData.time.trim() || null,
      description: formData.description.trim() || null,
      link: trimmedLink || null,
    };

    setIsSaving(true);
    try {
      if (editingProker) {
        await apiClient.put(`/prokers/${editingProker.id}`, payload);
        toast.success("Perubahan program kerja berhasil disimpan! ✨");
      } else {
        await apiClient.post("/prokers", payload);
        toast.success("Program kerja baru berhasil ditambahkan! 🎉");
      }

      await invalidateProkers();
      setIsFormOpen(false);
      resetForm();
    } catch (error: unknown) {
      console.error("[Calendar] Gagal menyimpan proker:", error);
      let message = "Gagal menyimpan proker. Periksa koneksi internet Anda.";
      if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
        message = error.response.data.message;
      }
      toast.error(message);
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!editingProker) return;
    setIsDeleting(true);
    try {
      await apiClient.delete(`/prokers/${editingProker.id}`);
      toast.success(`Proker "${editingProker.name}" berhasil dihapus.`);
      await invalidateProkers();
      setIsDeleteConfirmOpen(false);
      setIsFormOpen(false);
      resetForm();
    } catch (error: unknown) {
      console.error("[Calendar] Gagal menghapus proker:", error);
      let message = "Gagal menghapus data proker.";
      if (axios.isAxiosError<{ message?: string }>(error) && error.response?.data?.message) {
        message = error.response.data.message;
      }
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const toggleDivision = (division: string) => {
    setSelectedDivisions((prev) =>
      prev.includes(division)
        ? prev.filter((d) => d !== division)
        : [...prev, division]
    );
  };

  const selectAllDivisions = () => {
    setSelectedDivisions(DIVISIONS.map((d) => d.value));
  };

  const selectOnlyMyDivision = () => {
    if (userDivision && userDivision !== "all" && userDivision !== "unknown") {
      setSelectedDivisions([userDivision]);
    }
  };

  const isToday = (day: number) => {
    const today = new Date();
    return (
      day === today.getDate() &&
      currentDate.getMonth() === today.getMonth() &&
      currentDate.getFullYear() === today.getFullYear()
    );
  };

  const canEdit =
    isAdmin ||
    !editingProker ||
    (editingProker !== null && editingProker.division === userDivision);

  return (
    <MainLayout>
      <div className="flex flex-col lg:flex-row gap-4 lg:h-[calc(100vh-120px)] lg:overflow-hidden animate-fade-in pb-4 lg:pb-2">
        {/* === SIDEBAR KIRI (KALENDER KECIL + FILTER) === */}
        <div className="w-full lg:w-64 flex-shrink-0 space-y-4 flex flex-col lg:h-full">
          {/* Mini Calendar */}
          <div className="card-pastel p-4 flex flex-col">
            <div className="flex justify-between items-center mb-3">
              <h3 className="font-bold text-foreground text-sm">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h3>
              <div className="flex gap-1">
                <button
                  type="button"
                  aria-label="Bulan sebelumnya"
                  onClick={() =>
                    setCurrentDate(
                      new Date(
                        currentDate.getFullYear(),
                        currentDate.getMonth() - 1,
                        1
                      )
                    )
                  }
                  className="p-1 hover:bg-muted rounded"
                >
                  <ChevronLeft size={14} />
                </button>
                <button
                  type="button"
                  aria-label="Bulan berikutnya"
                  onClick={() =>
                    setCurrentDate(
                      new Date(
                        currentDate.getFullYear(),
                        currentDate.getMonth() + 1,
                        1
                      )
                    )
                  }
                  className="p-1 hover:bg-muted rounded"
                >
                  <ChevronRight size={14} />
                </button>
              </div>
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-[10px] text-muted-foreground mb-1">
              {daysOfWeek.map((d) => (
                <div key={d}>{d}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-1 text-center text-xs">
              {daysInCurrentMonth.map((day, i) => {
                const isDayToday = day ? isToday(day) : false;
                const dayProkers = day ? getProkerForDate(day) : [];

                return (
                  <button
                    key={i}
                    type="button"
                    disabled={!day}
                    onClick={() => day && handleDateClick(day)}
                    className={cn(
                      "flex flex-col items-center gap-0.5 py-0.5 rounded-lg",
                      day ? "cursor-pointer" : "cursor-default"
                    )}
                  >
                    <div
                      className={cn(
                        "w-6 h-6 flex items-center justify-center rounded-full transition-all text-xs font-medium",
                        day ? "hover:bg-pink-100" : "",
                        isDayToday
                          ? "bg-pink-pastel text-white font-bold"
                          : "text-gray-600"
                      )}
                    >
                      {day}
                    </div>
                    {dayProkers.length > 0 && (
                      <div className="flex gap-0.5 justify-center">
                        {dayProkers.slice(0, 3).map((p) => (
                          <div
                            key={p.id}
                            className={cn(
                              "w-1 h-1 rounded-full",
                              getDivisionColor(p.division)
                            )}
                          />
                        ))}
                        {dayProkers.length > 3 && (
                          <div className="w-1 h-1 rounded-full bg-gray-300" />
                        )}
                      </div>
                    )}
                  </button>
                );
              })}
            </div>
          </div>

          {/* Filter Divisi */}
          <div className="card-pastel p-4 flex flex-col flex-1 min-h-[200px] lg:overflow-hidden">
            <div className="flex items-center justify-between mb-3 shrink-0">
              <h3 className="font-bold text-foreground text-sm">
                Filter Divisi
              </h3>
              <div className="flex items-center gap-1.5">
                <button
                  type="button"
                  onClick={selectAllDivisions}
                  className="text-[11px] font-bold text-pink-pastel hover:underline"
                >
                  Semua
                </button>
                {!isAdmin && userDivision !== "unknown" && (
                  <>
                    <span className="text-muted-foreground/50">·</span>
                    <button
                      type="button"
                      onClick={selectOnlyMyDivision}
                      className="text-[11px] font-bold text-baby-blue hover:underline"
                    >
                      Divisiku
                    </button>
                  </>
                )}
              </div>
            </div>

            <div className="flex-1 overflow-y-auto pr-1 scrollbar-pastel">
              <div className="grid grid-cols-2 lg:grid-cols-1 gap-1.5">
                {DIVISIONS.map((div) => {
                  const checked = selectedDivisions.includes(div.value);
                  return (
                    <label
                      key={div.value}
                      className="flex items-center gap-2.5 cursor-pointer group p-1.5 hover:bg-muted/50 rounded-lg transition-colors"
                    >
                      <input
                        type="checkbox"
                        checked={checked}
                        onChange={() => toggleDivision(div.value)}
                        className="sr-only"
                      />
                      <div
                        className={cn(
                          "w-3 h-3 rounded-full shrink-0 transition-all ring-2 ring-offset-1",
                          div.color,
                          checked
                            ? "ring-opacity-100 scale-110"
                            : "ring-opacity-0 scale-100 grayscale opacity-40"
                        )}
                      />
                      <span
                        className={cn(
                          "text-xs font-medium truncate",
                          checked
                            ? "text-foreground"
                            : "text-muted-foreground"
                        )}
                      >
                        {div.label}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          </div>
        </div>

        {/* === MAIN CALENDAR === */}
        <div className="flex-1 card-pastel p-4 lg:p-6 flex flex-col shadow-card border border-white/60 lg:h-full lg:overflow-hidden">
          <div className="flex flex-wrap items-center justify-between mb-4 gap-3 shrink-0">
            <div className="flex flex-wrap items-center gap-3">
              <h2 className="text-xl lg:text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-pink-pastel to-purple-500">
                {monthNames[currentDate.getMonth()]} {currentDate.getFullYear()}
              </h2>
              <div className="flex gap-1 bg-muted/60 p-1 rounded-xl">
                <button
                  type="button"
                  aria-label="Bulan sebelumnya"
                  onClick={() =>
                    setCurrentDate(
                      new Date(
                        currentDate.getFullYear(),
                        currentDate.getMonth() - 1,
                        1
                      )
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-white transition-colors"
                >
                  <ChevronLeft size={18} />
                </button>
                <button
                  type="button"
                  onClick={() => setCurrentDate(new Date())}
                  className="px-2.5 py-1 rounded-lg hover:bg-white text-xs font-bold text-foreground transition-colors"
                >
                  Hari Ini
                </button>
                <button
                  type="button"
                  aria-label="Bulan berikutnya"
                  onClick={() =>
                    setCurrentDate(
                      new Date(
                        currentDate.getFullYear(),
                        currentDate.getMonth() + 1,
                        1
                      )
                    )
                  }
                  className="p-1.5 rounded-lg hover:bg-white transition-colors"
                >
                  <ChevronRight size={18} />
                </button>
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {/* Compact Search Input */}
              <div className="relative w-full sm:w-44 md:w-52">
                <Search
                  size={14}
                  className="absolute left-3 top-1/2 -translate-y-1/2 text-muted-foreground"
                />
                <Input
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Cari proker..."
                  className="pl-8 pr-7 h-9 rounded-xl bg-white border-pink-100 shadow-sm text-xs"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery("")}
                    aria-label="Hapus pencarian proker"
                    className="absolute right-2 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground"
                  >
                    <X size={13} />
                  </button>
                )}
              </div>

              {/* View Mode Switcher (Grid | Daftar) */}
              <div className="inline-flex p-0.5 rounded-xl bg-muted/60 border border-border/40">
                <button
                  type="button"
                  onClick={() => setViewMode("grid")}
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                    viewMode === "grid"
                      ? "bg-white text-pink-600 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <LayoutGrid size={13} /> Grid
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode("list")}
                  className={cn(
                    "inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-bold transition-all",
                    viewMode === "list"
                      ? "bg-white text-pink-600 shadow-sm"
                      : "text-muted-foreground hover:text-foreground"
                  )}
                >
                  <ListIcon size={13} /> Daftar
                </button>
              </div>

              <Select
                value={currentDate.getMonth().toString()}
                onValueChange={(val) =>
                  setCurrentDate(
                    new Date(currentDate.getFullYear(), Number(val), 1)
                  )
                }
              >
                <SelectTrigger className="w-[126px] h-9 rounded-xl bg-white border-pink-100 shadow-sm text-xs font-semibold">
                  <SelectValue placeholder="Bulan" />
                </SelectTrigger>
                <SelectContent className="max-h-[300px]">
                  {monthNames.map((name, idx) => (
                    <SelectItem key={name} value={idx.toString()}>
                      {name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Select
                value={currentDate.getFullYear().toString()}
                onValueChange={(val) =>
                  setCurrentDate(
                    new Date(Number(val), currentDate.getMonth(), 1)
                  )
                }
              >
                <SelectTrigger className="w-[88px] h-9 rounded-xl bg-white border-pink-100 shadow-sm text-xs font-semibold">
                  <SelectValue placeholder="Tahun" />
                </SelectTrigger>
                <SelectContent>
                  {yearOptions.map((y) => (
                    <SelectItem key={y} value={y.toString()}>
                      {y}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              <Button
                type="button"
                variant="outline"
                size="icon"
                onClick={() => fetchProkers()}
                disabled={isLoading}
                className="rounded-full w-9 h-9 border-baby-blue/40 text-baby-blue hover:bg-baby-blue/20"
                title="Segarkan Kalender"
              >
                <RefreshCw
                  size={16}
                  className={cn(isLoading && "animate-spin")}
                />
              </Button>

              <Button
                type="button"
                onClick={() => setIsGuideOpen(true)}
                variant="outline"
                size="icon"
                className="rounded-full w-9 h-9 border-pink-pastel/40 text-pink-pastel hover:bg-pink-pastel hover:text-white"
                title="Panduan Kalender"
              >
                <HelpCircle size={18} />
              </Button>
            </div>
          </div>

          {/* Search status strip when filtering in Grid mode */}
          {searchQuery.trim() && viewMode === "grid" && (
            <div className="mb-3 rounded-2xl bg-pink-pastel/15 border border-pink-pastel/30 px-3.5 py-2 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0">
              <span>
                Ditemukan{" "}
                <strong className="text-foreground">
                  {filteredProkers.length} proker
                </strong>{" "}
                untuk &ldquo;{searchQuery.trim()}&rdquo; lintas semua bulan.
              </span>
              <button
                type="button"
                onClick={() => setViewMode("list")}
                className="font-bold text-pink-600 hover:underline"
              >
                Lihat Semua Hasil di Daftar →
              </button>
            </div>
          )}

          {/* Grid Kalender atau Daftar Agenda */}
          {viewMode === "grid" ? (
          <div className="flex-1 overflow-x-auto overflow-y-auto bg-white/60 rounded-3xl p-3 md:p-4 border border-white/70 scrollbar-pastel">
            <div className="min-w-[600px]">
              <div className="grid grid-cols-7 gap-2 mb-2 sticky top-0 bg-white/95 backdrop-blur-sm z-10 py-2 rounded-xl shadow-sm">
                {daysOfWeek.map((day) => (
                  <div
                    key={day}
                    className="text-center text-xs md:text-sm font-bold text-muted-foreground"
                  >
                    {day}
                  </div>
                ))}
              </div>
              <div className="grid grid-cols-7 gap-2 auto-rows-fr">
                {daysInCurrentMonth.map((day, i) => {
                  const dayProkers = day ? getProkerForDate(day) : [];
                  return (
                    <div
                      key={i}
                      onClick={() => day && handleDateClick(day)}
                      className={cn(
                        "min-h-[96px] p-2 rounded-2xl border transition-all relative group flex flex-col",
                        day
                          ? "bg-white border-border/40 hover:border-pink-pastel/60 hover:shadow-md cursor-pointer"
                          : "bg-muted/10 border-transparent"
                      )}
                    >
                      {day && (
                        <>
                          <div className="flex items-center justify-between mb-1.5 shrink-0">
                            <div
                              className={cn(
                                "w-7 h-7 rounded-lg flex items-center justify-center text-xs md:text-sm font-bold",
                                isToday(day)
                                  ? "bg-pink-pastel text-white shadow-sm"
                                  : "text-muted-foreground group-hover:text-foreground"
                              )}
                            >
                              {day}
                            </div>
                            <Plus
                              size={14}
                              className="text-pink-pastel opacity-0 group-hover:opacity-100 transition-opacity"
                            />
                          </div>
                          <div className="space-y-1 overflow-y-auto max-h-[84px] scrollbar-pastel">
                            {dayProkers.map((proker) => (
                              <div
                                key={proker.id}
                                title={`${proker.name} (${getDivisionLabel(proker.division)})`}
                                className={cn(
                                  "text-[10px] px-2 py-1 rounded-md truncate text-white font-semibold shadow-sm",
                                  getDivisionColor(proker.division)
                                )}
                              >
                                {proker.name}
                              </div>
                            ))}
                          </div>
                        </>
                      )}
                    </div>
                  );
                })}
              </div>
            </div>
          </div>
          ) : (
            <div className="flex-1 overflow-y-auto bg-white/60 rounded-3xl p-4 border border-white/70 scrollbar-pastel space-y-4">
              <div className="flex flex-wrap items-center justify-between gap-2 pb-2 border-b border-border/40">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setListScope("all")}
                    className={cn(
                      "px-3 py-1 rounded-full text-xs font-bold transition-colors",
                      listScope === "all" || searchQuery.trim() !== ""
                        ? "bg-pink-pastel text-white"
                        : "bg-white text-muted-foreground hover:text-foreground border border-border/50"
                    )}
                  >
                    Semua Bulan ({filteredProkers.length})
                  </button>
                  {!searchQuery.trim() && (
                    <button
                      type="button"
                      onClick={() => setListScope("month")}
                      className={cn(
                        "px-3 py-1 rounded-full text-xs font-bold transition-colors",
                        listScope === "month"
                          ? "bg-baby-blue text-white"
                          : "bg-white text-muted-foreground hover:text-foreground border border-border/50"
                      )}
                    >
                      {monthNames[currentDate.getMonth()]}{" "}
                      {currentDate.getFullYear()}
                    </button>
                  )}
                </div>
                <Button
                  type="button"
                  size="sm"
                  onClick={() => openCreateForm(new Date())}
                  className="h-8 rounded-full bg-gradient-to-r from-baby-blue to-pink-pastel text-white font-bold text-xs px-3.5"
                >
                  <Plus size={14} className="mr-1" /> Tambah Proker
                </Button>
              </div>

              {agendaGroups.length === 0 ? (
                <div className="text-center py-14 text-muted-foreground text-sm">
                  {searchQuery.trim()
                    ? `Tidak ada proker yang cocok dengan "${searchQuery.trim()}".`
                    : "Belum ada proker pada filter yang dipilih."}
                </div>
              ) : (
                <div className="space-y-5">
                  {agendaGroups.map((group) => (
                    <div key={group.key} className="space-y-2.5">
                      <h3 className="text-xs font-extrabold uppercase tracking-wider text-muted-foreground px-1">
                        {group.label} ({group.items.length})
                      </h3>
                      <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
                        {group.items.map((proker) => {
                          const isMyProker =
                            isAdmin || proker.division === userDivision;
                          const sameDay =
                            proker.startDateStr === proker.endDateStr;
                          const dateText = sameDay
                            ? `${proker.startDate.getDate()} ${monthNames[proker.startDate.getMonth()]} ${proker.startDate.getFullYear()}`
                            : `${proker.startDate.getDate()} ${monthNames[proker.startDate.getMonth()]} – ${proker.endDate.getDate()} ${monthNames[proker.endDate.getMonth()]} ${proker.endDate.getFullYear()}`;
                          return (
                            <button
                              key={proker.id}
                              type="button"
                              onClick={() => handleProkerSelect(proker)}
                              className="w-full text-left group flex items-center justify-between gap-3 p-3.5 rounded-2xl bg-white border border-border/50 hover:border-pink-pastel/60 hover:shadow-sm transition-all"
                            >
                              <div className="flex items-start gap-3 min-w-0">
                                <div
                                  className={cn(
                                    "w-1.5 self-stretch rounded-full shrink-0",
                                    getDivisionColor(proker.division)
                                  )}
                                />
                                <div className="min-w-0 space-y-1">
                                  <p className="font-bold text-sm text-foreground group-hover:text-pink-600 transition-colors break-words">
                                    {proker.name}
                                  </p>
                                  <div className="flex flex-wrap items-center gap-1.5 text-[11px] text-muted-foreground">
                                    <span
                                      className={cn(
                                        "px-2 py-0.5 rounded-full text-white text-[10px] font-bold",
                                        getDivisionColor(proker.division)
                                      )}
                                    >
                                      {getDivisionLabel(proker.division)}
                                    </span>
                                    <span>{dateText}</span>
                                    {proker.time && (
                                      <span className="inline-flex items-center gap-0.5 bg-muted px-1.5 py-0.5 rounded-full">
                                        <Clock size={10} /> {proker.time}
                                      </span>
                                    )}
                                  </div>
                                  {proker.description && (
                                    <p className="text-xs text-muted-foreground line-clamp-1">
                                      {proker.description}
                                    </p>
                                  )}
                                </div>
                              </div>
                              <div className="w-8 h-8 rounded-full bg-muted/60 flex items-center justify-center text-muted-foreground group-hover:bg-pink-50 group-hover:text-pink-500 shrink-0">
                                {isMyProker ? (
                                  <Edit3 size={15} />
                                ) : (
                                  <Eye size={15} />
                                )}
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      </div>

      {/* === POPUP LIST KEGIATAN === */}
      <Dialog open={isListOpen} onOpenChange={setIsListOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl border-0 shadow-2xl bg-white/95 backdrop-blur-xl p-0 gap-0 overflow-hidden">
          <div className="bg-gradient-to-r from-pink-500/10 to-purple-500/10 p-6 border-b border-pink-100">
            <DialogHeader>
              <DialogTitle className="text-xl font-bold flex items-center gap-3 text-gray-800">
                <div className="w-10 h-10 rounded-full bg-white shadow-sm flex items-center justify-center text-pink-500">
                  <CalendarIcon size={20} />
                </div>
                <div>
                  <span className="block text-sm font-normal text-muted-foreground">
                    Jadwal Tanggal
                  </span>
                  {selectedDate?.getDate()}{" "}
                  {selectedDate ? monthNames[selectedDate.getMonth()] : ""}{" "}
                  {selectedDate?.getFullYear()}
                </div>
              </DialogTitle>
            </DialogHeader>
          </div>

          <div className="p-4 space-y-3 max-h-[60vh] overflow-y-auto scrollbar-pastel">
            {selectedDateProkers.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">
                <p>Belum ada kegiatan nih 💤</p>
              </div>
            ) : (
              selectedDateProkers.map((proker) => {
                const isMyProker = isAdmin || proker.division === userDivision;
                return (
                  <button
                    key={proker.id}
                    type="button"
                    onClick={() => handleProkerSelect(proker)}
                    className="w-full text-left group relative flex items-center justify-between p-4 rounded-2xl bg-white border border-gray-100 hover:border-pink-200 hover:shadow-md cursor-pointer transition-all duration-200 hover:scale-[1.01]"
                  >
                    <div className="flex items-center gap-3.5 min-w-0">
                      <div
                        className={cn(
                          "w-1.5 h-10 rounded-full shrink-0",
                          getDivisionColor(proker.division)
                        )}
                      />
                      <div className="min-w-0">
                        <h4 className="font-bold text-gray-800 group-hover:text-pink-600 transition-colors truncate text-base">
                          {proker.name}
                        </h4>
                        <div className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground mt-1">
                          <span
                            className={cn(
                              "px-2 py-0.5 rounded-full text-white text-[10px] font-bold shadow-sm",
                              getDivisionColor(proker.division)
                            )}
                          >
                            {getDivisionLabel(proker.division)}
                          </span>
                          <span className="flex items-center gap-1 bg-gray-100 px-2 py-0.5 rounded-full">
                            <Clock size={10} />{" "}
                            {proker.time || "Sepanjang hari"}
                          </span>
                        </div>
                      </div>
                    </div>
                    <div className="w-8 h-8 rounded-full bg-gray-50 flex items-center justify-center text-gray-400 group-hover:bg-pink-50 group-hover:text-pink-500 transition-colors shrink-0">
                      {isMyProker ? <Edit3 size={16} /> : <Eye size={16} />}
                    </div>
                  </button>
                );
              })
            )}
          </div>

          <div className="p-4 border-t bg-gray-50/50">
            <Button
              type="button"
              onClick={() => selectedDate && openCreateForm(selectedDate)}
              className="w-full h-12 rounded-xl bg-gradient-to-r from-baby-blue to-lavender hover:opacity-95 text-foreground font-bold shadow-sm transition-transform active:scale-95"
            >
              <Plus size={18} className="mr-2" /> Tambah Kegiatan Baru
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* === POPUP FORMULIR === */}
      <Dialog open={isFormOpen} onOpenChange={setIsFormOpen}>
        <DialogContent className="sm:max-w-lg rounded-3xl border-0 shadow-2xl bg-white/95 backdrop-blur-xl p-0 gap-0 overflow-hidden">
          <div className="bg-gradient-to-r from-pink-500 to-purple-600 p-6 text-white relative overflow-hidden">
            <div className="absolute top-0 right-0 w-32 h-32 bg-white/10 rounded-full blur-2xl -mr-10 -mt-10" />
            <DialogHeader className="relative z-10">
              <DialogTitle className="text-2xl font-bold flex items-center gap-2">
                {!canEdit ? (
                  <>
                    <Lock size={22} className="opacity-85" />
                    <span>Detail Proker</span>
                  </>
                ) : (
                  <>
                    {editingProker ? (
                      <Edit3 size={22} className="opacity-85" />
                    ) : (
                      <Plus size={22} className="opacity-85" />
                    )}
                    <span>
                      {editingProker
                        ? "Edit Program Kerja"
                        : "Tambah Program Kerja"}
                    </span>
                  </>
                )}
              </DialogTitle>
              <DialogDescription className="text-white/85">
                {!canEdit
                  ? "Lihat informasi lengkap kegiatan dari divisi terkait."
                  : editingProker
                  ? "Perbarui detail kegiatan ini."
                  : "Isi detail untuk menambahkan kegiatan baru."}
              </DialogDescription>
            </DialogHeader>
          </div>

          <div className="p-6 space-y-5 max-h-[68vh] overflow-y-auto scrollbar-pastel">
            {!canEdit && (
              <div className="bg-amber-50 text-amber-800 px-4 py-3 rounded-xl border border-amber-200 flex items-start gap-3 shadow-sm">
                <AlertCircle
                  className="shrink-0 mt-0.5 text-amber-600"
                  size={20}
                />
                <div className="text-sm">
                  <strong className="font-semibold">Mode Baca Saja</strong>
                  <p className="opacity-90 text-xs mt-0.5">
                    Anda hanya dapat melihat proker dari divisi lain.
                  </p>
                </div>
              </div>
            )}

            <div className="grid gap-4">
              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">
                  Nama Kegiatan
                </label>
                <Input
                  value={formData.name}
                  onChange={(e) =>
                    setFormData({ ...formData, name: e.target.value })
                  }
                  className="h-11 bg-gray-50/50 border-gray-200 focus:bg-white focus:ring-2 focus:ring-pink-200 rounded-xl font-medium"
                  placeholder="Contoh: Rapat Kerja Perdana"
                  disabled={!canEdit}
                />
              </div>

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">
                  Divisi Penanggung Jawab
                </label>
                <Select
                  value={formData.division}
                  onValueChange={(value) =>
                    setFormData({ ...formData, division: value })
                  }
                  disabled={!isAdmin || !canEdit}
                >
                  <SelectTrigger className="h-11 bg-gray-50/50 border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200">
                    <SelectValue placeholder="Pilih divisi..." />
                  </SelectTrigger>
                  <SelectContent className="rounded-xl border-gray-100 shadow-xl">
                    {DIVISIONS.map((div) => (
                      <SelectItem
                        key={div.value}
                        value={div.value}
                        className="rounded-lg my-0.5 cursor-pointer focus:bg-pink-50"
                      >
                        <div className="flex items-center gap-2">
                          <div
                            className={cn("w-2 h-2 rounded-full", div.color)}
                          />
                          {div.label}
                        </div>
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
                {!isAdmin && (
                  <p className="text-[11px] text-muted-foreground ml-1 flex items-center gap-1">
                    <Lock size={11} /> Otomatis sesuai divisi Anda.
                  </p>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1 flex items-center gap-1">
                    <CalendarIcon size={12} /> Mulai
                  </label>
                  <Input
                    type="date"
                    value={formData.startDate}
                    onChange={(e) =>
                      setFormData({ ...formData, startDate: e.target.value })
                    }
                    className="h-11 bg-gray-50/50 border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200"
                    disabled={!canEdit}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1 flex items-center gap-1">
                    <CalendarIcon size={12} /> Selesai
                  </label>
                  <Input
                    type="date"
                    min={formData.startDate || undefined}
                    value={formData.endDate}
                    onChange={(e) =>
                      setFormData({ ...formData, endDate: e.target.value })
                    }
                    className="h-11 bg-gray-50/50 border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200"
                    disabled={!canEdit}
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1 flex items-center gap-1">
                    <Clock size={12} /> Waktu
                  </label>
                  <Input
                    type="time"
                    value={formData.time}
                    onChange={(e) =>
                      setFormData({ ...formData, time: e.target.value })
                    }
                    className="h-11 bg-gray-50/50 border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200"
                    disabled={!canEdit}
                  />
                </div>
                <div className="space-y-1.5">
                  <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1 flex items-center gap-1">
                    <Link2 size={12} /> Link Dokumen
                  </label>
                  {canEdit ? (
                    <Input
                      type="url"
                      placeholder="https://..."
                      value={formData.link}
                      onChange={(e) =>
                        setFormData({ ...formData, link: e.target.value })
                      }
                      className="h-11 bg-gray-50/50 border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200"
                    />
                  ) : formData.link && isValidHttpUrl(formData.link) ? (
                    <a
                      href={formData.link}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="h-11 px-3 rounded-xl bg-baby-blue/20 hover:bg-baby-blue/35 border border-baby-blue/40 text-foreground font-semibold text-xs flex items-center justify-between gap-2 transition-colors"
                    >
                      <span className="truncate">Buka Link Dokumen</span>
                      <ExternalLink size={14} className="shrink-0" />
                    </a>
                  ) : (
                    <Input
                      value={formData.link || "-"}
                      disabled
                      className="h-11 bg-gray-50/50 border-gray-200 rounded-xl"
                    />
                  )}
                </div>
              </div>

              {canEdit && formData.link.trim() && isValidHttpUrl(formData.link.trim()) && (
                <a
                  href={formData.link.trim()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-bold text-pink-pastel hover:underline w-fit"
                >
                  <ExternalLink size={13} /> Pratinjau Link Dokumen
                </a>
              )}

              <div className="space-y-1.5">
                <label className="text-xs font-bold text-gray-500 uppercase tracking-wider ml-1">
                  Deskripsi
                </label>
                <Textarea
                  placeholder="Tuliskan detail kegiatan di sini..."
                  value={formData.description}
                  onChange={(e) =>
                    setFormData({ ...formData, description: e.target.value })
                  }
                  className="min-h-[96px] bg-gray-50/50 border-gray-200 rounded-xl focus:ring-2 focus:ring-pink-200 resize-none"
                  disabled={!canEdit}
                />
              </div>
            </div>
          </div>

          <div className="p-4 border-t bg-gray-50/50 flex gap-3">
            {canEdit ? (
              <>
                {editingProker && (
                  <Button
                    type="button"
                    onClick={() => setIsDeleteConfirmOpen(true)}
                    disabled={isSaving || isDeleting}
                    variant="destructive"
                    className="h-11 w-11 p-0 rounded-xl bg-red-100 text-red-600 hover:bg-red-200 hover:text-red-700 shadow-sm shrink-0"
                    title="Hapus Proker"
                    aria-label="Hapus Proker"
                  >
                    <Trash2 size={18} />
                  </Button>
                )}
                <Button
                  type="button"
                  onClick={() => {
                    setIsFormOpen(false);
                    resetForm();
                  }}
                  disabled={isSaving}
                  variant="outline"
                  className="h-11 flex-1 rounded-xl border-gray-200 hover:bg-gray-100 font-medium text-gray-600"
                >
                  Batal
                </Button>
                <Button
                  type="button"
                  onClick={handleSave}
                  disabled={!formData.name.trim() || !formData.division || isSaving}
                  className="h-11 flex-[2] rounded-xl bg-gradient-to-r from-pink-500 to-purple-600 hover:opacity-90 text-white font-bold shadow-lg shadow-purple-200 transition-transform active:scale-95"
                >
                  {isSaving ? (
                    <span className="inline-flex items-center gap-2">
                      <Loader2 size={16} className="animate-spin" />
                      Menyimpan...
                    </span>
                  ) : editingProker ? (
                    "Simpan Perubahan"
                  ) : (
                    "Buat Proker"
                  )}
                </Button>
              </>
            ) : (
              <Button
                type="button"
                onClick={() => {
                  setIsFormOpen(false);
                  resetForm();
                }}
                className="w-full h-11 rounded-xl bg-foreground text-white hover:opacity-90"
              >
                Tutup
              </Button>
            )}
          </div>
        </DialogContent>
      </Dialog>

      {/* === KONFIRMASI HAPUS === */}
      <AlertDialog
        open={isDeleteConfirmOpen}
        onOpenChange={setIsDeleteConfirmOpen}
      >
        <AlertDialogContent className="rounded-3xl border-0 shadow-2xl">
          <AlertDialogHeader>
            <AlertDialogTitle>Hapus Program Kerja?</AlertDialogTitle>
            <AlertDialogDescription>
              Kegiatan{" "}
              <strong className="text-foreground">
                &ldquo;{editingProker?.name}&rdquo;
              </strong>{" "}
              akan dihapus permanen dari kalender proker. Tindakan ini tidak
              bisa dibatalkan.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel
              disabled={isDeleting}
              className="rounded-xl"
            >
              Batal
            </AlertDialogCancel>
            <AlertDialogAction
              onClick={(e) => {
                e.preventDefault();
                handleConfirmDelete();
              }}
              disabled={isDeleting}
              className="rounded-xl bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? (
                <span className="inline-flex items-center gap-2">
                  <Loader2 size={14} className="animate-spin" />
                  Menghapus...
                </span>
              ) : (
                "Ya, Hapus"
              )}
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>

      {/* === GUIDE DIALOG === */}
      <Dialog open={isGuideOpen} onOpenChange={setIsGuideOpen}>
        <DialogContent className="sm:max-w-md rounded-3xl border-0 shadow-2xl bg-white/95 backdrop-blur-xl p-0 overflow-hidden">
          <div className="bg-gradient-to-br from-pink-pastel to-purple-400 p-6 text-white text-center">
            <CalendarIcon size={44} className="mx-auto mb-3 opacity-90" />
            <h2 className="text-2xl font-bold">Selamat Datang di Kalender!</h2>
            <p className="opacity-90 mt-1 text-sm">
              Kelola proker E-MAILKOMP dengan mudah dan estetik ✨
            </p>
          </div>
          <div className="p-6 space-y-4">
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-baby-blue/25 text-baby-blue flex items-center justify-center font-bold shrink-0">
                1
              </div>
              <div>
                <h4 className="font-bold text-foreground">Lihat Jadwal</h4>
                <p className="text-sm text-muted-foreground">
                  Klik tanggal untuk melihat daftar proker atau detail dokumen di
                  hari itu.
                </p>
              </div>
            </div>
            <div className="flex items-start gap-3">
              <div className="w-8 h-8 rounded-full bg-pink-pastel/25 text-pink-pastel flex items-center justify-center font-bold shrink-0">
                2
              </div>
              <div>
                <h4 className="font-bold text-foreground">Tambah Proker</h4>
                <p className="text-sm text-muted-foreground">
                  Pilih tanggal, lalu isi detail proker. Divisi akan terisi
                  otomatis sesuai akun Anda.
                </p>
              </div>
            </div>
            <Button
              type="button"
              onClick={() => setIsGuideOpen(false)}
              className="w-full bg-foreground text-white rounded-xl mt-2"
            >
              Mengerti, Gass!
            </Button>
          </div>
        </DialogContent>
      </Dialog>
    </MainLayout>
  );
}
