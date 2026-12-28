import type { Metadata } from "next";
import "./globals.css";
export const metadata: Metadata = {
  title: "Totalizer | Plant Monitoring",
  description: "Industrial ETP, WTP and STP plant monitoring platform."
};
export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <html lang="en"><body>{children}</body></html>;
}
