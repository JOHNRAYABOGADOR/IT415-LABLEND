import AuthForm from "@/components/AuthForm";

export default function LoginPage() {
  return (
    <section className="mx-auto w-full max-w-md px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Log in
      </h1>
      <p className="mt-3 text-slate-600">
        Sign in to manage your LabLend equipment requests.
      </p>
      <AuthForm mode="login" />
    </section>
  );
}
