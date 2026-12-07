import AuthForm from "@/components/AuthForm";

export default function SignupPage() {
  return (
    <section className="mx-auto w-full max-w-lg px-4 py-10 sm:px-6 sm:py-14">
      <div className="rounded-3xl border border-slate-200 bg-white p-6 shadow-xl shadow-slate-200/60 sm:p-9">
        <p className="mb-2 text-xs font-bold uppercase tracking-[0.18em] text-blue-700">
          Join LabLend
        </p>
        <h1 className="text-3xl font-bold tracking-tight text-slate-950 sm:text-4xl">
          Create an account
        </h1>
        <p className="mt-3 leading-7 text-slate-600">
          Sign up with your college account to borrow lab equipment.
        </p>
        <AuthForm mode="signup" />
      </div>
    </section>
  );
}
