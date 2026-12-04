import type { Metadata } from "next";
import "@fontsource-variable/jetbrains-mono";
import "@fontsource-variable/space-grotesk";
import "./globals.css";

export const metadata: Metadata = {
  metadataBase: new URL("https://anup-portfolio-1.web.app"),
  title: {
    default: "Anup Ashtankar - Full-Stack Web Developer",
    template: "%s | Anup Ashtankar",
  },
  description:
    "Full-stack developer building fast Next.js apps, CRMs, and APIs. 97 Core Web Vitals. Based in Pune, India.",
  keywords: [
    "Anup Ashtankar",
    "Full-Stack Developer",
    "React Developer",
    "Next.js Developer",
    "TypeScript",
    "JavaScript",
    "Tailwind CSS",
    "Firebase",
    "REST APIs",
    "Web Developer Pune",
    "Portfolio",
  ],
  authors: [{ name: "Anup Ashtankar", url: "https://anup-portfolio-1.web.app" }],
  creator: "Anup Ashtankar",
  alternates: {
    canonical: "https://anup-portfolio-1.web.app",
  },
  openGraph: {
    title: "Anup Ashtankar - Full-Stack Web Developer",
    description:
      "Full-stack developer building fast Next.js apps, CRMs, and APIs. 97 Core Web Vitals. Based in Pune, India.",
    url: "https://anup-portfolio-1.web.app",
    siteName: "Anup Ashtankar Portfolio",
    images: [
      {
        url: "/Images/og-image-2.png",
        width: 1200,
        height: 630,
        alt: "Anup Ashtankar - Full-Stack Web Developer",
      },
    ],
    locale: "en_US",
    type: "website",
  },
  twitter: {
    card: "summary_large_image",
    title: "Anup Ashtankar - Full-Stack Web Developer",
    description:
      "Full-stack developer building fast Next.js apps, CRMs, and APIs. Based in Pune, India.",
    images: ["/Images/og-image-2.png"],
  },
  robots: {
    index: true,
    follow: true,
    googleBot: {
      index: true,
      follow: true,
      "max-video-preview": -1,
      "max-image-preview": "large",
      "max-snippet": -1,
    },
  },
};

// JSON-LD structured data — helps Google identify you as a Person/WebSite
// and enables rich results (name, job title, socials in SERPs)
const jsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "Person",
      "@id": "https://anup-portfolio-1.web.app/#person",
      name: "Anup Ashtankar",
      url: "https://anup-portfolio-1.web.app",
      jobTitle: "Full-Stack Web Developer",
      description:
        "Full-stack developer building fast Next.js apps, CRMs, and APIs. 97 Core Web Vitals. Based in Pune, India.",
      image: "https://anup-portfolio-1.web.app/Images/picofme.png",
      email: "anupashtankar@outlook.com",
      sameAs: [
        "https://github.com/anpia22",
        "https://www.linkedin.com/in/anup-ashtankar/",
      ],
      knowsAbout: [
        "React",
        "Next.js",
        "TypeScript",
        "JavaScript",
        "Firebase",
        "REST APIs",
        "Tailwind CSS",
        "MERN Stack",
        "Docker",
      ],
      address: {
        "@type": "PostalAddress",
        addressLocality: "Pune",
        addressCountry: "IN",
      },
    },
    {
      "@type": "WebSite",
      "@id": "https://anup-portfolio-1.web.app/#website",
      url: "https://anup-portfolio-1.web.app",
      name: "Anup Ashtankar Portfolio",
      description: "Portfolio of Anup Ashtankar, Full-Stack Web Developer based in Pune, India.",
      author: { "@id": "https://anup-portfolio-1.web.app/#person" },
    },
  ],
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    // Browser extensions (e.g. LanguageTool) add attributes to <html> before React
    // loads. This silences the mismatch for this element's attributes only.
    <html lang="en" suppressHydrationWarning>
      <head>
        {/* JSON-LD Structured Data */}
        <script
          type="application/ld+json"
          dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
        />
      </head>
      <body>{children}</body>
    </html>
  );
}
