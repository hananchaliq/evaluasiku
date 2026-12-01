import { NextResponse } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { createServerSupabaseClient } from "@/lib/supabase/server";

const ALLOWED_TYPES = new Set(["image/png", "image/jpeg", "image/webp"]);
const MAX_SIZE_BYTES = 2 * 1024 * 1024; // 2 MB

export async function POST(request: Request) {
  try {
    const profile = await getCurrentSessionProfile();
    if (!profile || !["guru", "admin"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Hanya guru atau admin yang dapat mengunggah gambar soal." },
        { status: 403 }
      );
    }

    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json({ error: "File gambar tidak ditemukan." }, { status: 400 });
    }

    if (!ALLOWED_TYPES.has(file.type)) {
      return NextResponse.json(
        { error: "Format gambar harus PNG, JPG/JPEG, atau WEBP." },
        { status: 400 }
      );
    }

    if (file.size > MAX_SIZE_BYTES) {
      return NextResponse.json(
        { error: "Ukuran gambar maksimal 2 MB." },
        { status: 400 }
      );
    }

    const supabase = await createServerSupabaseClient();
    const ext = file.name.split(".").pop()?.toLowerCase() || "png";
    const filePath = `${profile.id}/${Date.now()}.${ext}`;

    if (supabase) {
      const arrayBuffer = await file.arrayBuffer();
      const { error } = await supabase.storage
        .from("question-media")
        .upload(filePath, arrayBuffer, {
          contentType: file.type,
          upsert: false,
        });

      if (!error) {
        const { data: publicData } = supabase.storage
          .from("question-media")
          .getPublicUrl(filePath);
        return NextResponse.json({ url: publicData.publicUrl, storage: "supabase" });
      }
    }

    // Fallback data URL untuk Mode Demo Lokal
    const bytes = Buffer.from(await file.arrayBuffer());
    const dataUrl = `data:${file.type};base64,${bytes.toString("base64")}`;
    return NextResponse.json({ url: dataUrl, storage: "demo-inline" });
  } catch {
    return NextResponse.json(
      { error: "Terjadi kesalahan saat mengunggah gambar." },
      { status: 500 }
    );
  }
}
