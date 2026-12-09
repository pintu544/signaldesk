import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = { title: "SignalDesk — promptwaves", description: "Cited multi-agent research desk. Education, not investment advice." };
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return <html lang="en"><body>{children}</body></html>;
}
