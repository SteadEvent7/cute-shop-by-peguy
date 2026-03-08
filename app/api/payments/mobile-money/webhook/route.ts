import { OrderStatus, PaymentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { checkCinetPayTransaction } from "@/lib/payments/cinetpay";
import { sendOrderStatusEmail } from "@/lib/email";

export async function POST(req: Request) {
  try {
    const body = await req.json();
    const transactionId = body?.transaction_id || body?.cpm_trans_id;

    if (!transactionId || typeof transactionId !== "string") {
      return NextResponse.json({ error: "transaction_id manquant" }, { status: 400 });
    }

    const order = await prisma.order.findFirst({
      where: {
        OR: [{ orderNumber: transactionId }, { paymentReference: transactionId }],
      },
      include: { user: true },
    });

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    const paymentState = await checkCinetPayTransaction(order.orderNumber);

    if (paymentState === "ACCEPTED") {
      const updated = await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.PAID,
          paidAt: new Date(),
          status: order.status === OrderStatus.PENDING ? OrderStatus.CONFIRMED : order.status,
        },
      });

      if (order.user?.email) {
        try {
          await sendOrderStatusEmail({
            to: order.user.email,
            fullName: `${order.user.firstName} ${order.user.lastName}`,
            orderNumber: order.orderNumber,
            total: String(order.total),
            status: String(updated.status),
            paymentMethod: String(updated.paymentMethod),
          });
        } catch {
          // no-op
        }
      }

      return NextResponse.json({ ok: true });
    }

    if (paymentState === "REFUSED") {
      await prisma.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: PaymentStatus.FAILED,
        },
      });
      return NextResponse.json({ ok: true });
    }

    return NextResponse.json({ ok: true, pending: true });
  } catch {
    return NextResponse.json({ error: "Webhook invalide" }, { status: 400 });
  }
}
