import type { Metadata } from 'next';
import './globals.css';

export const metadata: Metadata = {
  title: 'RefCheck AI — Baseball Umpire Validation',
  description: 'YOLO + OCR + OpenCV pipeline for validating baseball umpire calls',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
