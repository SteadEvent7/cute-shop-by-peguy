import { PaymentStatus } from "@prisma/client";
import { NextResponse } from "next/server";
import { orderSchema } from "@/lib/validators";
import { prisma } from "@/lib/prisma";
import { requireUser } from "@/lib/auth";
import { verifyCsrf } from "@/lib/csrf";
import { sendOrderCreatedEmail } from "@/lib/email";
import { createCinetPayCheckout } from "@/lib/payments/cinetpay";

function generateOrderNumber() {
  return `CMD-${Date.now()}-${Math.floor(Math.random() * 9000 + 1000)}`;
}

export async function POST(req: Request) {
  try {
    const isValidCsrf = await verifyCsrf(req);
    if (!isValidCsrf) {
      return NextResponse.json({ error: "Requête CSRF invalide" }, { status: 403 });
    }

    const user = await requireUser();
    const body = await req.json();
    const parsed = orderSchema.safeParse(body);

    if (!parsed.success) {
      return NextResponse.json({ error: "Commande invalide" }, { status: 400 });
    }

    const { items, paymentMethod, shippingAddress, shippingCity, shippingCountry, shippingPhone } = parsed.data;

    const productIds = items.map((item) => item.productId);
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    if (products.length !== productIds.length) {
      return NextResponse.json({ error: "Produits invalides" }, { status: 400 });
    }

    const productMap = new Map(products.map((product) => [product.id, product]));

    for (const item of items) {
      const product = productMap.get(item.productId);
      if (!product || product.stock < item.quantity) {
        return NextResponse.json({ error: `Stock insuffisant pour ${product?.name || "un produit"}` }, { status: 400 });
      }
    }

    const total = items.reduce((acc, item) => {
      const product = productMap.get(item.productId)!;
      return acc + Number(product.price) * item.quantity;
    }, 0);

    const order = await prisma.$transaction(async (tx) => {
      const created = await tx.order.create({
        data: {
          orderNumber: generateOrderNumber(),
          userId: user.id,
          paymentMethod,
          paymentStatus: PaymentStatus.PENDING,
          shippingAddress,
          shippingCity,
          shippingCountry,
          shippingPhone,
          total,
          items: {
            create: items.map((item) => ({
              productId: item.productId,
              quantity: item.quantity,
              unitPrice: Number(productMap.get(item.productId)!.price),
            })),
          },
        },
        include: {
          items: {
            include: { product: true },
          },
        },
      });

      for (const item of items) {
        await tx.product.update({
          where: { id: item.productId },
          data: {
            stock: { decrement: item.quantity },
            soldCount: { increment: item.quantity },
          },
        });
      }

      return created;
    });

    let paymentUrl: string | null = null;

    if (paymentMethod !== "CASH_ON_DELIVERY") {
      try {
        const checkout = await createCinetPayCheckout({
          orderNumber: order.orderNumber,
          amount: total,
          customerName: `${user.firstName} ${user.lastName}`,
          customerEmail: user.email,
          customerPhone: shippingPhone,
          customerAddress: shippingAddress,
          customerCity: shippingCity,
          customerCountry: shippingCountry,
          paymentMethod,
        });

        const updatedOrder = await prisma.order.update({
          where: { id: order.id },
          data: {
            paymentProvider: checkout.provider,
            paymentReference: checkout.reference,
            paymentCheckoutUrl: checkout.paymentUrl,
          },
        });

        order.paymentProvider = updatedOrder.paymentProvider;
        order.paymentReference = updatedOrder.paymentReference;
        order.paymentCheckoutUrl = updatedOrder.paymentCheckoutUrl;
        paymentUrl = checkout.paymentUrl;
      } catch {
        paymentUrl = null;
      }
    }

    try {
      await sendOrderCreatedEmail({
        to: user.email,
        fullName: `${user.firstName} ${user.lastName}`,
        orderNumber: order.orderNumber,
        total: String(order.total),
        status: String(order.status),
        paymentMethod: String(order.paymentMethod),
      });
    } catch {
      // Silent failure: ne bloque pas la commande
    }

    return NextResponse.json({
      message:
        paymentMethod === "CASH_ON_DELIVERY"
          ? "Commande confirmée. Paiement à la livraison activé."
          : paymentUrl
            ? "Commande créée. Finalisez le paiement via le lien sécurisé."
            : "Commande créée. Paiement en attente, lien indisponible temporairement.",
      paymentUrl,
      order,
    });
  } catch (error) {
    if (error instanceof Error && error.message === "UNAUTHORIZED") {
      return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
    }

    return NextResponse.json({ error: "Erreur interne" }, { status: 500 });
  }
}

export async function GET() {
  try {
    const user = await requireUser();

    const orders = await prisma.order.findMany({
      where: { userId: user.id },
      include: {
        items: {
          include: { product: true },
        },
      },
      orderBy: { createdAt: "desc" },
    });

    return NextResponse.json({ orders });
  } catch {
    return NextResponse.json({ error: "Connexion requise" }, { status: 401 });
  }
}
