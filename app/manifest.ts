import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "EvaluasiKu — Platform Evaluasi Pembelajaran",
    short_name: "EvaluasiKu",
    description:
      "Platform evaluasi pembelajaran sekolah: bank soal, asesmen online, penilaian otomatis & manual, serta analisis capaian siswa.",
    start_url: "/",
    display: "standalone",
    background_color: "#f8fafc",
    theme_color: "#4f46e5",
    lang: "id",
    icons: [
      {
        src: "/favicon.ico",
        sizes: "48x48",
        type: "image/x-icon",
      },
    ],
  };
}
