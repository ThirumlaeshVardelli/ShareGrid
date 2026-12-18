import "@fontsource-variable/dm-sans";
import "@fontsource/dm-serif-display/400-italic.css";
import "./globals.css";
import { Providers } from "@/components/providers";
export const metadata = {
  title: "ShareGrid | Community giving",
  description: "Discover what community organizations need in Bengaluru.",
};
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" suppressHydrationWarning>
      <body>
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
