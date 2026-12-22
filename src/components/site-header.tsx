import { Link } from "@tanstack/react-router";
import { ThemeToggle } from "@/components/theme-toggle";

// Active links get aria-current="page" and data-status="active" from the router.
const navLink =
  "rounded-md px-2.5 py-1.5 text-sm text-muted-foreground transition-colors hover:text-foreground data-[status=active]:bg-muted data-[status=active]:font-medium data-[status=active]:text-foreground";

export function SiteHeader() {
  return (
    <header className="sticky top-0 z-40 border-b bg-background/85 backdrop-blur supports-[backdrop-filter]:bg-background/70">
      <div className="mx-auto flex h-14 max-w-7xl items-center gap-3 px-4">
        <Link
          to="/"
          className="font-heading text-xl font-semibold tracking-tight sm:text-2xl"
        >
          Day <span className="text-primary">Off</span> Atlas
        </Link>
        <nav aria-label="Main" className="ml-auto flex items-center gap-1">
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
    </header>
  );
}
