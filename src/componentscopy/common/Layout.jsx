import { Outlet } from 'react-router';
import AnnouncementBar from './AnnouncementBar';
import BackToTop from './BackToTop';
import Footer from './Footer';
import Navbar from './Navbar';
import ScrollManager from './ScrollManager';

/** Shared page frame: top bar, sticky navbar, page content, footer. */
export default function Layout() {
  return (
    <div id="top" className="flex min-h-screen flex-col bg-page font-sans text-ink">
      <ScrollManager />
      <AnnouncementBar />
      <Navbar />
      <main className="flex-1">
        <Outlet />
      </main>
      <Footer />
      <BackToTop />
    </div>
  );
}