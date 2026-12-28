import type { Metadata } from "next";
import { Inter, Playfair_Display } from "next/font/google";
import "./globals.css";
import Navbar from "@/components/Navbar";
import Footer from "@/components/Footer";
import SmoothScroll from "@/components/SmoothScroll";

const inter = Inter({ subsets: ["latin"], variable: '--font-body', display: 'swap' });
const playfair = Playfair_Display({ subsets: ["latin"], variable: '--font-heading', display: 'swap' });

export const metadata: Metadata = {
  metadataBase: new URL('https://www.ratnakanchan.com'),
  manifest: "/manifest.json",
  title: "Ratnakanchan Creations | Jewelry Photo Retouching & CAD",
  description: "Global B2B High-end Jewelry Photo Retouching, CAD Designing, and 360° Animation Services based in Mumbai, India. Established in 2007.",
  keywords: "Jewelry Retouching, CAD Designing, 360 Animation, E-commerce Jewelry, High-end Retouching, Ratnakanchan Creations",
  alternates: {
    canonical: "./",
  },
  openGraph: {
    title: "Ratnakanchan Creations | Jewelry Photo Retouching & CAD",
    description: "Expert jewelry photo editing, CAD modeling, and 360 rendering for global brands.",
    url: "https://www.ratnakanchan.com",
    siteName: "Ratnakanchan Creations",
    locale: "en_US",
    type: "website",
    images: [
      {
        url: "/images/ai-page/hand-view.jpeg",
        width: 1600,
        height: 900,
        alt: "Ratnakanchan Creations - Luxury Jewelry Retouching & CAD",
      },
    ],
  },
  twitter: {
    card: "summary_large_image",
    title: "Ratnakanchan Creations | Jewelry Photo Retouching & CAD",
    description: "Expert jewelry photo editing, CAD modeling, and 360 rendering for global brands.",
    images: ["/images/ai-page/hand-view.jpeg"],
  },
};



export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${inter.variable} ${playfair.variable} font-body bg-white text-black selection:bg-[var(--color-gold)] selection:text-white`}>
        <SmoothScroll>
          <Navbar />
          {children}
          <Footer />
        </SmoothScroll>
      </body>
    </html>
  );
}
