"use client";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { BrainCircuit, Briefcase, LayoutDashboard, Plus } from "lucide-react";
import { cn } from "@/lib/utils";

const navLinks = [
  { href: "/", label: "Dashboard", icon: LayoutDashboard },
  { href: "/jobs", label: "Jobs", icon: Briefcase },
];

export default function Navbar() {
  const pathname = usePathname();

  return (
    <header className="sticky top-0 z-50 border-b border-white/[0.06] bg-surface/80 backdrop-blur-xl">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-16">
          {/* Logo */}
          <Link href="/" className="flex items-center gap-2.5 group">
            <div className="w-8 h-8 rounded-lg bg-brand-600 flex items-center justify-center shadow-glow-sm group-hover:shadow-glow transition-all">
              <BrainCircuit className="w-4.5 h-4.5 text-white" size={18} />
            </div>
            <span className="font-display font-bold text-lg tracking-tight">
              Talent<span className="text-gradient">AI</span>
            </span>
          </Link>

          {/* Nav */}
          <nav className="hidden sm:flex items-center gap-1">
            {navLinks.map(({ href, label, icon: Icon }) => (
              <Link
                key={href}
                href={href}
                className={cn(
                  "flex items-center gap-2 px-3.5 py-2 rounded-lg text-sm font-medium transition-all duration-200",
                  pathname === href
                    ? "bg-brand-600/20 text-brand-300 border border-brand-500/30"
                    : "text-white/50 hover:text-white hover:bg-white/[0.05]"
                )}
              >
                <Icon size={15} />
                {label}
              </Link>
            ))}
          </nav>

          {/* CTA */}
          <Link href="/jobs/create" className="btn-primary text-sm py-2 px-4">
            <Plus size={15} />
            New Job
          </Link>
        </div>
      </div>
    </header>
  );
}
