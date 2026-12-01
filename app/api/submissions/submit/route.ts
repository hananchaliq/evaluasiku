import { NextResponse } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { submitAssessmentSchema } from "@/lib/validations/phase4";

export async function POST(request: Request) {
  try {
    const profile = await getCurrentSessionProfile();
    if (!profile) {
      return NextResponse.json({ error: "Sesi tidak valid." }, { status: 401 });
    }

    const body = await request.json();
    const parsed = submitAssessmentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Payload pengumpulan tidak valid" },
        { status: 400 }
      );
    }

    return NextResponse.json({
      ok: true,
      idempotentKey: `${parsed.data.submissionId}:${parsed.data.assessmentId}`,
      submittedAt: new Date().toISOString(),
      reason: parsed.data.reason,
    });
  } catch {
    return NextResponse.json({ error: "Gagal mengumpulkan asesmen." }, { status: 500 });
  }
}
