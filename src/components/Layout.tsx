import { Outlet } from 'react-router-dom';
import Navbar from './Navbar';

export default function Layout() {
  return (
    <div className="min-h-screen flex flex-col bg-gray-50">
      <Navbar />
      <main className="flex-1 w-full mx-auto px-4 md:px-6 py-4 md:py-8 pb-20 md:pb-8">
        <Outlet />
      </main>
    </div>
  );
}
