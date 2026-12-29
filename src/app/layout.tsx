import type { Metadata, Viewport } from "next";
import "@fontsource/plus-jakarta-sans/400.css";
import "@fontsource/plus-jakarta-sans/500.css";
import "@fontsource/plus-jakarta-sans/600.css";
import "@fontsource/plus-jakarta-sans/700.css";
import "@fontsource/syne/500.css";
import "@fontsource/syne/600.css";
import "@fontsource/syne/700.css";
import "@fontsource/syne/800.css";
import "./globals.css";

export const metadata: Metadata = {
  title: "EVENTRA | Editorial Event Discovery & 3D Venue Booking",
  description:
    "Discover concerts, festivals, championship sports, and live performances—then scroll from 3D venue architecture into your exact seats.",
};

export const viewport: Viewport = {
  width: "device-width",
  initialScale: 1,
  viewportFit: "cover",
  themeColor: "#F5F4EF",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="bg-[#F5F4EF] font-sans text-[#191919] antialiased selection:bg-[#E85336] selection:text-white">
        {children}
      </body>
    </html>
  );
}
