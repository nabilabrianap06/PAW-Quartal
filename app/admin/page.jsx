import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import AdminApp from '@/components/portal/AdminApp';

export const metadata = { title: 'Admin Dashboard' };

export default function AdminPage() {
  return (
    <div className="page page--tint">
      <Navbar active="admin" />
      <AdminApp />
      <Footer />
    </div>
  );
}