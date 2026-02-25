export const metadata = {
  title: "Negotiation Simulator",
  description: "Practice salary negotiation with an AI-powered hiring manager",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  );
}
