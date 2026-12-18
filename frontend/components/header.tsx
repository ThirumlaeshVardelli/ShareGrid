import { Moon, Sun, Bookmark, Menu, X } from "lucide-react";
import { useTheme } from "next-themes";
import { useState } from "react";
import { Button } from "./ui/button";
export function Header({
  count,
  show,
}: {
  count: number;
  show: (saved: boolean) => void;
}) {
  const { theme, setTheme } = useTheme();
  const [open, set] = useState(false);
  return (
    <header
      className="border-b border-line relative z-10"
      onKeyDown={(e) => {
        if (e.key === "Escape") {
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
          href="#"
          className="flex items-center gap-2 text-[23px] md:text-[27px] tracking-[-.06em] font-bold mr-auto"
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
          className="md:hidden order-last"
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
          className={`${open ? "flex" : "hidden"} absolute top-full left-0 w-full flex-col bg-paper p-5 shadow-float md:shadow-none md:p-0 md:w-auto md:static md:flex md:flex-row md:gap-9 md:mr-auto text-[15px] font-semibold [&_a]:py-3 [&_a:hover]:text-primary`}
          onClick={() => set(false)}
        >
          <a href="#needs" onClick={() => show(false)}>
            Explore needs
          </a>
          <a href="#guide">How it works</a>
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
            aria-label={`Saved requests (${count})`}
            onClick={() => {
              set(false);
              show(true);
            }}
          >
            <Bookmark />
            <span className="hidden sm:inline">Saved</span>
            {count > 0 && count}
          </a>
        </Button>
      </div>
    </header>
  );
}
