"use client";

import { X } from "lucide-react";
import { useId } from "react";

import { errorMessages } from "@/components/cart/cart-errors";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useCart, useCartForm } from "@/lib/cart";
import { cn } from "@/lib/utils";

export function CartDiscounts() {
  const { formProps, register } = useCartForm();
  const codes = useCart((state) => state.data.discountCodes);
  const inputId = useId();

  return (
    <div className="flex flex-col gap-3">
      <form
        {...formProps({
          beforeSubmit: (event) => {
            const input =
              event.currentTarget.elements.namedItem("discountCode");
            if (!(input instanceof HTMLInputElement)) return;
            const code = input.value.trim().toLowerCase();
            const known = codes.some((c) => c.code.toLowerCase() === code);
            // Empty or already applied: nothing to send.
            if (!code || known) event.preventDefault();
          },
          afterSubmit: (event) => event.currentTarget.reset(),
        })}
        className="flex gap-2"
      >
        <label htmlFor={inputId} className="sr-only">
          Discount code
        </label>
        <Input
          id={inputId}
          {...register("discountCode", { defaultValue: "" })}
          placeholder="Discount code"
          autoComplete="off"
          className="bg-card h-11 rounded-full px-4"
        />
        <Button
          type="submit"
          variant="outline"
          size="pill"
          {...register("discount-apply")}
        >
          Apply
        </Button>
      </form>

      {codes.length > 0 ? (
        <ul className="flex flex-col gap-2" aria-label="Discount codes">
          {codes.map(({ code, applicable }) => (
            <DiscountCode key={code} code={code} applicable={applicable} />
          ))}
        </ul>
      ) : null}
    </div>
  );
}

function DiscountCode({
  code,
  applicable,
}: {
  code: string;
  applicable: boolean;
}) {
  const { formProps, register } = useCartForm();
  const pending = useCart((state) => state.pending.discountCodes.has(code));
  const errors = useCart((state) => state.errors.discountCodes.get(code));
  const messages = errorMessages(errors);

  return (
    <li className="text-sm">
      <form
        {...formProps()}
        className={cn(
          "flex items-center gap-2 transition-opacity",
          pending && "opacity-40",
        )}
      >
        <input type="hidden" {...register("discountCode", { value: code })} />
        <span
          className={cn(
            "rounded-full px-3 py-1 font-semibold",
            applicable ? "bg-secondary" : "bg-muted text-muted-foreground",
          )}
        >
          {code}
        </span>
        <button
          type="submit"
          {...register("discount-remove")}
          aria-label={`Remove discount code ${code}`}
          className="focus-visible:ring-ring rounded-full p-1 outline-none focus-visible:ring-2"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </form>
      {messages.length > 0 ? (
        <p role="alert" className="text-destructive mt-1">
          {messages.join(" ")}
        </p>
      ) : !applicable && !pending ? (
        <p role="status" className="text-muted-foreground mt-1">
          This code does not apply to your cart.
        </p>
      ) : null}
    </li>
  );
}
