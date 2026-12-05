import type { Metadata } from "next";
import "./globals.css";

export const metadata: Metadata = {
  title: "K12-Connect · School health + capital desk",
  description:
    "Roland's school-health UX on live Boston ledgers — promise slips, kids pressure, and honest meters across the district.",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="en" className="h-full">
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
