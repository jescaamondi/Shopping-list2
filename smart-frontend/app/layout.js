import "./globals.css";

export const metadata = {
  title: "SmartList Pro",
  description: "Predictive Restock Planner",
};

export default function RootLayout({ children }) {
  return (
    <html lang="en">
      <body>{children}</body>
    </html>
  );
}
