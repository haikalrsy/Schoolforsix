"use client";

import React, { useState } from "react";
import { ShieldCheck, Users, Search, CheckCircle2, Key } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DEMO_USERS } from "@/lib/data/mock-school-data";
import { DEFAULT_ROLE_PERMISSIONS, UserRoleName } from "@/types/rbac";

export default function UsersManagementPage() {
  const [search, setSearch] = useState("");
  const [roleFilter, setRoleFilter] = useState<string>("");

  const filteredUsers = DEMO_USERS.filter((u) => {
    const q = search.toLowerCase();
    const matchQ = !q || u.fullName.toLowerCase().includes(q) || u.email.toLowerCase().includes(q);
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
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200/80 pb-5 dark:border-slate-800">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-slate-900 dark:text-white flex items-center gap-2">
            <ShieldCheck className="h-5 w-5 text-indigo-600" />
            Manajemen Pengguna & Matriks Hak Akses (RBAC)
          </h1>
          <p className="text-xs text-slate-500 mt-0.5">
            Kontrol akses berbasis peran dengan isolasi data tingkat sumber daya.
          </p>
        </div>
      </div>

      {/* Role Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        {roles.map((r) => (
          <Card key={r} className="border border-slate-200/70">
            <CardContent className="p-3 space-y-1">
              <div className="flex items-center justify-between">
                <Key className="h-3.5 w-3.5 text-indigo-600" />
                <span className="text-[10px] font-bold text-slate-400">
                  {DEFAULT_ROLE_PERMISSIONS[r].length} izin
                </span>
              </div>
              <div className="text-[11px] font-bold text-slate-900 dark:text-white truncate">{r}</div>
            </CardContent>
          </Card>
        ))}
      </div>

      {/* Filters */}
      <div className="flex flex-wrap gap-2">
        <div className="relative flex-1 min-w-48">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-3.5 w-3.5 text-slate-400" />
          <Input
            placeholder="Cari nama atau email pengguna..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="pl-9 h-8.5 text-xs"
          />
        </div>
        <select
          value={roleFilter}
          onChange={(e) => setRoleFilter(e.target.value)}
          className="h-8.5 rounded-lg border border-slate-200 bg-white px-2.5 text-xs dark:border-slate-800 dark:bg-slate-900"
        >
          <option value="">Semua Peran</option>
          {roles.map((r) => (
            <option key={r} value={r}>{r}</option>
          ))}
        </select>
      </div>

      {/* User Table */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Users className="h-4 w-4 text-indigo-600" />
            Daftar Akun Terdaftar ({filteredUsers.length})
          </CardTitle>
          <CardDescription>Seluruh akun terlindungi hashing bcrypt dan sesi bertanda tangan HMAC-SHA256.</CardDescription>
        </CardHeader>
        <CardContent>
          <div className="overflow-x-auto">
            <table className="w-full text-xs">
              <thead className="border-b border-slate-100 dark:border-slate-800 text-slate-500">
                <tr>
                  <th className="py-2 text-left font-semibold">Nama Lengkap</th>
                  <th className="py-2 text-left font-semibold">Email</th>
                  <th className="py-2 text-left font-semibold">Peran RBAC</th>
                  <th className="py-2 text-left font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                {filteredUsers.map((u) => (
                  <tr key={u.id}>
                    <td className="py-2.5 font-medium text-slate-900 dark:text-slate-100">{u.fullName}</td>
                    <td className="py-2.5 font-mono text-slate-500">{u.email}</td>
                    <td className="py-2.5">
                      <Badge variant="indigo">{u.role}</Badge>
                    </td>
                    <td className="py-2.5">
                      <span className="inline-flex items-center gap-1 text-emerald-600 font-medium">
                        <CheckCircle2 className="h-3.5 w-3.5" /> Aktif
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
