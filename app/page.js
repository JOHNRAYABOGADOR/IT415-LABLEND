import Link from "next/link";

export default function HomePage() {
  return (
    <>
      <section className="mx-auto w-full max-w-7xl px-4 py-8 sm:px-6 sm:py-12">
        <div className="relative isolate overflow-hidden rounded-[2rem] bg-gradient-to-br from-slate-950 via-blue-950 to-blue-800 px-6 py-10 text-white shadow-2xl shadow-blue-950/15 sm:px-10 sm:py-14 lg:grid lg:grid-cols-[1.15fr_0.85fr] lg:items-center lg:gap-10 lg:px-14 lg:py-16">
          <div
            aria-hidden="true"
            className="absolute -right-24 -top-32 -z-10 size-96 rounded-full bg-blue-400/20 blur-3xl"
          />
          <div>
            <p className="mb-4 inline-flex rounded-full border border-blue-200/25 bg-white/10 px-3 py-1 text-xs font-bold uppercase tracking-[0.18em] text-blue-100">
              Institute of Computing
            </p>
            <h1 className="max-w-3xl text-4xl font-bold tracking-tight sm:text-5xl lg:text-6xl">
              Borrow the equipment you need for your next project.
            </h1>
            <p className="mt-6 max-w-2xl text-base leading-7 text-blue-100 sm:text-lg sm:leading-8">
              Find projectors, cables, laptops, routers, and other lab equipment.
              Request what you need and track it from pickup to return.
            </p>
            <div className="mt-8 flex flex-wrap gap-3">
              <Link
                className="inline-flex items-center justify-center rounded-xl bg-white px-5 py-3 font-semibold text-blue-900 shadow-lg shadow-slate-950/15 hover:-translate-y-0.5 hover:bg-blue-50"
                href="/equipment"
              >
                Browse equipment
              </Link>
              <Link
                className="inline-flex items-center justify-center rounded-xl border border-white/25 bg-white/10 px-5 py-3 font-semibold text-white hover:bg-white/15"
                href="/signup"
              >
                Create an account
              </Link>
            </div>
          </div>

          <div className="mt-10 rounded-3xl border border-white/15 bg-white/10 p-5 shadow-xl shadow-slate-950/10 backdrop-blur sm:p-6 lg:mt-0">
            <p className="text-sm font-semibold text-blue-100">
              A simple borrowing flow
            </p>
            <ol className="mt-5 space-y-4">
              {[
                ["01", "Find what you need", "Search inventory by name or category."],
                ["02", "Send a request", "Choose dates and add a note for the lab."],
                ["03", "Track your item", "Follow approval and return status."],
              ].map(([number, title, description]) => (
                <li
                  className="flex gap-4 rounded-2xl border border-white/10 bg-slate-950/15 p-4"
                  key={number}
                >
                  <span className="grid size-10 shrink-0 place-items-center rounded-xl bg-blue-300/15 text-sm font-bold text-blue-100">
                    {number}
                  </span>
                  <div>
                    <h2 className="font-semibold">{title}</h2>
                    <p className="mt-1 text-sm leading-6 text-blue-100/80">
                      {description}
                    </p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
        </div>

        <div className="mt-6 grid gap-4 sm:grid-cols-3">
          {[
            ["Built for students", "One place to discover and request lab gear."],
            ["Clear request status", "Know when a request is pending or approved."],
            ["Managed by lab admins", "Inventory and returns stay organized."],
          ].map(([title, description]) => (
            <article
              className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-sm shadow-slate-200/60"
              key={title}
            >
              <h2 className="font-semibold text-slate-900">{title}</h2>
              <p className="mt-2 text-sm leading-6 text-slate-600">
                {description}
              </p>
            </article>
          ))}
        </div>
      </section>
      <footer className="border-t border-blue-100 bg-gradient-to-r from-blue-50 to-indigo-50 text-sm text-blue-900">
        <p className="mx-auto max-w-7xl px-4 py-6 sm:px-6">
          LabLend · Institute of Computing
        </p>
      </footer>
    </>
  );
}
