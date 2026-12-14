let cashfreeLoadPromise: Promise<void> | null = null;

declare global {
  interface Window {
    Cashfree?: (opts: { mode: "sandbox" | "production" }) => {
      checkout: (opts: {
        paymentSessionId: string;
        redirectTarget?: "_modal" | "_self" | "_blank";
      }) => Promise<{ error?: { message?: string }; paymentDetails?: unknown }>;
    };
  }
}

function loadCashfreeScript(): Promise<void> {
  if (typeof window === "undefined") {
    return Promise.reject(new Error("Cashfree SDK can only load in browser."));
  }
  if (window.Cashfree) return Promise.resolve();
  if (cashfreeLoadPromise) return cashfreeLoadPromise;

  cashfreeLoadPromise = new Promise<void>((resolve, reject) => {
    const existing = document.querySelector('script[src*="sdk.cashfree.com/js/v3/cashfree.js"]');
    if (existing) {
      existing.addEventListener("load", () => resolve());
      existing.addEventListener("error", () => reject(new Error("Failed to load Cashfree SDK.")));
      return;
    }
    const script = document.createElement("script");
    script.src = "https://sdk.cashfree.com/js/v3/cashfree.js";
    script.async = true;
    script.onload = () => resolve();
    script.onerror = () => {
      cashfreeLoadPromise = null;
      reject(new Error("Unable to load Cashfree Checkout SDK. Please check your network."));
    };
    document.head.appendChild(script);
  });
  return cashfreeLoadPromise;
}

export async function launchCashfreeCheckout(
  paymentSessionId: string,
  providerEnv?: string
): Promise<{ completed: boolean; error?: string }> {
  await loadCashfreeScript();
  if (!window.Cashfree) {
    throw new Error("Cashfree Checkout SDK failed to initialize.");
  }
  const explicitEnv = (providerEnv || process.env.NEXT_PUBLIC_CASHFREE_ENV || "").trim().toLowerCase();
  const mode: "sandbox" | "production" =
    explicitEnv === "sandbox"
      ? "sandbox"
      : explicitEnv === "production" || explicitEnv === "prod" || process.env.NEXT_PUBLIC_APP_ENV === "production"
        ? "production"
        : "sandbox";

  const cf = window.Cashfree({ mode });
  const result = await cf.checkout({
    paymentSessionId,
    redirectTarget: "_modal",
  });
  if (result?.error) {
    return { completed: false, error: result.error.message || "Payment was cancelled or failed." };
  }
  return { completed: true };
}
