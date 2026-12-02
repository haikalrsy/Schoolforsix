"use client";

import React, { useCallback, useEffect, useState } from "react";
import { Users, Search, CheckCircle2, Key, UserPlus } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { DEMO_USERS } from "@/lib/data/mock-school-data";
import { DEFAULT_ROLE_PERMISSIONS, UserRoleName } from "@/types/rbac";

const ROLE_DISPLAY: Record<UserRoleName, string> = {
  SUPER_ADMIN: "Admin Utama",
  SCHOOL_PRINCIPAL: "Kepala Sekolah",
  TEACHER: "Guru",
  ADMIN_STAFF: "Staf Tata Usaha",
  STUDENT: "Siswa",
  PARENT: "Orang Tua / Wali",
};

interface UserRow {
  id: string;
  fullName: string;
  email: string;
  role: UserRoleName;
  className?: string | null;
  isActive?: boolean;
}

interface ClassOption {
  id: string;
  name: string;
}

export default function UsersManagementPage() {
  const [users, setUsers] = useState<UserRow[]>(
    DEMO_USERS.map((u) => ({
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      role: u.role,
      isActive: true,
    }))
  );
  const [classes, setClasses] = useState<ClassOption[]>([]);
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");

  // Add account form state
  const [showForm, setShowForm] = useState(false);
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRoleName>("STUDENT");
  const [classId, setClassId] = useState("");
  const [gender, setGender] = useState<"L" | "P">("L");
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ type: "ok" | "err"; text: string } | null>(null);

  const loadUsers = useCallback(async () => {
    try {
      const res = await fetch("/api/v1/users");
      if (!res.ok) return;
      const json = await res.json();
      if (json.success && Array.isArray(json.data)) {
        setUsers(json.data);
        setClasses(json.classes || []);
      }
    } catch {
      // Keep fallback demo list if offline
    }
  }, []);

  useEffect(() => {
    loadUsers();
  }, [loadUsers]);

  const handleCreateUser = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setFeedback(null);
    try {
      const res = await fetch("/api/v1/users", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          fullName,
          email,
          password,
          role,
          classId: role === "STUDENT" && classId ? classId : undefined,
          gender,
        }),
      });
      const json = await res.json();
      if (!res.ok || !json.success) {
        setFeedback({ type: "err", text: json.error || "Gagal membuat akun baru." });
      } else {
        setUsers((prev) => [json.data, ...prev]);
        setFeedback({
          type: "ok",
          text: json.message || `Akun ${json.data.fullName} berhasil ditambahkan.`,
        });
        setFullName("");
        setEmail("");
        setPassword("");
        setClassId("");
        setShowForm(false);
      }
    } catch {
      setFeedback({ type: "err", text: "Terjadi gangguan koneksi saat membuat akun." });
    } finally {
      setSubmitting(false);
    }
  };

  const filteredUsers = users.filter((u) => {
    const q = search.toLowerCase();
    const matchQ =
      !q ||
      u.fullName.toLowerCase().includes(q) ||
      u.email.toLowerCase().includes(q) ||
      (u.className || "").toLowerCase().includes(q);
    const matchRole = !roleFilter || u.role === roleFilter;
    return matchQ && matchRole;
  });

  const roles: UserRoleName[] = [
    "SUPER_ADMIN",
    "SCHOOL_PRINCIPAL",
    "TEACHER",
    "ADMIN_STAFF",
    "STUDENT",
    "PARENT",
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-zinc-200/80 pb-5 dark:border-zinc-800">
        <div>
          <h1 className="text-lg font-semibold tracking-tight text-zinc-950 dark:text-zinc-50">
            Akun Pengguna &amp; Hak Akses
          </h1>
          <p className="text-xs text-zinc-500 mt-0.5">
            Mengatur siapa saja yang boleh melihat atau mengubah data sekolah sesuai perannya.
          </p>
        </div>
        <Button onClick={() => setShowForm((v) => !v)} className="gap-1.5 w-fit">
          <UserPlus className="h-3.5 w-3.5" />
          {showForm ? "Tutup Form" : "Tambah Akun Baru"}
        </Button>
      </div>

      {feedback && (
        <div
          className={`rounded-xl border px-4 py-3 text-xs ${
            feedback.type === "ok"
              ? "border-emerald-200 bg-emerald-50/80 text-emerald-800 dark:border-emerald-900/50 dark:bg-emerald-950/30 dark:text-emerald-200"
              : "border-rose-200 bg-rose-50/80 text-rose-800 dark:border-rose-900/50 dark:bg-rose-950/30 dark:text-rose-200"
          }`}
        >
          {feedback.text}
        </div>
      )}

      {showForm && (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <UserPlus className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
              Buat Akun Pengguna Baru
            </CardTitle>
            <CardDescription>
              Akun langsung tersimpan di database Neon PostgreSQL dan bisa langsung digunakan untuk login.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleCreateUser} className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Nama Lengkap</label>
                <Input
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  placeholder="Contoh: Siti Rahmawati"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Email Login</label>
                <Input
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="nama@smkn46.sch.id"
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kata Sandi</label>
                <Input
                  type="password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Minimal 6 karakter"
                  minLength={6}
                  required
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Peran Akun</label>
                <select
                  value={role}
                  onChange={(e) => setRole(e.target.value as UserRoleName)}
                  className="w-full h-9 rounded-lg border border-zinc-200 bg-white/80 px-2.5 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                >
                  {roles.map((r) => (
                    <option key={r} value={r}>
                      {ROLE_DISPLAY[r]}
                    </option>
                  ))}
                </select>
              </div>

              {role === "STUDENT" && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Kelas Siswa</label>
                  <select
                    value={classId}
                    onChange={(e) => setClassId(e.target.value)}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white/80 px-2.5 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <option value="">-- Pilih Kelas --</option>
                    {classes.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {(role === "STUDENT" || role === "TEACHER") && (
                <div className="space-y-1">
                  <label className="text-xs font-medium text-zinc-700 dark:text-zinc-300">Jenis Kelamin</label>
                  <select
                    value={gender}
                    onChange={(e) => setGender(e.target.value as "L" | "P")}
                    className="w-full h-9 rounded-lg border border-zinc-200 bg-white/80 px-2.5 text-xs text-zinc-800 dark:border-zinc-800 dark:bg-zinc-900 dark:text-zinc-200"
                  >
                    <option value="L">Laki-laki (L)</option>
                    <option value="P">Perempuan (P)</option>
                  </select>
                </div>
              )}

              <div className="sm:col-span-2 lg:col-span-3 flex justify-end pt-1">
                <Button type="submit" isLoading={submitting} className="gap-1.5">
                  <UserPlus className="h-3.5 w-3.5" />
                  Simpan Akun Baru
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      {/* Role Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {roles.map((r) => {
          const perms = DEFAULT_ROLE_PERMISSIONS[r];
          const permText = perms.includes("*") ? "Akses Penuh" : `${perms.length} hak akses`;
          return (
            <Card key={r} className="border border-zinc-200/70">
              <CardContent className="p-3 space-y-1">
                <div className="flex items-center justify-between">
                  <Key className="h-3.5 w-3.5 text-zinc-700 dark:text-zinc-300" />
                  <span className="text-[10px] font-medium text-zinc-400">{permText}</span>
                </div>
                <div className="text-xs font-semibold text-zinc-900 dark:text-white truncate">
                  {ROLE_DISPLAY[r]}
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-zinc-400" />
          <Input
            placeholder="Cari nama, email, atau kelas..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-8.5 rounded-lg border border-zinc-200 bg-white px-2.5 text-xs dark:border-zinc-800 dark:bg-zinc-900"
        >
          <option value="">Semua Peran</option>
          {roles.map((r) => (
            <option key={r} value={r}>
              {ROLE_DISPLAY[r]}
            </option>
          ))}
        </select>
      </div>

      {/* User Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-zinc-700 dark:text-zinc-300" />
            Daftar Akun Terdaftar ({filteredUsers.length})
          </CardTitle>
          <CardDescription>Semua akun dilengkapi kata sandi terenkripsi dan pembatasan akses per peran.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-zinc-100 dark:border-zinc-800 text-zinc-500">
                <tr>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Nama Lengkap</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Email</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Peran Akun</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Kelas</th>
                  <th className="py-2 text-left text-[11px] font-medium text-zinc-500 uppercase tracking-wide">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-zinc-100 dark:divide-zinc-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 font-medium text-zinc-900 dark:text-zinc-100">{u.fullName}</td>
                    <td className="py-2.5 font-mono text-zinc-500">{u.email}</td>
                    <td className="py-2.5">
                      <Badge variant="secondary">{ROLE_DISPLAY[u.role] || u.role}</Badge>
                    </td>
                    <td className="py-2.5 text-zinc-500">{u.className || "-"}</td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" /> {u.isActive === false ? "Nonaktif" : "Aktif"}
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
