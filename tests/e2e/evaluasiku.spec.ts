import { expect, test } from "@playwright/test";

test.describe("EvaluasiKu Alur Utama (Login -> Asesmen -> Kerjakan -> Nilai)", () => {
  test("Guru dapat login demo dan membuka halaman Bank Soal & Asesmen", async ({ page }) => {
    await page.goto("/login");
    await expect(page.getByText("Masuk ke EvaluasiKu")).toBeVisible();

    await page.getByRole("button", { name: /Masuk sebagai Guru/i }).click();
    await page.waitForURL("**/dashboard/guru");

    await page.goto("/bank-soal");
    await expect(page.getByRole("heading", { name: "Bank Soal" })).toBeVisible();

    await page.goto("/asesmen");
    await expect(page.getByRole("heading", { name: "Manajemen Asesmen" })).toBeVisible();

    await page.goto("/nilai");
    await expect(page.getByRole("heading", { name: /Buku Nilai/i })).toBeVisible();
  });

  test("Siswa dapat login demo dan mengakses daftar asesmen serta progres", async ({ page }) => {
    await page.goto("/login");
    await page.getByRole("button", { name: /Masuk sebagai Siswa/i }).click();
    await page.waitForURL("**/dashboard/siswa");

    await page.goto("/asesmen");
    await expect(page.getByRole("heading", { name: "Asesmen Saya" })).toBeVisible();

    await page.goto("/progres");
    await expect(page.getByRole("heading", { name: /Progres Belajar/i })).toBeVisible();
  });
});
