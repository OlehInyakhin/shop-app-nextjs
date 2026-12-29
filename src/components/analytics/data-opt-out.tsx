"use client";

import { useState, useSyncExternalStore } from "react";

import { Button } from "@/components/ui/button";

type OptOutState = "unknown" | "allowed" | "opted-out";

// Shopify's Customer Privacy API announces itself and each saved choice.
const CONSENT_EVENTS = ["consentTrackingApiLoaded", "visitorConsentCollected"];

function subscribe(onChange: () => void) {
  for (const name of CONSENT_EVENTS) document.addEventListener(name, onChange);
  return () => {
    for (const name of CONSENT_EVENTS)
      document.removeEventListener(name, onChange);
  };
}

function readState(): OptOutState {
  const privacy = window.Shopify?.customerPrivacy;
  if (privacy?.consentStatus !== "loaded") return "unknown";
  return privacy.currentVisitorConsent().sale_of_data === "no"
    ? "opted-out"
    : "allowed";
}

/**
 * Replaces the form that Shopify's theme script draws on the page "Your
 * Privacy Choices". Saves the choice for this browser; Shopify then stops
 * passing the visitor's data to advertising partners.
 */
export function DataOptOut() {
  const state = useSyncExternalStore(
    subscribe,
    readState,
    () => "unknown" as const,
  );
  const [status, setStatus] = useState<"idle" | "saving" | "failed">("idle");

  async function optOut() {
    setStatus("saving");
    try {
      const privacy = window.Shopify?.customerPrivacy;
      // A content blocker can stop the script from loading.
      if (!privacy?.setTrackingConsent) throw new Error("No privacy API");
      await privacy.setTrackingConsent({ sale_of_data: false });
      setStatus(readState() === "opted-out" ? "idle" : "failed");
    } catch {
      setStatus("failed");
    }
  }

  return (
    <div className="bg-secondary rounded-card mt-8 p-6">
      {state === "opted-out" ? null : (
        <Button size="pill" onClick={optOut} disabled={status === "saving"}>
          {status === "saving" ? "Saving…" : "Opt out"}
        </Button>
      )}
      <div aria-live="polite">
        {state === "opted-out" ? (
          <p className="font-semibold">
            This browser is opted out of the sale and sharing of personal data.
          </p>
        ) : status === "failed" ? (
          <p className="text-destructive mt-4">
            We could not save your choice. Turn off content blockers for this
            page and try again.
          </p>
        ) : null}
      </div>
    </div>
  );
}
