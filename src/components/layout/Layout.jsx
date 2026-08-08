import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import ScrollToTop from './ScrollToTop.jsx';
import DemoModeBanner from './DemoModeBanner.jsx';

/** Default site chrome: navbar + page outlet + footer. */
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <Navbar />
      <main className="flex-1 pt-16 lg:pt-[72px]">
        <DemoModeBanner />
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
