import './globals.css';

export const metadata = {
  title: 'SaaS News Monitor',
  description: 'SaaS and software news scheduler workspace'
};

export default function RootLayout({ children }) {
  return <html lang="en"><body>{children}</body></html>;
}
