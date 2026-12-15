import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { decideCancel } from "@/lib/online/closing";

export const dynamic = "force-dynamic";

const bad = (error: string, status = 400) => NextResponse.json({ error }, { status });

// Pesanan online terbaru (untuk daftar batal di backoffice).
export async function GET() {
  try {
    const orders = await prisma.transaction.findMany({
      where: { payment_method: "Online" },
      orderBy: { created_at: "desc" },
      take: 50,
      select: {
        id: true, created_at: true, platform_name: true, platform_order_id: true, total_amount: true,
        status: true, cancel_reason: true, outlet: { select: { name: true } },
      },
    });
    return NextResponse.json({ orders });
  } catch (e) {
    console.error("online cancel GET", e);
    return bad("Gagal mengambil pesanan online", 500);
  }
}

// Batal = waste: stok TIDAK dikembalikan. Idempoten.
export async function POST(req: Request) {
  try {
    const { transactionId, reason } = await req.json();
    if (typeof transactionId !== "string" || !transactionId) return bad("transactionId wajib");
    const tx = await prisma.transaction.findUnique({ where: { id: transactionId }, select: { payment_method: true, status: true } });
    const d = decideCancel(tx, reason);
    if (d.action === "reject") return bad(d.error, d.status);
    if (d.action === "cancel") {
      // where status completed: dua klik bersamaan tidak membatalkan dua kali.
      await prisma.transaction.updateMany({
        where: { id: transactionId, payment_method: "Online", status: "completed" },
        data: { status: "cancelled", cancelled_at: new Date(), cancel_reason: String(reason).trim().slice(0, 200) },
      });
    }
    return NextResponse.json({ success: true, alreadyCancelled: d.action === "already" });
  } catch (e) {
    console.error("online cancel POST", e);
    return bad("Gagal membatalkan pesanan", 500);
  }
}
