import React from "react";
import { Card, CardHeader, CardTitle, CardDescription, CardContent } from "@/components/ui/card";
import { Award, BookOpen, Wrench } from "lucide-react";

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
      title: "Juara 1 LKS Web Technologies Tingkat Provinsi DKI Jakarta",
      description: "Diraih oleh Ahmad Fadhil (Kelas XII-RPL-1) tingkat Provinsi DKI Jakarta.",
      timestamp: "10 mnt lalu",
      actor: "Reni, S.Pd.",
      metaBadge: "Provinsi",
    },
    {
      id: "2",
      type: "ACADEMIC",
      title: "Input Nilai Ulangan Pemrograman Web & Bisnis Retail",
      description: "34 data nilai kelas XI-RPL-1 berhasil diverifikasi ke dalam basis data.",
      timestamp: "45 mnt lalu",
      actor: "Kukuh Pribadi, S.Pd.",
      metaBadge: "Rerata 84.6",
    },
    {
      id: "3",
      type: "FACILITY",
      title: "Penyelesaian Perbaikan Proyektor Lab Multimedia 1",
      description: "Penggantian lampu optik unit telah diselesaikan oleh tim teknisi sarpras.",
      timestamp: "2 jam lalu",
      actor: "Staff Sarpras (Rudi)",
      metaBadge: "Selesai",
    },
  ],
}: RecentActivityFeedProps) {
  const getIcon = (type: ActivityLog["type"]) => {
    switch (type) {
      case "ACHIEVEMENT":
        return <Award className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-400" />;
      case "ACADEMIC":
        return <BookOpen className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-400" />;
      case "FACILITY":
        return <Wrench className="h-3.5 w-3.5 text-zinc-600 dark:text-zinc-400" />;
    }
  };

  return (
    <Card className="col-span-1 lg:col-span-2">
      <CardHeader className="flex flex-row items-center justify-between">
        <div>
          <CardTitle>Aktivitas Terkini</CardTitle>
          <CardDescription>
            Catatan peristiwa akademik, sarana, dan prestasi sekolah.
          </CardDescription>
        </div>
        <span className="text-[11px] text-zinc-400 hidden sm:inline">
          Real-time log
        </span>
      </CardHeader>
      <CardContent className="p-0">
        <div className="divide-y divide-zinc-100 dark:divide-zinc-800/70">
          {activities.map((act) => (
            <div
              key={act.id}
              className="px-5 py-3.5 flex items-start gap-3 hover:bg-zinc-50/70 dark:hover:bg-zinc-900/40 transition-colors"
            >
              <div className="mt-0.5 flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-zinc-200/80 bg-zinc-50 dark:border-zinc-800 dark:bg-zinc-900">
                {getIcon(act.type)}
              </div>
              <div className="flex-1 min-w-0 space-y-1">
                <div className="flex items-baseline justify-between gap-2">
                  <span className="text-xs font-medium text-zinc-900 dark:text-zinc-100 truncate">
                    {act.title}
                  </span>
                  <span className="text-[11px] text-zinc-400 tabular-nums shrink-0">
                    {act.timestamp}
                  </span>
                </div>
                <p className="text-xs text-zinc-500 dark:text-zinc-400 leading-relaxed">
                  {act.description}
                </p>
                <div className="flex items-center gap-2 text-[11px] text-zinc-400">
                  <span>{act.actor}</span>
                  {act.metaBadge && (
                    <>
                      <span>·</span>
                      <span className="font-medium text-zinc-600 dark:text-zinc-300">
                        {act.metaBadge}
                      </span>
                    </>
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
