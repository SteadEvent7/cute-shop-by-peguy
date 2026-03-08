import { NextResponse } from "next/server";
import { OrderStatus, PaymentStatus } from "@prisma/client";
import { prisma } from "@/lib/prisma";
import { requireAdmin } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { sendOrderStatusEmail } from "@/lib/email";

export async function PATCH(req: Request, { params }: { params: Promise<{ id: string }> }) {
  try {
    const isValidCsrf = await verifyCsrf(req);
    if (!isValidCsrf) {
      return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
    }

    await requireAdmin();
    const { id } = await params;
    const body = await req.json();

    const data: { status?: OrderStatus; paymentStatus?: PaymentStatus } = {};

    if (Object.values(OrderStatus).includes(body.status)) {
      data.status = body.status;
    }

    if (Object.values(PaymentStatus).includes(body.paymentStatus)) {
      data.paymentStatus = body.paymentStatus;
    }

    if (data.paymentStatus === PaymentStatus.PAID) {
      data.paymentStatus = PaymentStatus.PAID;
    }

    const beforeUpdate = await prisma.order.findUnique({
      where: { id },
      include: { user: true },
    });

    const order = await prisma.order.update({
      where: { id },
      data,
    });

    if (beforeUpdate?.user?.email) {
      try {
        await sendOrderStatusEmail({
          to: beforeUpdate.user.email,
          fullName: `${beforeUpdate.user.firstName} ${beforeUpdate.user.lastName}`,
          orderNumber: beforeUpdate.orderNumber,
          total: String(beforeUpdate.total),
          status: String(order.status),
          paymentMethod: String(order.paymentMethod),
        });
      } catch {
        // Silent failure: notification email ne doit pas bloquer la mise à jour
      }
    }

    return NextResponse.json({ order });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
    }
    return NextResponse.json({ error: "Accès admin requis" }, { status: 403 });
  }
}
