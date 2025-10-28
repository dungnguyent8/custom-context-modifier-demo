import '../styles/globals.css';

export const metadata = {
  title: 'AI Chat Assistant',
  description: 'Chat with AI Assistant powered by Next.js 14 App Router',
};

export default function RootLayout({ children }) {
  return (
    <html lang="vi">
      <body>{children}</body>
    </html>
  );
}