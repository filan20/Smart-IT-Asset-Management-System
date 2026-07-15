import type { Metadata } from "next";
import "./globals.css";
import QueryClientProvider from "@/providers/QueryClientProvider";

export const metadata: Metadata = {
  title: "Smart IT & Asset Management System | ISO 55001 Compliant",
  description: "Enterprise multi-tenant asset lifecycle, procurement tracking, audit logs, and straight-line depreciation analytics platform.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col">
        <QueryClientProvider>
          {children}
        </QueryClientProvider>
      </body>
    </html>
  );
}
