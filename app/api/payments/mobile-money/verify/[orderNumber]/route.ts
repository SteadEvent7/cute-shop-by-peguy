import { PaymentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { checkCinetPayTransaction } from "@/lib/payments/cinetpay";

export async function GET(_: Request, { params }: { params: Promise<{ orderNumber: string }> }) {
  try {
    const user = await requireUser();
    const { orderNumber } = await params;

    const order = await prisma.order.findUnique({
      where: { orderNumber },
    });

    if (!order) {
      return NextResponse.json({ error: "Commande introuvable" }, { status: 404 });
    }

    if (order.userId !== user.id && user.role !== "ADMIN") {
      return NextResponse.json({ error: "Accès refusé" }, { status: 403 });
    }

    if (order.paymentMethod === "CASH_ON_DELIVERY") {
      return NextResponse.json({ order, message: "Paiement à la livraison." });
    }

    const paymentState = await checkCinetPayTransaction(order.orderNumber);

    let nextPaymentStatus = order.paymentStatus;
    if (paymentState === "ACCEPTED") nextPaymentStatus = PaymentStatus.PAID;
    if (paymentState === "REFUSED") nextPaymentStatus = PaymentStatus.FAILED;

    const updated =
      nextPaymentStatus !== order.paymentStatus
        ? await prisma.order.update({
            where: { id: order.id },
            data: {
              paymentStatus: nextPaymentStatus,
              paidAt: nextPaymentStatus === PaymentStatus.PAID ? new Date() : null,
            },
          })
        : order;

    return NextResponse.json({
      order: updated,
      providerStatus: paymentState,
    });
  } catch {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }
}
