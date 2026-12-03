import Link from "next/link";
import { Suspense } from "react";

// AUTH: descomentar al conectar Neon.
// import { signIn } from "@/auth";
import { Button, Card, Field, Input } from "@/components/ui";
import { t } from "@/lib";

/** Solo acepta rutas internas para evitar open redirects. */
function safeCallback(value: unknown): string {
  return typeof value === "string" && value.startsWith("/") && !value.startsWith("//") ? value : "/resumen";
}

export default function LoginPage({ searchParams }: PageProps<"/login">) {
  return (
    <main className="flex flex-1 items-center justify-center px-4 py-12">
      <Card className="w-full max-w-sm">
        <h1 className="text-xl font-semibold">{t.auth.title}</h1>
        <p className="mt-1 text-sm text-muted">{t.app.tagline}</p>
        <Suspense>
          <LoginForms searchParams={searchParams} />
        </Suspense>
      </Card>
    </main>
  );
}

async function LoginForms({ searchParams }: Pick<PageProps<"/login">, "searchParams">) {
  const params = await searchParams;
  const redirectTo = safeCallback(params.callbackUrl);

  // MODO DEMO: sin Auth.js, los formularios solo llevan a la app.
  async function google() {
    "use server";
    // AUTH:
    // await signIn("google", { redirectTo });
  }

  // eslint-disable-next-line @typescript-eslint/no-unused-vars
  async function email(formData: FormData) {
    "use server";
    // AUTH:
    // await signIn("resend", { email: formData.get("email"), redirectTo });
  }

  return (
    <div className="mt-6 flex flex-col gap-6">
      <p role="status" className="rounded-lg bg-background p-3 text-sm">
        {t.auth.demoNotice}{" "}
        <Link href={redirectTo} className="font-medium text-primary underline">
          {t.auth.demoEnter}
        </Link>
      </p>
      {params.verify && (
        <p role="status" className="rounded-lg bg-background p-3 text-sm">
          {t.auth.verifySent}
        </p>
      )}
      <form action={google}>
        <Button type="submit" variant="secondary" className="w-full" disabled>
          {t.auth.google}
        </Button>
      </form>
      <form action={email} className="flex flex-col gap-3">
        <Field label={t.auth.emailLabel}>
          {(p) => <Input {...p} name="email" type="email" required autoComplete="email" disabled />}
        </Field>
        <Button type="submit" className="w-full" disabled>
          {t.auth.emailSubmit}
        </Button>
      </form>
    </div>
  );
}
