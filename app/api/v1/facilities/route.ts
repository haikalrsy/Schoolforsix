import { NextRequest, NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";
import {
  getFacilities,
  addFacility,
  updateFacility,
  deleteFacility,
  getFacilityReports,
  appendAuditLog,
} from "@/lib/data/runtime-store";
import { extractQueryParams, parseJsonBody } from "@/lib/validation/http";
import { z } from "zod";

const querySchema = z.object({
  page: z.coerce.number().int().min(1).default(1),
  perPage: z.coerce.number().int().min(1).max(100).default(20),
  search: z.string().max(120).optional(),
  category: z.string().max(40).optional(),
  conditionStatus: z.string().max(40).optional(),
  sortBy: z.enum(["name", "category", "conditionStatus"]).default("name"),
  sortOrder: z.enum(["asc", "desc"]).default("asc"),
});

const createFacilitySchema = z.object({
  code: z.string().trim().min(2, "Kode fasilitas minimal 2 karakter").max(30),
  name: z.string().trim().min(3, "Nama fasilitas minimal 3 karakter").max(120),
  category: z.enum(["CLASSROOM", "LAB", "LIBRARY", "SPORTS", "TOILET", "CANTEEN"]).default("CLASSROOM"),
  location: z.string().trim().min(2, "Lokasi wajib diisi").max(80),
  conditionStatus: z.enum(["GOOD", "MINOR_DAMAGE", "HEAVY_DAMAGE"]).default("GOOD"),
  capacity: z.coerce.number().int().min(1).max(2000).default(36),
});

const updateFacilitySchema = z.object({
  id: z.string().trim().min(1, "ID fasilitas wajib diisi"),
  name: z.string().trim().min(3).max(120).optional(),
  location: z.string().trim().min(2).max(80).optional(),
  conditionStatus: z.enum(["GOOD", "MINOR_DAMAGE", "HEAVY_DAMAGE"]).optional(),
  capacity: z.coerce.number().int().min(1).max(2000).optional(),
});

const FACILITY_WRITE_ROLES = ["SUPER_ADMIN", "SCHOOL_PRINCIPAL", "ADMIN_STAFF"];

export async function GET(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }

    const parsed = querySchema.safeParse(extractQueryParams(req));

    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Parameter tidak valid", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { page, perPage, search, category, conditionStatus, sortBy, sortOrder } = parsed.data;
    let facilities = [...(await getFacilities())];

    if (search) {
      const q = search.toLowerCase();
      facilities = facilities.filter(
        (f) => f.name.toLowerCase().includes(q) || f.code.toLowerCase().includes(q) || f.location.toLowerCase().includes(q)
      );
    }
    if (category) facilities = facilities.filter((f) => f.category === category);
    if (conditionStatus) facilities = facilities.filter((f) => f.conditionStatus === conditionStatus);

    facilities.sort((a, b) => {
      const aVal = (a[sortBy] || "").toLowerCase();
      const bVal = (b[sortBy] || "").toLowerCase();
      if (aVal < bVal) return sortOrder === "asc" ? -1 : 1;
      if (aVal > bVal) return sortOrder === "asc" ? 1 : -1;
      return 0;
    });

    const total = facilities.length;
    const totalPages = Math.max(1, Math.ceil(total / perPage));
    const paginated = facilities.slice((page - 1) * perPage, page * perPage);

    const liveReports = await getFacilityReports();
    const enriched = paginated.map((f) => {
      const openReports = liveReports.filter(
        (r) => r.facilityCode === f.code && ["PENDING", "INVESTIGATING"].includes(r.status)
      ).length;
      return { ...f, openReportCount: openReports };
    });

    return NextResponse.json({
      success: true,
      data: enriched,
      meta: { total, page, perPage, totalPages },
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Internal server error";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!FACILITY_WRITE_ROLES.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Peran Anda tidak diizinkan menambah unit fasilitas." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = createFacilitySchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi data fasilitas gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const d = parsed.data;
    const created = await addFacility({
      id: `f_${Date.now()}`,
      code: d.code.toUpperCase(),
      name: d.name,
      category: d.category,
      location: d.location,
      conditionStatus: d.conditionStatus,
      capacity: d.capacity,
      lastInspectedAt: new Date().toISOString().split("T")[0],
    });

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "FACILITY_CRUD",
      resource: `facility:${created.code}`,
      details: `Menambahkan fasilitas baru: ${created.name} (${created.location})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json(
      { success: true, message: `Fasilitas "${created.name}" berhasil ditambahkan.`, data: created },
      { status: 201 }
    );
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menambah fasilitas";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!FACILITY_WRITE_ROLES.includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Peran Anda tidak diizinkan mengubah kondisi fasilitas." },
        { status: 403 }
      );
    }

    const bodyResult = await parseJsonBody(req);
    if (!bodyResult.ok) return bodyResult.response;

    const parsed = updateFacilitySchema.safeParse(bodyResult.data);
    if (!parsed.success) {
      return NextResponse.json(
        { success: false, error: "Validasi pembaruan fasilitas gagal", details: parsed.error.format() },
        { status: 400 }
      );
    }

    const { id, ...patch } = parsed.data;
    const updated = await updateFacility(id, {
      ...patch,
      lastInspectedAt: new Date().toISOString().split("T")[0],
    });
    if (!updated) {
      return NextResponse.json({ success: false, error: "Fasilitas tidak ditemukan." }, { status: 404 });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "FACILITY_CRUD",
      resource: `facility:${updated.code}`,
      details: `Memperbarui fasilitas ${updated.name}: status ${updated.conditionStatus}`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Fasilitas "${updated.name}" berhasil diperbarui.`,
      data: updated,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal memperbarui fasilitas";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const user = await getCurrentUser();
    if (!user) {
      return NextResponse.json({ success: false, error: "Sesi tidak valid." }, { status: 401 });
    }
    if (!["SUPER_ADMIN", "ADMIN_STAFF"].includes(user.role)) {
      return NextResponse.json(
        { success: false, error: "Hanya Super Admin atau Staf TU yang dapat menghapus unit fasilitas." },
        { status: 403 }
      );
    }

    const id = req.nextUrl.searchParams.get("id")?.trim();
    if (!id) {
      return NextResponse.json({ success: false, error: "Parameter id wajib disertakan." }, { status: 400 });
    }

    const removed = await deleteFacility(id);
    if (!removed) {
      return NextResponse.json({ success: false, error: "Fasilitas tidak ditemukan." }, { status: 404 });
    }

    await appendAuditLog({
      actor: user.fullName,
      role: user.role,
      action: "FACILITY_CRUD",
      resource: `facility:${removed.code}`,
      details: `Menghapus fasilitas: ${removed.name} (${removed.code})`,
      ip: req.headers.get("x-forwarded-for") || "127.0.0.1",
    });

    return NextResponse.json({
      success: true,
      message: `Fasilitas "${removed.name}" berhasil dihapus.`,
      data: removed,
    });
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : "Gagal menghapus fasilitas";
    return NextResponse.json({ success: false, error: msg }, { status: 500 });
  }
}
