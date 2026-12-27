"use client";

import { useRef, useState } from "react";

import { trackOrderAction, type TrackedOrder } from "@/app/(site)/actions";
import { formatPrice } from "@/lib/money";
import { STATUS_LABELS } from "@/lib/order-status";
import { fieldErrors, trackingSchema } from "@/lib/validation";

import { Field } from "../form-field";
import { Thumb } from "../garment";
import { CheckIcon } from "../icons";

const STEPS = ["nouvelle", "confirmee", "expediee", "livree"] as const;
const STEP_TEXT = {
  nouvelle: "Commande reçue",
  confirmee: "Commande confirmée",
  expediee: "Remise au livreur",
  livree: "Livrée",
};
const date = new Intl.DateTimeFormat("fr-FR", { dateStyle: "long", timeZone: "Africa/Casablanca" });

export function TrackingForm({ initialReference }: { initialReference: string }) {
  const [values, setValues] = useState({ reference: initialReference, phone: "" });
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState("");
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [pending, setPending] = useState(false);
  const formRef = useRef<HTMLFormElement>(null);
  const resultRef = useRef<HTMLHeadingElement>(null);

  const showErrors = (next: Record<string, string>) => {
    setErrors(next);
    const first = ["reference", "phone"].find((field) => next[field]);
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>(`#champ-${first}`)?.focus());
  };

  const submit = async () => {
    if (pending) return;
    setProblem("");
    setOrder(null);
    const checked = trackingSchema.safeParse(values);
    if (!checked.success) return showErrors(fieldErrors(checked.error));
    setErrors({});
    setPending(true);
    try {
      const response = await trackOrderAction(values);
      if (response.status === "ok") {
        setOrder(response.order);
        requestAnimationFrame(() => resultRef.current?.focus());
      } else if (response.status === "invalid") showErrors(response.errors);
      else setProblem(response.message);
    } catch {
      setProblem("La connexion a été coupée. Réessayez.");
    } finally {
      setPending(false);
    }
  };

  const reached = order ? STEPS.indexOf(order.status as (typeof STEPS)[number]) : -1;

  return (
    <div className="grid gap-x-20 gap-y-14 lg:grid-cols-[minmax(0,420px)_1fr]">
      <form
        ref={formRef}
        noValidate
        className="grid content-start gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          void submit();
        }}
      >
        <Field
          name="reference"
          label="Référence de la commande"
          placeholder="MK-7F3K9QXA"
          autoComplete="off"
          autoCapitalize="characters"
          spellCheck={false}
          maxLength={20}
          value={values.reference}
          error={errors.reference}
          onChange={(event) => setValues({ ...values, reference: event.target.value })}
        />
        <Field
          name="phone"
          label="Téléphone donné à la commande"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
          value={values.phone}
          error={errors.phone}
          onChange={(event) => setValues({ ...values, phone: event.target.value })}
        />
        <button type="submit" className="btn" disabled={pending}>
          {pending && <span className="spinner" aria-hidden="true" />}
          {pending ? "Recherche…" : "Suivre la commande"}
        </button>
        {problem && (
          <p role="alert" className="text-[15px] font-medium leading-relaxed text-alert">
            {problem}
          </p>
        )}
      </form>

      {order && (
        <section aria-labelledby="titre-suivi">
          <h2
            ref={resultRef}
            id="titre-suivi"
            tabIndex={-1}
            className="text-[26px] font-semibold tracking-[-0.02em] outline-none"
          >
            {order.reference} : {STATUS_LABELS[order.status].toLowerCase()}
          </h2>
          <p className="mt-1.5 text-[15px] text-muted">
            Passée le {date.format(new Date(order.createdAt))}, livraison à {order.city}
          </p>
          {order.status === "annulee" ? (
            <p className="mt-6 rounded-md bg-tag p-4 text-[16px]">
              Cette commande a été annulée. Rien ne vous sera demandé.
            </p>
          ) : (
            <ol className="mt-8 grid gap-0">
              {STEPS.map((step, index) => {
                const done = index <= reached;
                return (
                  <li
                    key={step}
                    aria-current={index === reached ? "step" : undefined}
                    className={`relative flex min-h-14 gap-4 pb-2 ${done ? "" : "text-muted"}`}
                  >
                    {index < STEPS.length - 1 && (
                      <span
                        aria-hidden="true"
                        className={`absolute left-[13px] top-7 h-[calc(100%-28px)] w-[2px] ${index < reached ? "bg-gold" : "bg-line"}`}
                      />
                    )}
                    <span
                      aria-hidden="true"
                      className={`grid h-7 w-7 shrink-0 place-items-center rounded-full border-2 ${done ? "border-gold bg-gold text-night" : "border-line"}`}
                    >
                      {done && <CheckIcon className="h-4 w-4" strokeWidth={2.4} />}
                    </span>
                    <span className={`pt-0.5 text-[16px] ${index === reached ? "font-semibold" : ""}`}>
                      {STEP_TEXT[step]}
                    </span>
                  </li>
                );
              })}
            </ol>
          )}
          <ul className="mt-6 border-t border-line">
            {order.items.map((item, index) => (
              <li key={index} className="flex items-center gap-4 border-b border-line py-3">
                <Thumb garment={item.garment} width={52} height={68} />
                <span className="text-[15px]">
                  <span className="block font-medium">{item.name}</span>
                  <span className="text-[#5d554b]">
                    Taille {item.size}, quantité {item.quantity}
                  </span>
                </span>
              </li>
            ))}
          </ul>
          <p className="mt-4 flex justify-between text-[16px] font-semibold tabular-nums">
            <span>Total</span>
            {formatPrice(order.totalCents)}
          </p>
        </section>
      )}
    </div>
  );
}
