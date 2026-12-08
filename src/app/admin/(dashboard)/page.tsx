import {
  Activity,
  ArrowRight,
  BarChart3,
  Eye,
  Globe,
  MousePointerClick,
  Plus,
  TrendingUp,
} from "lucide-react";
import Link from "next/link";
import { StatusBadge } from "@/components/StatusBadge";
import { getAdminDashboardStats } from "@/lib/queries";

export const dynamic = "force-dynamic";

export default function AdminDashboardPage() {
  const stats = getAdminDashboardStats();

  const maxDailyValue = Math.max(
    1,
    ...stats.dailyActivity.map((d) => Math.max(d.visits, d.opens))
  );
  const maxProjectClicks = Math.max(
    1,
    ...stats.topProjects.map((p) => p.click_count)
  );

  return (
    <div className="space-y-6">
      {/* Header Banner */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Ringkasan Nursyifa Project
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Pantau jumlah kunjungan kartu website dan kelola etalase publik an.my.id.
          </p>
        </div>

        <Link
          href="/admin/projects?new=1"
          className="inline-flex items-center justify-center gap-2 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm shadow-emerald-600/20 transition-all hover:from-emerald-500 hover:to-teal-500"
        >
          <Plus className="h-4 w-4" />
          Tambah Website Baru
        </Link>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Total Website
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 dark:bg-emerald-500/15 dark:text-emerald-400">
              <Globe className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats.totalProjects}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.publishedProjects} tampil di halaman utama
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Status Live
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-teal-50 text-teal-600 dark:bg-teal-500/15 dark:text-teal-400">
              <Activity className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats.liveProjects}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            {stats.betaProjects} Beta • {stats.maintenanceProjects} Maintenance
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Total Klik Kunjungan
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-sky-50 text-sky-600 dark:bg-sky-500/15 dark:text-sky-400">
              <MousePointerClick className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats.totalClicks}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Klik tombol &ldquo;Kunjungi Website&rdquo;
          </p>
        </div>

        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
          <div className="flex items-center justify-between">
            <span className="text-xs font-semibold tracking-wide text-slate-500 uppercase dark:text-slate-400">
              Pop-up Dibuka
            </span>
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-amber-50 text-amber-600 dark:bg-amber-500/15 dark:text-amber-400">
              <Eye className="h-4 w-4" />
            </div>
          </div>
          <p className="mt-3 text-3xl font-extrabold text-slate-900 dark:text-white">
            {stats.totalViews}
          </p>
          <p className="mt-1 text-xs text-slate-500 dark:text-slate-400">
            Total klik kartu untuk lihat ringkasan
          </p>
        </div>
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
        {/* 7-Day Bar Chart */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-7 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-2">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <BarChart3 className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Aktivitas 7 Hari Terakhir
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Perbandingan buka pop-up ringkasan dan klik kunjungan website
              </p>
            </div>
            <div className="flex items-center gap-3 text-xs">
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-emerald-500" />
                Kunjungan
              </span>
              <span className="inline-flex items-center gap-1.5 text-slate-600 dark:text-slate-300">
                <span className="h-2.5 w-2.5 rounded-sm bg-teal-300 dark:bg-teal-500/50" />
                Pop-up
              </span>
            </div>
          </div>

          <div className="grid h-52 grid-cols-7 items-end gap-2 sm:gap-3">
            {stats.dailyActivity.map((day) => {
              const visitHeight = Math.max(
                6,
                Math.round((day.visits / maxDailyValue) * 100)
              );
              const openHeight = Math.max(
                6,
                Math.round((day.opens / maxDailyValue) * 100)
              );

              return (
                <div
                  key={day.date}
                  className="group flex h-full flex-col items-center justify-end gap-2"
                >
                  <div className="flex h-full w-full items-end justify-center gap-1.5">
                    <div
                      title={`${day.label}: ${day.visits} klik kunjungan`}
                      style={{ height: `${day.visits === 0 ? 4 : visitHeight}%` }}
                      className="w-3 rounded-t-md bg-emerald-500 transition-all group-hover:bg-emerald-400 sm:w-4"
                    />
                    <div
                      title={`${day.label}: ${day.opens} pop-up dibuka`}
                      style={{ height: `${day.opens === 0 ? 4 : openHeight}%` }}
                      className="w-3 rounded-t-md bg-teal-300/90 transition-all group-hover:bg-teal-400 sm:w-4 dark:bg-teal-500/45"
                    />
                  </div>
                  <div className="text-center">
                    <p className="font-mono text-[10px] font-semibold text-slate-700 dark:text-slate-300">
                      {day.visits}
                    </p>
                    <p className="text-[10px] text-slate-500 dark:text-slate-400">
                      {day.label}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Top Clicked Websites */}
        <div className="rounded-2xl border border-slate-200/90 bg-white p-5 shadow-xs lg:col-span-5 dark:border-slate-800 dark:bg-slate-900/90">
          <div className="mb-5 flex items-center justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-slate-900 dark:text-white">
                <TrendingUp className="h-4 w-4 text-emerald-600 dark:text-emerald-400" />
                Website Terpopuler
              </h2>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Berdasarkan jumlah klik kunjungan
              </p>
            </div>
            <Link
              href="/admin/projects"
              className="text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
            >
              Kelola Semua
            </Link>
          </div>

          {stats.topProjects.length === 0 ? (
            <p className="py-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada data website.
            </p>
          ) : (
            <div className="space-y-4">
              {stats.topProjects.map((project, index) => {
                const percent = Math.max(
                  5,
                  Math.round((project.click_count / maxProjectClicks) * 100)
                );
                return (
                  <div key={project.id} className="space-y-1.5">
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <div className="flex min-w-0 items-center gap-2">
                        <span className="flex h-5 w-5 shrink-0 items-center justify-center rounded-md bg-slate-100 font-mono text-[11px] font-bold text-slate-600 dark:bg-slate-800 dark:text-slate-300">
                          {index + 1}
                        </span>
                        <span className="truncate font-semibold text-slate-800 dark:text-slate-100">
                          {project.title}
                        </span>
                      </div>
                      <span className="shrink-0 font-mono text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                        {project.click_count} klik
                      </span>
                    </div>
                    <div className="h-2 w-full overflow-hidden rounded-full bg-slate-100 dark:bg-slate-800">
                      <div
                        style={{ width: `${percent}%` }}
                        className="h-full rounded-full bg-gradient-to-r from-emerald-500 to-teal-400"
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Recent Projects Table */}
      <div className="rounded-2xl border border-slate-200/90 bg-white shadow-xs dark:border-slate-800 dark:bg-slate-900/90">
        <div className="flex items-center justify-between border-b border-slate-200/80 px-5 py-4 dark:border-slate-800">
          <h2 className="text-base font-bold text-slate-900 dark:text-white">
            Website Terbaru Diperbarui
          </h2>
          <Link
            href="/admin/projects"
            className="inline-flex items-center gap-1 text-xs font-semibold text-emerald-600 hover:underline dark:text-emerald-400"
          >
            Buka Kelola Website
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        </div>

        <div className="divide-y divide-slate-100 dark:divide-slate-800/80">
          {stats.recentProjects.length === 0 ? (
            <div className="p-8 text-center text-sm text-slate-500 dark:text-slate-400">
              Belum ada website terdaftar. Klik &ldquo;Tambah Website Baru&rdquo; untuk memulai.
            </div>
          ) : (
            stats.recentProjects.map((project) => (
              <div
                key={project.id}
                className="flex flex-wrap items-center justify-between gap-3 px-5 py-3.5"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-2">
                    <p className="truncate text-sm font-semibold text-slate-900 dark:text-white">
                      {project.title}
                    </p>
                    {!project.is_published && (
                      <span className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-slate-500 dark:bg-slate-800 dark:text-slate-400">
                        Draft
                      </span>
                    )}
                  </div>
                  <p className="truncate font-mono text-xs text-slate-500 dark:text-slate-400">
                    {project.category} • {project.url}
                  </p>
                </div>

                <div className="flex items-center gap-3">
                  <StatusBadge status={project.status} />
                  <span className="font-mono text-xs text-slate-500 dark:text-slate-400">
                    {project.click_count} klik
                  </span>
                </div>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
