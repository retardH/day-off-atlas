import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/theme-toggle";

// Active links get aria-current="page" and data-status="active" from the router.
const navLink =
  "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-muted data-[status=active]:font-medium data-[status=active]:text-foreground";

/** Site name as styled text, shared by the header link and the home page title. */
export function Wordmark() {
  return (
    <>
      Day <span className="text-brand">Off</span> Atlas
    </>
  );
}

export function SiteNav() {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <nav aria-label="Main" className="flex items-center gap-1">
        <Link
          to="/"
          activeOptions={{ exact: true, includeSearch: false }}
          className={navLink}
        >
          Map
        </Link>
        <Link to="/holidays" className={navLink}>
          Calendars
        </Link>
      </nav>
      <ThemeToggle />
    </div>
  );
}

/** Slim bar for inner pages. The home page builds its own header from SiteNav. */
export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-3 px-4">
        <Link
          to="/"
          className="font-heading text-2xl font-medium tracking-tight"
        >
          <Wordmark />
        </Link>
        <SiteNav />
      </div>
    </header>
  );
}
