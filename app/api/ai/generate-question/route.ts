import { NextResponse } from "next/server";
import { getCurrentSessionProfile } from "@/lib/auth-session";
import { aiQuestionRequestSchema } from "@/lib/validations/phase2";

export async function POST(request: Request) {
  try {
    const profile = await getCurrentSessionProfile();
    if (!profile || !["guru", "admin"].includes(profile.role)) {
      return NextResponse.json(
        { error: "Akses ditolak. Hanya guru atau admin yang dapat membuat draf soal AI." },
        { status: 403 }
      );
    }

    const body = await request.json();
    const parsed = aiQuestionRequestSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message ?? "Input tidak valid" },
        { status: 400 }
      );
    }

    const { subjectNama, topik, tingkat, tipe } = parsed.data;
    const apiKey = process.env.GEMINI_API_KEY;

    if (apiKey) {
      try {
        const prompt = `Buat 1 draf butir soal Bahasa Indonesia untuk mata pelajaran "${subjectNama}", topik "${topik}", tingkat kesulitan "${tingkat}", tipe "${tipe}".
Kembalikan JSON valid tanpa markdown dengan struktur:
{
  "isi": "teks pertanyaan (boleh memakai LaTeX $...$)",
  "opsi": [{"kode":"A","teks":"...","pasanganTeks":null,"isCorrect":true},{"kode":"B","teks":"...","pasanganTeks":null,"isCorrect":false}],
  "kunci": "kunci jawaban ringkas",
  "pembahasan": "penjelasan singkat jawaban benar"
}`;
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
            const aiDraft = JSON.parse(text);
            return NextResponse.json({
              draft: {
                ...aiDraft,
                status: "draf",
                source: "gemini",
              },
            });
          }
        }
      } catch {
        // Fallback to structured template below if external API fails
      }
    }

    // Structured Demo / Offline AI Draft (always status: "draf")
    const draftByType = {
      pilihan_ganda: {
        isi: `[Draf AI] Pada materi **${topik}** (${subjectNama}, tingkat ${tingkat}), manakah pernyataan yang paling tepat menjelaskan konsep utamanya?`,
        opsi: [
          { kode: "A", teks: `Konsep dasar ${topik} berlaku konsisten pada kondisi standar.`, pasanganTeks: null, isCorrect: true },
          { kode: "B", teks: `${topik} tidak memiliki hubungan dengan variabel pengamatan.`, pasanganTeks: null, isCorrect: false },
          { kode: "C", teks: `Hasil pengukuran ${topik} selalu bernilai nol.`, pasanganTeks: null, isCorrect: false },
          { kode: "D", teks: `Semua pernyataan di atas salah.`, pasanganTeks: null, isCorrect: false },
        ],
        kunci: "A",
        pembahasan: `Pernyataan A paling sesuai dengan prinsip ${topik} pada mata pelajaran ${subjectNama}. Harap tinjau dan sesuaikan konteks sebelum diaktifkan.`,
      },
      pilihan_ganda_kompleks: {
        isi: `[Draf AI] Pilih **dua** ciri utama yang berkaitan dengan topik **${topik}** pada ${subjectNama}:`,
        opsi: [
          { kode: "A", teks: `Memenuhi prinsip dasar ${topik}.`, pasanganTeks: null, isCorrect: true },
          { kode: "B", teks: `Dapat dianalisis menggunakan pendekatan sistematis.`, pasanganTeks: null, isCorrect: true },
          { kode: "C", teks: `Bertentangan dengan kaidah ${subjectNama}.`, pasanganTeks: null, isCorrect: false },
          { kode: "D", teks: `Tidak dapat diuji secara empiris.`, pasanganTeks: null, isCorrect: false },
        ],
        kunci: "A,B",
        pembahasan: `Opsi A dan B merupakan karakteristik utama dari ${topik}.`,
      },
      benar_salah: {
        isi: `[Draf AI] Pemahaman yang tepat terhadap **${topik}** membantu siswa memecahkan persoalan kontekstual dalam ${subjectNama}.`,
        opsi: [
          { kode: "Benar", teks: "Benar", pasanganTeks: null, isCorrect: true },
          { kode: "Salah", teks: "Salah", pasanganTeks: null, isCorrect: false },
        ],
        kunci: "Benar",
        pembahasan: `Pernyataan tersebut benar sesuai tujuan pembelajaran ${topik}.`,
      },
      isian_singkat: {
        isi: `[Draf AI] Sebutkan istilah kunci yang paling erat kaitannya dengan konsep **${topik}** pada ${subjectNama}!`,
        opsi: [],
        kunci: topik,
        pembahasan: `Jawaban mengacu pada konsep inti ${topik}.`,
      },
      menjodohkan: {
        isi: `[Draf AI] Pasangkan konsep pada topik **${topik}** berikut dengan deskripsi yang tepat:`,
        opsi: [
          { kode: "1", teks: `Konsep Awal ${topik}`, pasanganTeks: "Landasan teori utama", isCorrect: true },
          { kode: "2", teks: `Penerapan ${topik}`, pasanganTeks: "Studi kasus lapangan", isCorrect: true },
        ],
        kunci: "1-A,2-B",
        pembahasan: `Pasangan konsep dan penerapan disusun berdasarkan silabus ${subjectNama}.`,
      },
      uraian: {
        isi: `[Draf AI] Jelaskan secara runtut penerapan **${topik}** dalam menyelesaikan masalah nyata di bidang ${subjectNama}!`,
        opsi: [],
        kunci: `Siswa menjelaskan definisi ${topik}, langkah analisis, serta contoh penerapannya secara logis.`,
        pembahasan: `Rubrik penilaian uraian mencakup ketepatan konsep (50%) dan kelengkapan langkah (50%).`,
      },
    };

    return NextResponse.json({
      draft: {
        ...draftByType[tipe],
        status: "draf",
        source: "template-ai",
      },
    });
  } catch {
    return NextResponse.json(
      { error: "Gagal memproses permintaan draf soal AI." },
      { status: 500 }
    );
  }
}
