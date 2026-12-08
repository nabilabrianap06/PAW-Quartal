import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Avatar } from '@/components/ui';
import { REFERENCES } from '@/lib/data';

export const metadata = { title: 'About Quartal' };

const TEAM = [
  { name: 'Arya Raditya Ardana', account: 'Rdiit6', role: 'Frontend and feature development', work: 'Built the public tracking site, committee portals, and Halal Monitor.' },
  { name: 'Nabil', account: 'nabilabrianap06', role: 'Backend and database integration', work: 'Added persistent stage updates, photos, and coupon redemptions, and integrated Supabase storage for Qurban and halal inspections.' },
  { name: 'Calvin', account: 'iSaturate', role: 'Frontend fixes', work: 'Fixed scrolling from the tracking button to the animal list.' },
];

export default function AboutPage() {
  return (
    <div className="page page--tint">
      <Navbar active="about" />
      <main className="container section qurban-info">
        <h1 className="display">About Quartal</h1>
        <p className="lead">Quartal is a demo for tracking Qurban operations and viewing halal slaughterhouse inspections.</p>

        <section className="card stack-16">
          <h2 className="h2">What you can do</h2>
          <p><strong>Qurban tracking.</strong> Choose one of five demo locations and check an animal’s stage and documentation from arrival to distribution.</p>
          <p><strong>Halal Monitor.</strong> Look up a slaughterhouse or verify a recorded inspection using its batch code or QR link.</p>
          <p className="muted">The site uses sample records for demonstration. The four locations alongside Masjid Al-Mustadam are fictional.</p>
          <Link href="/guide" className="link">Read the user guide</Link>
        </section>

        <section className="card stack-16">
          <h2 className="h2">Project team</h2>
          <ul className="features">
            {TEAM.map(member => (
              <li key={member.account}>
                <Avatar name={member.name} size={44} />
                <div>
                  <strong>{member.name}</strong>
                  <a className="link small" href={`https://github.com/${member.account}`}>@{member.account}</a>
                  <span>{member.role}</span>
                  <span className="muted">{member.work}</span>
                </div>
              </li>
            ))}
          </ul>
        </section>
        <section className="card stack-16">
          <h2 className="h2">References</h2>
          {REFERENCES.map(reference => (
            <figure key={reference.ref} className="stack-4">
              <blockquote>“{reference.text}”</blockquote>
              <figcaption className="small muted">{reference.ref}</figcaption>
            </figure>
          ))}
        </section>
      </main>
      <Footer />
    </div>
  );
}
