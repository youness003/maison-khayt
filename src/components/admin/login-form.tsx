"use client";

import { useActionState } from "react";

import { loginAction } from "@/app/admin/actions";

import { Field } from "../form-field";

export function LoginForm() {
  const [state, action, pending] = useActionState(loginAction, {});
  return (
    <form action={action} onReset={(event) => event.preventDefault()} className="mt-8 grid gap-5">
      <Field name="email" label="E-mail" type="email" autoComplete="username" required maxLength={200} />
      <Field
        name="password"
        label="Mot de passe"
        type="password"
        autoComplete="current-password"
        required
        maxLength={200}
      />
      {state.error && (
        <p role="alert" className="text-[15px] font-medium text-alert">
          {state.error}
        </p>
      )}
      <button type="submit" className="btn" disabled={pending}>
        {pending && <span className="spinner" aria-hidden="true" />}
        Se connecter
      </button>
    </form>
  );
}
