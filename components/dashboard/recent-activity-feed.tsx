import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Award, BookOpen, Wrench, Clock } from "lucide-react";

export interface ActivityLog {
  id: string;
  type: "ACADEMIC" | "FACILITY" | "ACHIEVEMENT";
  title: string;
  description: string;
  timestamp: string;
  actor: string;
  metaBadge?: string;
}

interface RecentActivityFeedProps {
  activities?: ActivityLog[];
}

export function RecentActivityFeed({
  activities = [
    {
      id: "1",
      type: "ACHIEVEMENT",
      title: "Medali Emas Olimpiade Sains Nasional (OSN) Fisika",
      description: "Diraih oleh Ahmad Fadhil (Kelas XII-MIPA-1) tingkat Provinsi Jawa Barat.",
      timestamp: "10 menit yang lalu",
      actor: "Siti Rahmawati, S.Pd. (Pembimbing)",
      metaBadge: "Tingkat Provinsi",
    },
    {
      id: "2",
      type: "ACADEMIC",
      title: "Input Nilai Asesmen Sumatif Matematika Peminatan",
      description: "34 data nilai kelas X-MIPA-3 berhasil diverifikasi ke dalam basis data.",
      timestamp: "45 menit yang lalu",
      actor: "Drs. Hendro Wibowo",
      metaBadge: "Nilai Rerata 84.6",
    },
    {
      id: "3",
      type: "FACILITY",
      title: "Laporan Perbaikan: Proyektor Lab Multimedia 1",
      description: "Penggantian lampu optik unit telah diselesaikan oleh teknisi sarpras.",
      timestamp: "2 jam yang lalu",
      actor: "Staff Sarpras (Rudi)",
      metaBadge: "Status: SELESAI",
    },
  ],
}: RecentActivityFeedProps) {
  const getIcon = (type: ActivityLog["type"]) => {
    switch (type) {
      case "ACHIEVEMENT":
        return <Award className="h-4 w-4 text-amber-600" />;
      case "ACADEMIC":
        return <BookOpen className="h-4 w-4 text-indigo-600" />;
      case "FACILITY":
        return <Wrench className="h-4 w-4 text-sky-600" />;
    }
  };

  const getIconBg = (type: ActivityLog["type"]) => {
    switch (type) {
      case "ACHIEVEMENT":
        return "bg-amber-50 dark:bg-amber-950/50";
      case "ACADEMIC":
        return "bg-indigo-50 dark:bg-indigo-950/50";
      case "FACILITY":
        return "bg-sky-50 dark:bg-sky-950/50";
    }
  };

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div>
          <CardTitle>Aktivitas & Catatan Riil Terkini</CardTitle>
          <CardDescription>
            Rekapitulasi peristiwa akademik, sarana, dan prestasi sekolah secara real-time.
          </CardDescription>
        </div>
        <div className="flex items-center gap-1 text-[11px] text-slate-400">
          <Clock className="h-3 w-3" />
          <span>Sinkronisasi Otomatis</span>
        </div>
      </CardHeader>
      <CardContent>
        <div className="divide-y divide-slate-100 dark:divide-slate-800">
          {activities.map((act) => (
            <div key={act.id} className="py-3 flex items-start gap-3 first:pt-1 last:pb-1">
              <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${getIconBg(
                  act.type
                )}`}
              >
                {getIcon(act.type)}
              </div>
              <div className="flex-1 space-y-1">
                <div className="flex items-center justify-between gap-2">
                  <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                    {act.title}
                  </span>
                  <span className="text-[10px] text-slate-400 shrink-0">{act.timestamp}</span>
                </div>
                <p className="text-xs text-slate-600 dark:text-slate-300 leading-normal">
                  {act.description}
                </p>
                <div className="flex items-center gap-2 pt-0.5">
                  <span className="text-[10px] text-slate-400 font-medium">Oleh: {act.actor}</span>
                  {act.metaBadge && (
                    <Badge variant="secondary" className="text-[9px] px-1.5 py-0">
                      {act.metaBadge}
                    </Badge>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      </CardContent>
    </Card>
  );
}
