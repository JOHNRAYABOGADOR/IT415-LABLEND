import Link from "next/link";

const links = [
  { href: "/equipment", label: "Equipment" },
  { href: "/requests", label: "My requests" },
  { href: "/dashboard", label: "Dashboard" },
  { href: "/admin/equipment", label: "Admin: equipment" },
  { href: "/admin/requests", label: "Admin: requests" },
];

export default function Navbar() {
  return (
    <header className="border-b border-slate-200 bg-white">
      <nav
        aria-label="Main navigation"
        className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-6 py-4"
      >
        <Link className="text-xl font-bold tracking-tight text-blue-800" href="/">
          LabLend
        </Link>
        <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-sm font-medium text-slate-700">
          {links.map((link) => (
            <Link
              className="hover:text-blue-700"
              href={link.href}
              key={link.href}
            >
              {link.label}
            </Link>
          ))}
          <Link className="hover:text-blue-700" href="/login">
            Log in
          </Link>
          <Link
            className="rounded-md bg-blue-700 px-3 py-2 text-white hover:bg-blue-800"
            href="/signup"
          >
            Sign up
          </Link>
        </div>
      </nav>
    </header>
  );
}
