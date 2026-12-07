import AuthForm from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <section className="mx-auto w-full max-w-md px-6 py-12">
      <h1 className="text-3xl font-bold tracking-tight text-slate-950">
        Create an account
      </h1>
      <p className="mt-3 text-slate-600">
        Sign up with your college account to borrow lab equipment.
      </p>
      <AuthForm mode="signup" />
    </section>
  );
}
