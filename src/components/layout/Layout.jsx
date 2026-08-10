import { Outlet } from 'react-router-dom';
import Navbar from './Navbar.jsx';
import Footer from './Footer.jsx';
import ScrollToTop from './ScrollToTop.jsx';
import AutoSync from './AutoSync.jsx';

/** Default site chrome: navbar + page outlet + footer. */
export default function Layout() {
  return (
    <div className="flex min-h-screen flex-col">
      <ScrollToTop />
      <AutoSync />
      <Navbar />
      <main className="flex-1 pt-16 lg:pt-[72px]">
        <Outlet />
      </main>
      <Footer />
    </div>
  );
}
