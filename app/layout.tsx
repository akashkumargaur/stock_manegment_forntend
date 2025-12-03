// import type { Metadata } from "next";
import localFont from "next/font/local";
import "./globals.css";
import { Providers } from "./contexts/Provider";
import { Toaster } from "react-hot-toast";

const geistSans = localFont({
  src: "./fonts/GeistVF.woff",
  variable: "--font-geist-sans",
  weight: "100 900",
});
const geistMono = localFont({
  src: "./fonts/GeistMonoVF.woff",
  variable: "--font-geist-mono",
  weight: "100 900",
});

// export const metadata: Metadata = {
//   title: "ScholarsSphere",
//   description: "ScholarsSphere one stop solution for  Schools",
//   icons: {
//     icon: [
//       { url: '/favicon.ico' },
//       { url: '/favicon-16x16.png', sizes: '16x16', type: 'image/png' },
//       { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
//     ],
//     apple: [
//       { url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' },
//     ],
//     other: [
//       {
//         rel: 'mask-icon',
//         url: '/safari-pinned-tab.svg',
//       },
//     ],
//   },
//   manifest: '/site.webmanifest',
//   appleWebApp: {
//     capable: true,
//     statusBarStyle: 'default',
//     title: 'Create Next App',
//   },
// };

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className={`${geistSans.variable} ${geistMono.variable} antialiased`}>
        <Toaster/>
          <Providers>
            {children}
          </Providers>
      </body>
    </html>
  )
}