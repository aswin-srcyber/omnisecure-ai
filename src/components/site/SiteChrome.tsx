import { Link } from "@tanstack/react-router";
import logo from "@/assets/logo.png.asset.json";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b border-border bg-background/80 backdrop-blur-md">
      <div className="mx-auto flex h-16 max-w-6xl items-center justify-between gap-4 px-6">
        <Link to="/" className="flex min-w-0 items-center gap-2 font-semibold text-foreground">
          <img src={logo.url} alt="" width={32} height={18} className="h-5 w-auto shrink-0" />
          <span className="truncate">Omnisecure AI</span>
        </Link>
        <nav className="flex items-center gap-1 text-sm">
          <a href="/#how" className="hidden rounded-md px-3 py-2 text-muted-foreground hover:text-foreground sm:inline">How it works</a>
          <a href="/#security" className="hidden rounded-md px-3 py-2 text-muted-foreground hover:text-foreground sm:inline">Security</a>
          <Link to="/terms" className="rounded-md px-3 py-2 text-muted-foreground hover:text-foreground">Terms</Link>
          <Link to="/auth" className="ml-2 rounded-md bg-primary px-4 py-2 font-medium text-primary-foreground hover:bg-primary/90">Sign in</Link>
        </nav>
      </div>
    </header>
  );
}

export function SiteFooter() {
  return (
    <footer className="border-t border-border">
      <div className="mx-auto flex max-w-6xl flex-col items-center justify-between gap-3 px-6 py-8 text-sm text-muted-foreground sm:flex-row">
        <p>© {new Date().getFullYear()} Omnisecure AI. Private knowledge, per company.</p>
        <Link to="/terms" className="hover:text-foreground">Terms and Conditions</Link>
      </div>
    </footer>
  );
}