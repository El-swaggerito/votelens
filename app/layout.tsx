import type { Metadata } from "next";
import { Inter, Public_Sans } from "next/font/google";
import "./globals.css";

// latin-ext has the Hausa letters (ɓ ɗ ƙ ƴ) and ṣ; the "vietnamese" subset
// carries the dotted vowels Yoruba and Igbo need (ẹ ọ ị ụ). Each subset is
// only downloaded by pages that use its characters. (next/font needs the
// values written out in each call.)
const inter = Inter({
  variable: "--font-inter",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

const publicSans = Public_Sans({
  variable: "--font-public-sans",
  subsets: ["latin", "latin-ext", "vietnamese"],
});

export const metadata: Metadata = {
  title: "VoteLens",
  description:
    "An independent civic project: get ready for Nigeria's 2027 elections, then check that your polling unit's result reached INEC intact.",
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html
      lang="en"
      className={`${inter.variable} ${publicSans.variable} h-full antialiased`}
    >
      <body className="min-h-full flex flex-col">{children}</body>
    </html>
  );
}
