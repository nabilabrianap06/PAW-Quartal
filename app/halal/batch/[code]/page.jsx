import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import BatchView from '@/components/halal/BatchView';
import LocalBatch from '@/components/halal/LocalBatch';
import { SLAUGHTERHOUSES } from '@/lib/halal-data';
import { getBatch } from '@/lib/halal-repository';

// Public verification page — the URL encoded in the QR on every batch label.
// Not pre-rendered (there are hundreds of codes); each is rendered on first
// request and cached for 60 seconds.
export const revalidate = 60;

export async function generateMetadata({ params }) {
  const { code } = await params;
  return { title: `Batch ${code.toUpperCase()}` };
}

export default async function BatchPage({ params }) {
  const { code } = await params;
  const batch = await getBatch(code);
  const rph = batch && SLAUGHTERHOUSES.find(r => r.id === batch.rphId);
  return (
    <div className="page page--tint">
      <Navbar active="halal" />
      {batch && rph ? <BatchView batch={batch} rph={rph} /> : <LocalBatch code={code} />}
      <Footer />
    </div>
  );
}
