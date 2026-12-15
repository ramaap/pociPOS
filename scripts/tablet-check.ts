/**
 * Cek tablet via adb (read-only): perangkat, memori browser (P1/P2), crash/ANR/lowmemorykiller, keyboard (C3).
 * Tidak menginstal, tidak mengetuk, tidak mengubah setelan, tidak push file.
 * Pakai: npm run test:tablet -- --minutes 5 [--skip-c3]    (ADB_SERIAL=... bila >1 perangkat)
 * Jalankan sambil menguji POS di tablet.
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";

const ADB = path.join(process.cwd(), "tools", "platform-tools", "adb.exe");
const SERIAL = process.env.ADB_SERIAL;
const argVal = (name: string) => {
  const i = process.argv.indexOf(name);
  return i >= 0 ? process.argv[i + 1] : undefined;
};
const MINUTES = Number(argVal("--minutes") ?? 2);
const SKIP_C3 = process.argv.includes("--skip-c3");
const SAMPLE_MS = 5000;
const BROWSERS = ["net.mikespub.mywebview", "com.android.chrome", "com.sec.android.app.sbrowser", "org.mozilla.firefox", "com.microsoft.emmx", "com.brave.browser", "com.opera.browser"];
const OUT_DIR = path.join(process.cwd(), "backups", "tablet-check", new Date().toISOString().replace(/[:.]/g, "-"));

const adb = (args: string[], opts: { binary?: boolean } = {}): any => {
  const full = [...(SERIAL ? ["-s", SERIAL] : []), ...args];
  const out = execFileSync(ADB, full, { maxBuffer: 64 * 1024 * 1024, timeout: 30000 });
  return opts.binary ? out : out.toString("utf8");
};
const sh = (cmd: string): string => {
  try {
    return adb(["shell", cmd]);
  } catch {
    return "";
  }
};
const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

const results: { id: string; passed: boolean; detail: string }[] = [];
const report = (id: string, passed: boolean, detail: string) => {
  results.push({ id, passed, detail });
  console.log(`  ${passed ? "✅" : "❌"} [${id}] ${detail}`);
};

const screenshot = (name: string) => {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const file = path.join(OUT_DIR, `${name}.png`);
  fs.writeFileSync(file, adb(["exec-out", "screencap", "-p"], { binary: true }));
  console.log(`     screenshot: ${file}`);
};

const memAvailableMb = () => {
  const m = sh("cat /proc/meminfo").match(/MemAvailable:\s+(\d+)/);
  return m ? Math.round(Number(m[1]) / 1024) : NaN;
};
const pssMb = (pkg: string) => {
  const out = sh(`dumpsys meminfo ${pkg}`);
  const m = out.match(/TOTAL PSS:\s+(\d+)/) || out.match(/^\s*TOTAL\s+(\d+)/m);
  return m ? Math.round(Number(m[1]) / 1024) : NaN;
};
const pidOf = (pkg: string) => sh(`pidof ${pkg}`).trim();

function detectBrowser(): string | null {
  const running = BROWSERS.filter((p) => pidOf(p));
  if (running.length <= 1) return running[0] ?? null;
  const top = sh("dumpsys activity activities");
  return running.find((p) => new RegExp(`(topResumedActivity|mResumedActivity).*${p}`).test(top)) ?? running[0];
}

async function main() {
  console.log("================================================================");
  console.log("  TEH CAP POCI — CEK TABLET (adb, read-only)");
  console.log("================================================================\n");
  if (!fs.existsSync(ADB)) throw new Error(`adb tidak ditemukan: ${ADB}`);

  // Perangkat
  const devices = adb(["devices"]).split(/\r?\n/).slice(1).filter((l: string) => /\tdevice\s*$/.test(l));
  if (devices.length === 0) {
    report("DEV", false, "tidak ada perangkat berstatus 'device' (cek kabel USB, USB debugging, otorisasi RSA)");
    return finish();
  }
  if (devices.length > 1 && !SERIAL) {
    report("DEV", false, `${devices.length} perangkat terhubung; set ADB_SERIAL`);
    return finish();
  }
  const model = sh("getprop ro.product.model").trim();
  report("DEV", true, `perangkat terhubung: ${model || devices[0]} (RAM tersedia ${memAvailableMb()} MB)`);

  const pkg = detectBrowser();
  if (!pkg) {
    report("P0", false, `tidak ada browser berjalan (${BROWSERS.join(", ")}). Buka POS di browser dulu.`);
    return finish();
  }
  const pid0 = pidOf(pkg);
  console.log(`  browser terdeteksi: ${pkg} (pid ${pid0})`);
  screenshot("awal");

  // C3 semi-otomatis
  if (!SKIP_C3) {
    console.log("\n▶ C3 — keyboard Android tidak boleh muncul saat ketuk kolom order ID");
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    await rl.question("  Buka popup ONLINE ORDER > GoFood, lalu tekan Enter di sini dan SEGERA ketuk kolom order ID (10 detik)... ");
    rl.close();
    let shown = false;
    for (let t = 0; t < 20 && !shown; t++) {
      shown = /mInputShown=true/.test(sh("dumpsys input_method"));
      if (!shown) await sleep(500);
    }
    screenshot("c3");
    report("C3", !shown, shown ? "keyboard Android MUNCUL (harus tidak)" : "keyboard tidak muncul selama 10 detik");
  }

  // P1/P2 sampling memori
  console.log(`\n▶ P — sampling memori ${pkg} tiap ${SAMPLE_MS / 1000} dtk selama ${MINUTES} menit (pakai POS sekarang)`);
  let minFree = Infinity, maxPss = 0, n = 0;
  const end = Date.now() + MINUTES * 60000;
  while (Date.now() < end) {
    const free = memAvailableMb(), pss = pssMb(pkg);
    if (Number.isFinite(free)) minFree = Math.min(minFree, free);
    if (Number.isFinite(pss)) maxPss = Math.max(maxPss, pss);
    n++;
    console.log(`     #${n} RAM tersedia ${free} MB, PSS browser ${pss} MB`);
    await sleep(SAMPLE_MS);
  }
  screenshot("akhir");
  const pid1 = pidOf(pkg);
  report("P-MEM", n > 0 && Number.isFinite(minFree), `${n} sampel: RAM tersedia minimum ${minFree} MB, PSS browser maksimum ${maxPss} MB`);
  report("P2", !!pid1 && pid1 === pid0, pid1 === pid0 ? `browser tidak restart (pid ${pid1})` : `browser restart/mati: pid ${pid0} -> ${pid1 || "tidak ada"}`);

  // Crash / ANR / LMK
  const short = pkg.split(".").slice(-2).join(".");
  const log = sh("logcat -d").split(/\r?\n/);
  const bad = log.filter(
    (l) =>
      (l.includes(pkg) || l.includes(short)) &&
      /FATAL EXCEPTION|ANR in|lowmemorykiller|Killing|am_kill|has died|Fatal signal|SIGSEGV/i.test(l)
  );
  fs.mkdirSync(OUT_DIR, { recursive: true });
  fs.writeFileSync(path.join(OUT_DIR, "logcat-masalah.txt"), bad.join("\n"));
  report("P-LOG", bad.length === 0, bad.length === 0 ? "logcat: tidak ada crash/ANR/lowmemorykiller untuk browser" : `${bad.length} baris bermasalah (contoh: ${bad[0].trim().slice(0, 140)})`);
  finish();
}

function finish() {
  const failed = results.filter((r) => !r.passed).length;
  console.log("\n================================================================");
  console.log(`  HASIL CEK TABLET: ${results.length - failed}/${results.length} LULUS, ${failed} GAGAL`);
  console.log("================================================================");
  if (failed > 0) process.exit(1);
}

main().catch((err) => {
  console.error("Fatal error:", err);
  process.exit(1);
});
