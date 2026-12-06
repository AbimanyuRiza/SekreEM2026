export interface AuthUser {
  id: number;
  name: string;
  email: string;
}

const TOKEN_KEY = "auth_token";
const USER_KEY = "user_data";

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(TOKEN_KEY);
  } catch {
    return null;
  }
}

export function getStoredUser(): AuthUser | null {
  try {
    const raw = localStorage.getItem(USER_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return null;
    const candidate = parsed as Record<string, unknown>;
    if (typeof candidate.email !== "string" || typeof candidate.name !== "string") {
      return null;
    }
    return {
      id: typeof candidate.id === "number" ? candidate.id : 0,
      name: candidate.name,
      email: candidate.email,
    };
  } catch (error) {
    console.error("[auth] Gagal membaca user_data:", error);
    return null;
  }
}

export function saveAuthSession(token: string, user: AuthUser): void {
  try {
    localStorage.setItem(TOKEN_KEY, token);
    localStorage.setItem(USER_KEY, JSON.stringify(user));
  } catch (error) {
    console.error("[auth] Gagal menyimpan sesi login:", error);
  }
}

export function clearAuthSession(): void {
  try {
    localStorage.removeItem(TOKEN_KEY);
    localStorage.removeItem(USER_KEY);
    // Clean up legacy mistaken key from old Settings.tsx
    localStorage.removeItem("token");
  } catch (error) {
    console.error("[auth] Gagal menghapus sesi login:", error);
  }
}

export function isAuthenticated(): boolean {
  return Boolean(getAuthToken() && getStoredUser());
}

export function isSuperAdminUser(
  user: AuthUser | null = getStoredUser()
): boolean {
  const email = (user?.email ?? "").trim().toLowerCase();
  return email === "emailkomp@em.uns.ac.id" || email.includes("admin");
}

export function isSekumUser(user: AuthUser | null = getStoredUser()): boolean {
  if (isSuperAdminUser(user)) return true;
  const email = (user?.email ?? "").toLowerCase();
  return email.includes("sekum") || email.includes("sekretaris");
}

/**
 * Super Admin, Ketua Umum, and Wakil Ketua Umum hold full Calendar Admin rights.
 */
export function isCalendarAdminUser(
  user: AuthUser | null = getStoredUser()
): boolean {
  if (isSuperAdminUser(user)) return true;
  const email = (user?.email ?? "").toLowerCase();
  return email.includes("ketum");
}
