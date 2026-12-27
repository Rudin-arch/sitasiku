import { test, expect } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
test("@smoke tambah buku, edit, ganti gaya, cadangkan", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Judul *").fill("Dasar statistika");
  await page.getByLabel("Tahun *").fill("2019");
  await page.getByLabel("Penerbit *").fill("Penerbit Contoh");
  await page.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  await expect(page.locator("#count")).toHaveText("1");
  await expect(page.locator("#list")).toContainText("Dasar statistika");
  await page.reload();
  await expect(page.locator("#count")).toHaveText("1");
  await page.locator("#style").selectOption("ieee");
  await expect(page.locator("#list")).toContainText("[1]");
  await page.getByRole("button", { name: "Edit" }).click();
  await page.getByLabel("Judul *").fill("Statistika dasar");
  await page.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  await expect(page.locator("#list")).toContainText("Statistika dasar");
  await expect(page.locator("#count")).toHaveText("1");
  const dl = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh cadangan" }).click();
  expect((await dl).suggestedFilename()).toMatch(/sitasiku-cadangan-\d{4}-\d{2}-\d{2}\.json/);
});
test("validasi, kutipan, dua tab, dan skrip tidak dieksekusi", async ({ browser }) => {
  const context = await browser.newContext();
  const first = await context.newPage(), second = await context.newPage();
  await first.goto("/"); await second.goto("/");
  await first.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  await expect(first.locator("#field-title")).toHaveAttribute("aria-invalid", "true");
  await first.getByLabel("Judul *").fill("<script>window.bad=1</script>");
  await first.getByLabel("Tahun *").fill("2021");
  await first.getByLabel("Penerbit *").fill("Penerbit");
  await first.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  await expect(second.locator("#count")).toHaveText("1");
  expect(await first.evaluate(() => window.bad)).toBeUndefined();
  await second.getByRole("button", { name: "Kutip" }).click();
  await expect(second.locator("#cite-parenthetical")).toContainText("2021");
  await context.close();
});
test("aksesibilitas halaman utama", async ({ page }) => {
  await page.goto("/");
  const report = await new AxeBuilder({ page }).analyze();
  expect(report.violations.filter(v => ["critical", "serious"].includes(v.impact))).toEqual([]);
});
test("PDF dari daftar yang sama berhasil diunduh tanpa pelanggaran CSP", async ({ page }) => {
  const errors = [];
  page.on("console", message => { if (message.type() === "error") errors.push(message.text()); });
  page.on("response", response => { if (response.status() >= 400) errors.push(`${response.status()} ${response.url()}`); });
  await page.goto("/");
  await page.getByLabel("Judul *").fill("Metode penelitian");
  await page.getByLabel("Tahun *").fill("2020");
  await page.getByLabel("Penerbit *").fill("Penerbit Contoh");
  await page.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  const dl = page.waitForEvent("download", { timeout: 20000 });
  await page.getByRole("button", { name: "Unduh PDF" }).click();
  const download = await dl;
  expect(download.suggestedFilename()).toMatch(/sitasiku-daftar-pustaka-\d{4}-\d{2}-\d{2}\.pdf/);
  expect(errors).toEqual([]);
});
test("DOI memakai data tiruan, tidak langsung menyimpan, dan profil bisa disesuaikan", async ({ page }) => {
  await page.route("https://api.crossref.org/works/**", route => route.fulfill({
    contentType: "application/json",
    body: JSON.stringify({ message: {
      type: "journal-article", title: ["<b>Judul dari DOI</b>"], author: [{ given: "Budi", family: "Santoso" }],
      issued: { "date-parts": [[2021, 4]] }, "container-title": ["Jurnal Contoh"], volume: "3", page: "10-20"
    } })
  }));
  await page.goto("/");
  await page.locator("#doi-search").fill("https://doi.org/10.1234/ABC.");
  await page.getByRole("button", { name: "Cari DOI" }).click();
  await expect(page.locator("#field-title")).toHaveValue("Judul dari DOI");
  await expect(page.locator("#count")).toHaveText("0");
  await page.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  await expect(page.locator("#count")).toHaveText("1");
  await page.getByRole("button", { name: /Sesuaikan profil/ }).click();
  await page.locator("#setting-etal").selectOption("et al.");
  await page.getByRole("button", { name: "Simpan profil" }).click();
  await expect(page.locator("#profile")).toHaveValue("custom");
  await page.reload();
  await expect(page.locator("#profile")).toHaveValue("custom");
});
test("cadangan JSON dipulihkan tanpa kehilangan entri", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("Judul *").fill("Buku contoh");
  await page.getByLabel("Tahun *").fill("2020");
  await page.getByLabel("Penerbit *").fill("Penerbit");
  await page.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  const pending = page.waitForEvent("download");
  await page.getByRole("button", { name: "Unduh cadangan" }).click();
  const file = await pending;
  const path = await file.path();
  page.once("dialog", dialog => dialog.accept());
  await page.getByRole("button", { name: "Hapus" }).click();
  await page.reload();
  await expect(page.locator("#count")).toHaveText("0");
  page.once("dialog", dialog => dialog.accept("GABUNG"));
  await page.locator("#restore").setInputFiles(path);
  await expect(page.locator("#count")).toHaveText("1");
});
test("lebar 320 px tanpa geser horizontal", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await page.goto("/");
  const widths = await page.evaluate(() => ({ scroll: document.documentElement.scrollWidth, view: innerWidth }));
  expect(widths.scroll).toBeLessThanOrEqual(widths.view);
});
test("jalur salin manual tidak menyembunyikan teks ketika clipboard ditolak", async ({ page }) => {
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", { value: undefined, configurable: true });
    document.execCommand = () => false;
  });
  await page.goto("/");
  await page.getByLabel("Judul *").fill("Buku salin");
  await page.getByLabel("Tahun *").fill("2021");
  await page.getByLabel("Penerbit *").fill("Penerbit");
  await page.getByRole("button", { name: /Tambahkan ke daftar/ }).click();
  await page.getByRole("button", { name: "Salin ke Word" }).click();
  await expect(page.locator("#manual-copy")).toBeVisible();
  await expect(page.locator("#manual-copy")).toContainText("Buku salin");
  expect(await page.evaluate(() => getSelection().toString())).toContain("Buku salin");
});
