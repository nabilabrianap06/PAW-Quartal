import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';

export const metadata = { title: 'Quartal User Guide' };

export default function GuidePage() {
  return (
    <div className="page page--tint">
      <Navbar />
      <main className="container section qurban-info">
        <h1 className="display">Quartal User Guide</h1>
        <p className="lead">Use the sample records to try Qurban tracking, the committee portals, and Halal Monitor.</p>
        <section className="card stack-12">
          <h2 className="h3">Track and follow Qurban animals</h2>
          <ol>
            <li>Open <Link href="/#qurban-locations" className="link">Qurban tracking</Link> and choose a location, such as Masjid Demo Teluk Cahaya.</li>
            <li>Search for <code>TC-01</code> and open its detail page to see the seven processing stages and any photos.</li>
            <li>Log in to a demo account, then choose <strong>Follow animal</strong>. Open <Link href="/dashboard" className="link">My animals</Link> to find it again on the same browser.</li>
          </ol>
        </section>
        <section className="card stack-12">
          <h2 className="h3">Record a stage as a committee member</h2>
          <ol>
            <li>Open the <Link href="/panit" className="link">field portal</Link>, choose the location, and enter the PIN from your coordinator.</li>
            <li>Choose the animal and stage. Add a photo or select <strong>Continue without photo</strong>.</li>
            <li>Review and save the update, then choose <strong>View public tracking</strong> to check the animal’s page.</li>
          </ol>
        </section>
        <section className="card stack-12">
          <h2 className="h3">Try a demo coupon</h2>
          <ol>
            <li>Open the <Link href="/acara" className="link">coupon scanner</Link>, choose a location, and enter the committee PIN.</li>
            <li>Enter one of the displayed demo codes or scan its QR. For Teluk Cahaya, try <code>KPN-TC-01</code>.</li>
            <li>Check the result. A code can be redeemed once per week at its location.</li>
          </ol>
        </section>
        <section className="card stack-12">
          <h2 className="h3">Verify a halal inspection</h2>
          <ol>
            <li>Open <Link href="/halal#verify" className="link">Halal Monitor</Link> and enter a batch code. You can also open a record from the recent batches list.</li>
            <li>Review the inspection result, checklist, and any attached evidence.</li>
          </ol>
        </section>
      </main>
      <Footer />
    </div>
  );
}
