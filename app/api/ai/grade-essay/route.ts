import { NextResponse } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { aiGradeEssaySchema } from "@/lib/validations/phase5";

export async function POST(request: Request) {
  try {
    const profile = await getCurrentSessionProfile();
    if (!profile || !["guru", "admin"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Hanya guru atau admin yang dapat menggunakan saran penilaian AI." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = aiGradeEssaySchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Data tidak valid" },
        { status: 400 }
      );
    }

    const { questionText, kunciRubrik, studentAnswer, maxBobot } = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const prompt = `Anda adalah asisten koreksi guru. Nilai jawaban esai siswa berikut berdasarkan kunci/rubrik.
Soal: ${questionText}
Kunci/Rubrik: ${kunciRubrik}
Jawaban Siswa: ${studentAnswer}
Skor Maksimal: ${maxBobot}
Kembalikan JSON valid: {"suggestedScore": number, "reason": "alasan singkat dalam Bahasa Indonesia"}`;

        const res = await fetch(
          `https://generativelanguage.googleapis.com/v1beta/models/gemini-2.5-flash:generateContent?key=${apiKey}`,
          {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: { responseMimeType: "application/json" },
            }),
          }
        );

        if (res.ok) {
          const json = await res.json();
          const text = json?.candidates?.[0]?.content?.parts?.[0]?.text;
          if (text) {
            const parsedAi = JSON.parse(text);
            const score = Math.max(
              0,
              Math.min(maxBobot, Number(parsedAi.suggestedScore) || 0)
            );
            return NextResponse.json({
              status: "saran",
              suggestedScore: score,
              reason: String(parsedAi.reason ?? "Saran AI berdasarkan kesesuaian kunci."),
            });
          }
        }
      } catch {
        // Fallback below
      }
    }

    // Heuristic offline fallback (always labeled "saran")
    const keyWords = kunciRubrik
      .toLowerCase()
      .split(/\W+/)
      .filter((w) => w.length > 3);
    const ansLower = studentAnswer.toLowerCase();
    const matched = keyWords.filter((kw) => ansLower.includes(kw)).length;
    const ratio =
      keyWords.length > 0
        ? Math.min(1, Math.max(0.4, matched / Math.max(1, keyWords.length * 0.6)))
        : studentAnswer.trim().split(/\s+/).length >= 12
          ? 0.8
          : 0.55;
    const suggestedScore = Math.round(maxBobot * ratio);

    return NextResponse.json({
      status: "saran",
      suggestedScore,
      reason: `[Saran AI] Jawaban siswa memuat ${matched} kata kunci relevan (${studentAnswer.trim().split(/\s+/).length} kata). Harap tinjau dan setujui sebelum menyimpan nilai akhir.`,
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal menghasilkan saran penilaian AI." },
      { status: 500 }
    );
  }
}
