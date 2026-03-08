type CreateCheckoutPayload = {
  orderNumber: string;
  amount: number;
  customerName: string;
  customerEmail: string;
  customerPhone: string;
  customerAddress: string;
  customerCity: string;
  customerCountry: string;
  paymentMethod: string;
};

type CinetPayCreateResponse = {
  code?: string;
  message?: string;
  data?: {
    payment_url?: string;
    payment_token?: string;
    transaction_id?: string;
    status?: string;
  };
};

type CinetPayCheckResponse = {
  code?: string;
  message?: string;
  data?: {
    amount?: string | number;
    currency?: string;
    status?: "ACCEPTED" | "REFUSED" | "PENDING" | string;
    transaction_id?: string;
  };
};

function getConfig() {
  const apiKey = process.env.CINETPAY_API_KEY;
  const siteId = process.env.CINETPAY_SITE_ID;
  const currency = process.env.CINETPAY_CURRENCY || "XAF";
  const baseUrl = process.env.CINETPAY_BASE_URL || "https://api-checkout.cinetpay.com";

  if (!apiKey || !siteId) {
    throw new Error("CinetPay config manquante");
  }

  return { apiKey, siteId, currency, baseUrl };
}

export async function createCinetPayCheckout(payload: CreateCheckoutPayload) {
  const { apiKey, siteId, currency, baseUrl } = getConfig();

  const notifyUrl = `${process.env.APP_BASE_URL}/api/payments/mobile-money/webhook`;
  const returnUrl = `${process.env.APP_BASE_URL}/suivi-commande?order=${encodeURIComponent(payload.orderNumber)}`;

  const response = await fetch(`${baseUrl}/v2/payment`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: payload.orderNumber,
      amount: payload.amount,
      currency,
      description: `Commande ${payload.orderNumber}`,
      notify_url: notifyUrl,
      return_url: returnUrl,
      customer_name: payload.customerName,
      customer_surname: payload.customerName,
      customer_email: payload.customerEmail,
      customer_phone_number: payload.customerPhone,
      customer_address: payload.customerAddress,
      customer_city: payload.customerCity,
      customer_country: payload.customerCountry,
      channels: payload.paymentMethod === "CARD" ? "ALL" : "MOBILE_MONEY",
    }),
  });

  const data = (await response.json()) as CinetPayCreateResponse;

  if (!response.ok || !data?.data?.payment_url) {
    throw new Error(data?.message || "Échec initialisation paiement");
  }

  return {
    provider: "CINETPAY",
    paymentUrl: data.data.payment_url,
    reference: data.data.transaction_id || data.data.payment_token || payload.orderNumber,
  };
}

export async function checkCinetPayTransaction(transactionId: string) {
  const { apiKey, siteId, baseUrl } = getConfig();

  const response = await fetch(`${baseUrl}/v2/payment/check`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
    },
    body: JSON.stringify({
      apikey: apiKey,
      site_id: siteId,
      transaction_id: transactionId,
    }),
  });

  const data = (await response.json()) as CinetPayCheckResponse;

  if (!response.ok) {
    throw new Error(data?.message || "Vérification paiement impossible");
  }

  return data?.data?.status || "PENDING";
}
