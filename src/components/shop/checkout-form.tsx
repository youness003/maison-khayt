"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useRef, useState, useSyncExternalStore } from "react";

import { placeOrderAction } from "@/app/(site)/actions";
import { cartStore } from "@/lib/cart-store";
import { OTHER_CITY } from "@/lib/cities";
import { formatPrice } from "@/lib/money";
import type { Shortage } from "@/lib/orders";
import { customerSchema, fieldErrors, type CustomerField, type CustomerInput } from "@/lib/validation";

import { Field } from "../form-field";
import { CartLines, FreeShippingNote } from "./cart-lines";
import { CityCombobox } from "./city-combobox";
import { useShop } from "./shop-provider";

const EMPTY = { fullName: "", phone: "", city: "", otherCity: "", address: "", note: "" };
const FIELD_ORDER: CustomerField[] = ["fullName", "phone", "city", "otherCity", "address", "note"];
const noop = () => () => {};

function describe(shortage: Shortage) {
  if (!shortage.name) return "Une pièce de votre panier n’est plus en vente.";
  const piece = `${shortage.name}, taille ${shortage.size}`;
  return shortage.available === 0
    ? `${piece} : cette pièce vient d’être épuisée.`
    : `${piece} : il n’en reste que ${shortage.available}.`;
}

export function CheckoutForm() {
  const { lines, missing, excess, totals, refresh } = useShop();
  const router = useRouter();
  const formRef = useRef<HTMLFormElement>(null);
  const alertRef = useRef<HTMLDivElement>(null);
  /** Une clé par commande : un double clic ou un nouvel essai ne crée rien de plus. */
  const orderKey = useRef<string | null>(null);
  const sending = useRef(false);

  const [values, setValues] = useState<Required<CustomerInput>>(EMPTY);
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [problem, setProblem] = useState<string[]>([]);
  const [state, setState] = useState<"idle" | "sending" | "done">("idle");
  // Le panier n’est lisible que dans le navigateur.
  const hydrated = useSyncExternalStore(noop, () => true, () => false);

  useEffect(() => void refresh(), [refresh]);

  const set = (field: CustomerField, value: string) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => {
      if (!current[field]) return current;
      const rest = { ...current };
      delete rest[field];
      return rest;
    });
  };
  const checkOnBlur = (field: CustomerField) => {
    if (!values[field]) return;
    const result = customerSchema.safeParse(values);
    const message = result.success ? undefined : fieldErrors(result.error)[field];
    if (message) setErrors((current) => ({ ...current, [field]: message }));
  };
  const showErrors = (next: Record<string, string>) => {
    setErrors(next);
    const first = FIELD_ORDER.find((field) => next[field]);
    requestAnimationFrame(() =>
      formRef.current?.querySelector<HTMLElement>(`#champ-${first}`)?.focus(),
    );
  };
  const showProblem = (messages: string[]) => {
    setProblem(messages);
    requestAnimationFrame(() => alertRef.current?.focus());
  };

  const submit = async () => {
    if (sending.current) return;
    setProblem([]);
    const checked = customerSchema.safeParse(values);
    if (!checked.success) return showErrors(fieldErrors(checked.error));

    sending.current = true;
    setState("sending");
    orderKey.current ??= crypto.randomUUID();
    try {
      const response = await placeOrderAction({
        idempotencyKey: orderKey.current,
        customer: values,
        lines: cartStore.get(),
      });
      if (response.status === "ok") {
        setState("done");
        router.push(`/commande/merci/${response.token}`);
        cartStore.clear();
        void refresh();
        return;
      }
      setState("idle");
      if (response.status === "stock") {
        await refresh();
        showProblem([...response.shortages.map(describe), "Ajustez votre panier, puis validez de nouveau."]);
      } else if (response.status === "error") {
        showProblem([response.message]);
      } else {
        const customerErrors = Object.fromEntries(
          Object.entries(response.errors).flatMap(([key, message]) =>
            key.startsWith("customer.") ? [[key.slice("customer.".length), message]] : [],
          ),
        );
        if (Object.keys(customerErrors).length > 0) showErrors(customerErrors);
        else showProblem([response.errors.lines ?? "Votre panier n’a pas pu être lu. Rechargez la page."]);
      }
    } catch {
      setState("idle");
      showProblem(["La connexion a été coupée. Rien n’est perdu : validez de nouveau."]);
    } finally {
      sending.current = false;
    }
  };

  if (!hydrated) return <div className="h-[60vh]" aria-busy="true" />;
  if (state !== "done" && lines.length === 0 && missing.length === 0) {
    return (
      <div className="grid justify-items-start gap-4 border-t border-line py-14">
        <h2 className="text-[24px] font-semibold tracking-[-0.02em]">Votre panier est vide</h2>
        <p className="text-[16px] text-[#5d554b]">Ajoutez une pièce pour passer commande.</p>
        <Link href="/boutique" className="btn btn-small mt-2">
          Voir la collection
        </Link>
      </div>
    );
  }

  const blocked = missing.length > 0 || excess > 0 || lines.some((l) => l.quantity > l.variant.stock);
  const busy = state !== "idle";
  const text = (field: CustomerField) => ({
    name: field,
    value: values[field],
    error: errors[field],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) => set(field, event.target.value),
    onBlur: () => checkOnBlur(field),
  });

  return (
    <form
      ref={formRef}
      noValidate
      className="grid gap-x-20 gap-y-12 lg:grid-cols-[1.1fr_1fr]"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="grid content-start gap-5">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Vos coordonnées</h2>
        <Field label="Nom complet" autoComplete="name" maxLength={80} {...text("fullName")} />
        <Field
          label="Téléphone"
          type="tel"
          inputMode="tel"
          autoComplete="tel"
          maxLength={30}
          hint="Le livreur appelle ce numéro. Il sert aussi à suivre la commande."
          {...text("phone")}
        />
        <Field name="city" label="Ville" error={errors.city}>
          {(props) => <CityCombobox {...props} value={values.city} onChange={(city) => set("city", city)} />}
        </Field>
        {values.city === OTHER_CITY && (
          <Field label="Précisez votre ville" autoComplete="address-level2" maxLength={60} {...text("otherCity")} />
        )}
        <Field label="Adresse" autoComplete="street-address" maxLength={200} {...text("address")} />
        <Field name="note" label="Note pour le livreur (facultatif)" error={errors.note}>
          {(props) => (
            <textarea
              {...props}
              name="note"
              rows={3}
              maxLength={300}
              className="field resize-y"
              value={values.note}
              onChange={(event) => set("note", event.target.value)}
            />
          )}
        </Field>
      </div>

      <div className="lg:border-l lg:border-line lg:pl-14">
        <h2 className="text-[22px] font-semibold tracking-[-0.02em]">Votre commande</h2>
        <div className="mt-2">
          <CartLines />
        </div>
        <div className="mt-6">
          <FreeShippingNote />
        </div>
        <dl className="mt-6 grid gap-2 text-[16px] tabular-nums">
          <div className="flex justify-between">
            <dt className="text-[#5d554b]">Sous-total</dt>
            <dd>{formatPrice(totals.subtotalCents)}</dd>
          </div>
          <div className="flex justify-between">
            <dt className="text-[#5d554b]">Livraison</dt>
            <dd>{totals.shippingCents === 0 ? "Offerte" : formatPrice(totals.shippingCents)}</dd>
          </div>
          <div className="mt-1 flex items-baseline justify-between border-t border-line pt-3">
            <dt className="font-semibold">Total</dt>
            <dd className="text-[24px] font-semibold">{formatPrice(totals.totalCents)}</dd>
          </div>
        </dl>
        <p className="mt-5 text-[16px]">
          <strong className="font-semibold">Paiement à la livraison</strong>, en espèces.
        </p>
        <p className="mt-5 rounded-md bg-tag p-4 text-[15px] leading-relaxed">
          Site de démonstration : aucune commande ne sera livrée. N’utilisez pas vos vraies
          coordonnées.
        </p>
        {problem.length > 0 && (
          <div
            ref={alertRef}
            role="alert"
            tabIndex={-1}
            className="mt-4 rounded-md border border-alert/40 bg-paper p-4 text-[15px] leading-relaxed text-alert outline-none"
          >
            {problem.map((line) => (
              <p key={line}>{line}</p>
            ))}
          </div>
        )}
        <button type="submit" className="btn mt-5 w-full !min-h-[58px]" disabled={busy || blocked}>
          {busy && <span className="spinner" aria-hidden="true" />}
          {busy ? "Envoi…" : blocked ? "Ajustez votre panier pour commander" : "Confirmer la commande"}
        </button>
      </div>
    </form>
  );
}
