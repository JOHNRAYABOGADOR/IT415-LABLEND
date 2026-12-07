import Link from "next/link";

export default function HomePage() {
  return (
    <section className="mx-auto w-full max-w-5xl px-6 py-16 sm:py-24">
      <p className="mb-4 text-sm font-semibold uppercase tracking-widest text-blue-700">
        Institute of Computing
      </p>
      <h1 className="max-w-3xl text-4xl font-bold tracking-tight text-slate-950 sm:text-6xl">
        Borrow the equipment you need for your next project.
      </h1>
      <p className="mt-6 max-w-2xl text-lg leading-8 text-slate-600">
        LabLend helps students find and request projectors, cables, laptops,
        routers, and other lab equipment.
      </p>
      <Link
        className="mt-8 inline-flex rounded-lg bg-blue-700 px-5 py-3 font-semibold text-white hover:bg-blue-800"
        href="/equipment"
      >
        Browse equipment
      </Link>
    </section>
  );
}
