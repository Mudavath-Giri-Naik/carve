import { Confirmation } from "@/components/shared/confirmation";
import "./globals.css";
import "./palette.css";
import { TooltipProvider } from "@/components/ui/tooltip";
import { GeistSans } from "geist/font/sans";
import { Toaster } from "@/components/ui/sonner";
export const metadata = { title: "CARVE | Workspace" };
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark" style={{ colorScheme: "dark" }}>
      <body className={GeistSans.className + " text-sm tabular-nums"}>
        <TooltipProvider>{children}</TooltipProvider>
        <Confirmation />
        <Toaster position="top-center" />
      </body>
    </html>
  );
}
