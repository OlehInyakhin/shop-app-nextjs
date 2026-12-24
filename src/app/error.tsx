"use client";

import Link from "next/link";
import { useEffect } from "react";

import { StatusMessage } from "@/components/shared/status-message";
import { Button, buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ErrorPage({
  error,
  retry,
}: {
  error: unknown;
  retry: () => void;
}) {
  useEffect(() => {
    console.error(error);
  }, [error]);

  // Server errors reach the client without their message; the digest matches
  // the server log entry.
  const digest =
    error instanceof Error && "digest" in error ? String(error.digest) : "";

  return (
    <StatusMessage
      code="Error"
      title="Something went wrong"
      description={`We could not load this page. Please try again.${digest ? ` Ref: ${digest}` : ""}`}
    >
      <Button size="pill" onClick={retry}>
        Try again
      </Button>
      <Link
        href="/"
        className={cn(buttonVariants({ variant: "outline", size: "pill" }))}
      >
        Back to home
      </Link>
    </StatusMessage>
  );
}
