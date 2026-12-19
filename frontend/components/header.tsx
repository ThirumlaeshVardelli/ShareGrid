import { Moon, Sun, Bookmark, Menu, X } from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Button } from "./ui/button";
export function Header({
  signedIn,
  count,
  show,
}: {
  signedIn: boolean;
  count: number;
  show: (saved: boolean) => void;
}) {
  const { theme, setTheme } = useTheme();
  const [open, set] = useState(false);
  return (
    <header
      onBlur={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) set(false);
      }}
      className="border-b border-line relative z-10"
      onKeyDown={(e) => {
        if (open && e.key === "Escape") {
          set(false);
          document.getElementById("menu")?.focus();
        }
      }}
    >
      <a href="#needs" className="sr-only focus:not-sr-only">
        Skip to requests
      </a>
      <div className="wrap flex items-center h-20 gap-1 md:gap-4">
        <a
          id="brand"
          href="#"
          className="flex items-center gap-2 text-xl sm:text-[23px] md:text-[27px] tracking-[-.06em] font-bold mr-auto"
          onClick={() => set(false)}
        >
          <svg aria-hidden viewBox="0 0 40 40" className="size-9 fill-primary">
            {[0, 90, 180, 270].map((angle) => (
              <path
                key={angle}
                transform={`rotate(${angle} 20 20)`}
                d="M18 18H10a9 9 0 1 1 8-8Z"
              />
            ))}
          </svg>
          ShareGrid
        </a>
        <Button
          id="menu"
          className="md:hidden"
          variant="ghost"
          aria-label="Menu"
          aria-expanded={open}
          aria-controls="nav"
          onClick={() => set(!open)}
        >
          {open ? <X /> : <Menu />}
        </Button>
        <nav
          id="nav"
          aria-label="Main"
          className={`${open ? "flex" : "hidden"} absolute top-full left-0 w-full flex-col bg-paper p-5 shadow-float md:shadow-none md:p-0 md:w-auto md:static md:flex md:flex-row md:gap-4 lg:gap-9 md:mr-auto text-[15px] font-semibold [&_a]:py-3 [&_a:hover]:text-primary`}
          onClick={() => set(false)}
        >
          <a href="#needs" onClick={() => show(false)}>
            Explore needs
          </a>
          <a href="/donations">Donations</a>
          <a href="#guide" className="md:hidden lg:block">
            How it works
          </a>
          <a
            className="text-primary"
            href={signedIn ? "/account" : "/auth/login"}
          >
            {signedIn ? "My account" : "Sign in"}
          </a>
        </nav>
        <Button
          variant="ghost"
          aria-label="Toggle dark mode"
          onClick={() => setTheme(theme === "dark" ? "light" : "dark")}
        >
          <Moon className="moon" />
          <Sun className="sun" />
        </Button>
        <Button asChild variant="outline" className="px-3 md:px-5">
          <a
            href="#needs"
            onClick={() => {
              set(false);
              show(true);
            }}
          >
            <Bookmark />
            <span>
              <span className="sr-only sm:not-sr-only">Saved</span>
              <span className="sr-only"> requests </span>
              {count > 0 && <> ({count})</>}
            </span>
          </a>
        </Button>
      </div>
    </header>
  );
}
