import nodemailer from "nodemailer";

type OrderMailContext = {
  to: string;
  fullName: string;
  orderNumber: string;
  total: string;
  status: string;
  paymentMethod: string;
};

type RegistrationOtpContext = {
  to: string;
  fullName: string;
  code: string;
};

function getTransporter() {
  const provider = process.env.SMTP_PROVIDER?.toLowerCase();
  const host = process.env.SMTP_HOST;
  const port = Number(process.env.SMTP_PORT || 587);
  const user = process.env.SMTP_USER;
  const pass = process.env.SMTP_PASS;

  if (!user || !pass) {
    return null;
  }

  if (provider === "gmail") {
    return nodemailer.createTransport({
      service: "gmail",
      auth: { user, pass },
    });
  }

  if (!host) {
    return null;
  }

  return nodemailer.createTransport({
    host,
    port,
    secure: port === 465,
    auth: { user, pass },
  });
}

export async function sendOrderCreatedEmail(context: OrderMailContext) {
  const transporter = getTransporter();
  if (!transporter) return;

  await transporter.sendMail({
    from: process.env.MAIL_FROM || "no-reply@cute-shop.local",
    to: context.to,
    subject: `Confirmation commande ${context.orderNumber}`,
    html: `
      <h2>Merci ${context.fullName}</h2>
      <p>Votre commande <strong>${context.orderNumber}</strong> est enregistrée.</p>
      <p>Montant: <strong>${context.total}</strong></p>
      <p>Méthode de paiement: <strong>${context.paymentMethod}</strong></p>
      <p>Statut actuel: <strong>${context.status}</strong></p>
    `,
  });
}

export async function sendOrderStatusEmail(context: OrderMailContext) {
  const transporter = getTransporter();
  if (!transporter) return;

  await transporter.sendMail({
    from: process.env.MAIL_FROM || "no-reply@cute-shop.local",
    to: context.to,
    subject: `Mise à jour livraison/paiement ${context.orderNumber}`,
    html: `
      <h2>Bonjour ${context.fullName}</h2>
      <p>Mise à jour de votre commande <strong>${context.orderNumber}</strong>.</p>
      <p>Nouveau statut: <strong>${context.status}</strong></p>
      <p>Total: <strong>${context.total}</strong></p>
    `,
  });
}

export async function sendRegistrationOtpEmail(context: RegistrationOtpContext) {
  const transporter = getTransporter();
  if (!transporter) {
    throw new Error("SMTP_NOT_CONFIGURED");
  }

  await transporter.sendMail({
    from: process.env.MAIL_FROM || "no-reply@cute-shop.local",
    to: context.to,
    subject: "Code de vérification - création de compte",
    html: `
      <h2>Bonjour ${context.fullName}</h2>
      <p>Votre code de vérification est :</p>
      <p style="font-size:24px;font-weight:700;letter-spacing:4px;">${context.code}</p>
      <p>Ce code expire dans 10 minutes.</p>
      <p>Si vous n'êtes pas à l'origine de cette demande, ignorez cet email.</p>
    `,
  });
}
