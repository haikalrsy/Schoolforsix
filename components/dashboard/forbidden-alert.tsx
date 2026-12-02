"use client";

import React, { useState } from "react";
import { useSearchParams, useRouter } from "next/navigation";
import { ShieldAlert, X } from "lucide-react";

export function ForbiddenAlert() {
  const searchParams = useSearchParams();
  const router = useRouter();
  const [dismissed, setDismissed] = useState(false);

  const isForbidden = searchParams.get("forbidden") === "1";
  if (!isForbidden || dismissed) return null;

  const handleClose = () => {
    setDismissed(true);
    router.replace("/");
  };

  return (
    <div className="flex items-center justify-between gap-3 rounded-lg border border-rose-200/80 bg-rose-50/70 px-4 py-3 text-xs text-rose-800 dark:border-rose-900/60 dark:bg-rose-950/30 dark:text-rose-200 animate-fade-up">
      <div className="flex items-center gap-2.5">
        <ShieldAlert className="h-4 w-4 shrink-0 text-rose-600 dark:text-rose-400" />
        <span>
          <strong>Akses Ditolak (RBAC):</strong> Peran akun Anda tidak memiliki izin untuk membuka halaman tersebut. Silakan masuk sebagai peran yang berwenang.
        </span>
      </div>
      <button
        type="button"
        onClick={handleClose}
        className="rounded p-1 text-rose-500 hover:bg-rose-100 dark:hover:bg-rose-900/40 cursor-pointer"
        aria-label="Tutup peringatan"
      >
        <X className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
