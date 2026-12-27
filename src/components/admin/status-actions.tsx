"use client";

import { useActionState } from "react";

import { changeStatusAction } from "@/app/admin/actions";
import type { OrderStatus } from "@/db/constants";
import { NEXT_STATUSES } from "@/lib/order-status";

const VERBS: Partial<Record<OrderStatus, string>> = {
  confirmee: "Confirmer la commande",
  expediee: "Marquer comme expédiée",
  livree: "Marquer comme livrée",
  annulee: "Annuler la commande",
};

export function StatusActions({ orderId, status }: { orderId: number; status: OrderStatus }) {
  const [state, action, pending] = useActionState(changeStatusAction, {});
  const next = NEXT_STATUSES[status];
  return (
    <div>
      {next.length > 0 ? (
        <form
          action={action}
          className="flex flex-wrap gap-3"
          onSubmit={(event) => {
            const button = (event.nativeEvent as SubmitEvent).submitter as HTMLButtonElement | null;
            if (
              button?.value === "annulee" &&
              !window.confirm("Annuler cette commande ? Ses pièces reviennent en stock. Ce choix est définitif.")
            ) {
              event.preventDefault();
            }
          }}
        >
          <input type="hidden" name="orderId" value={orderId} />
          {next.map((value) => (
            <button
              key={value}
              type="submit"
              name="status"
              value={value}
              disabled={pending}
              className={`btn btn-small ${value === "annulee" ? "btn-outline" : ""}`}
            >
              {VERBS[value]}
            </button>
          ))}
        </form>
      ) : (
        <p className="text-[15px] text-muted">Cette commande est terminée : son statut ne change plus.</p>
      )}
      <p role="status" className={`mt-3 text-[15px] ${state.error ? "text-alert" : "text-ok"}`}>
        {state.error ?? state.ok}
      </p>
    </div>
  );
}
