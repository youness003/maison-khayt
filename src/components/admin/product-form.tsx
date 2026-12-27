"use client";

import { useActionState } from "react";

import { updateProductAction } from "@/app/admin/actions";

import { Field } from "../form-field";

type Product = {
  id: number;
  name: string;
  description: string;
  priceCents: number;
  visible: boolean;
  variants: { id: number; size: string; stock: number }[];
};

export function ProductForm({ product }: { product: Product }) {
  const [state, action, pending] = useActionState(updateProductAction, {});
  const errors = state.fields ?? {};
  return (
    <form
      noValidate
      className="grid max-w-[640px] gap-6"
      // React vide le formulaire après une action : on garde ce qui a été saisi.
      action={action}
      onReset={(event) => event.preventDefault()}
    >
      <input type="hidden" name="productId" value={product.id} />
      <Field name="name" label="Nom" defaultValue={product.name} maxLength={80} error={errors.name} />
      <Field name="description" label="Description" error={errors.description}>
        {(props) => (
          <textarea
            {...props}
            name="description"
            rows={6}
            maxLength={800}
            defaultValue={product.description}
            className="field resize-y leading-relaxed"
          />
        )}
      </Field>
      <div className="max-w-[220px]">
        <Field
          name="price"
          label="Prix, en dirhams"
          inputMode="decimal"
          defaultValue={String(product.priceCents / 100).replace(".", ",")}
          maxLength={12}
          error={errors.price}
        />
      </div>
      <fieldset>
        <legend className="mb-2 text-[15px] font-medium">Stock par taille</legend>
        <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
          {product.variants.map((variant) => (
            <div key={variant.id}>
              <input type="hidden" name="variantId" value={variant.id} />
              <input type="hidden" name={`previous-${variant.id}`} value={variant.stock} />
              <Field
                // Une vente ou un enregistrement change le stock : le champ repart de la nouvelle valeur.
                key={variant.stock}
                name={`stock-${variant.id}`}
                label={variant.size}
                type="number"
                min={0}
                max={999}
                step={1}
                defaultValue={variant.stock}
                error={errors[`stock-${variant.id}`]}
              />
            </div>
          ))}
        </div>
      </fieldset>
      <label className="flex min-h-11 items-center gap-3 text-[16px]">
        <input type="checkbox" name="visible" defaultChecked={product.visible} className="h-5 w-5 accent-[#0e0d0c]" />
        En vente dans la boutique
      </label>
      <div className="flex flex-wrap items-center gap-5">
        <button type="submit" className="btn" disabled={pending}>
          {pending && <span className="spinner" aria-hidden="true" />}
          Enregistrer
        </button>
        <p role="status" className={`text-[15px] ${state.error ? "text-alert" : "text-ok"}`}>
          {state.error ?? state.ok}
        </p>
      </div>
    </form>
  );
}
