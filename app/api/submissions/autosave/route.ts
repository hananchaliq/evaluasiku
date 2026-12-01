import { NextResponse } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { autosaveAnswerSchema } from "@/lib/validations/phase4";

export async function POST(request: Request) {
  try {
    const profile = await getCurrentSessionProfile();
    if (!profile) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = autosaveAnswerSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Payload autosave tidak valid" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      savedAt: new Date().toISOString(),
      questionId: parsed.data.questionId,
    });
  } catch {
    return NextResponse.json({ error: "Gagal menyimpan jawaban." }, { status: 500 });
  }
}
