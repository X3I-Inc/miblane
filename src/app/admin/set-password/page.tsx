"use client";

import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { Suspense } from "react";
import Link from "next/link";
import { KeyRound } from "lucide-react";
import { setPasswordAction, type SetPasswordState } from "@/lib/actions/auth";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

export const dynamic = "force-dynamic";

function SetPasswordForm() {
  const sp = useSearchParams();
  const token = sp.get("token") || "";
  const [state, action, pending] = useActionState<SetPasswordState, FormData>(
    setPasswordAction,
    {},
  );

  if (!token) {
    return (
      <p className="text-sm text-destructive">
        This link is missing its token — ask for a new one.
      </p>
    );
  }

  if (state.success) {
    return (
      <div className="space-y-4 text-center">
        <p className="text-sm text-muted-foreground">
          Your password has been updated.
        </p>
        <Button variant="gold" className="w-full" asChild>
          <Link href="/admin/login">Sign In</Link>
        </Button>
      </div>
    );
  }

  return (
    <form action={action} className="w-full max-w-sm space-y-5">
      <input type="hidden" name="token" value={token} />
      <div>
        <Label htmlFor="password" className="mb-1.5 block">New password</Label>
        <Input
          id="password"
          name="password"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="••••••••"
        />
      </div>
      <div>
        <Label htmlFor="confirmPassword" className="mb-1.5 block">Confirm password</Label>
        <Input
          id="confirmPassword"
          name="confirmPassword"
          type="password"
          required
          minLength={8}
          autoComplete="new-password"
          placeholder="••••••••"
        />
      </div>
      {state.error && <p className="text-sm text-destructive">{state.error}</p>}
      <Button type="submit" variant="gold" className="w-full" disabled={pending}>
        {pending ? "Saving…" : "Set Password"}
      </Button>
    </form>
  );
}

export default function SetPasswordPage() {
  return (
    <div className="flex min-h-screen items-center justify-center bg-obsidian px-4">
      <div className="w-full max-w-sm rounded-2xl border border-white/10 bg-white p-8 shadow-2xl [--gold:0_0%_12%]">
        <div className="mb-8 text-center">
          <div className="mx-auto mb-4 flex h-12 w-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
            <KeyRound className="h-5 w-5" />
          </div>
          <div className="text-lg font-semibold tracking-[0.3em]">MiB LANE</div>
          <div className="mt-1 text-xs uppercase tracking-luxe text-gold">
            Set Your Password
          </div>
        </div>
        <Suspense fallback={null}>
          <SetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
