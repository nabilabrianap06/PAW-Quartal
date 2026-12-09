import Link from 'next/link';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { Avatar } from '@/components/ui';
import { REFERENCES } from '@/lib/data';

export const metadata = { title: 'About Quartal' };

const TEAM = [
  {
    name: 'Arya Raditya Ardana',
    nim: '24/536660/TK/59543',
    account: 'Rdiit6',
    role: 'UI/UX design and frontend development',
    contributions: [
      'Designed the original Figma prototype and translated it into the Next.js interface and navigation.',
      'Built the initial public Qurban tracking site, field committee portal, and event coupon scanner.',
      'Implemented Halal Monitor after the lecturer encouraged the team to make Quartal useful year-round, turning Calvin’s proposal into a working feature.',
    ],
  },
  {
    name: 'Nabil Abrian Aryo Prabowo',
    nim: '24/546496/TK/60770',
    account: 'nabilabrianap06',
    role: 'Project concept, backend, and deployment',
    contributions: [
      'Proposed the original Quartal concept during topic selection: a way to track Qurban processing and distribution.',
      'Built the backend for stage updates, photo storage, coupon redemptions, and shared halal inspection records, and connected it to Supabase.',
      'Deployed Quartal on Vercel, expanded Qurban tracking to five demo locations, and added complete photo galleries to sample Qurban and Halal Monitor records.',
    ],
  },
  {
    name: 'Calvin',
    nim: '24/532894/TK/59025',
    account: 'iSaturate',
    role: 'Feature ideation, access control, and frontend development',
    contributions: [
      'Proposed Halal Monitor so slaughterhouse inspections and batch verification could be used throughout the year.',
      'Fixed the Find an animal button so visitors could jump to the animal list.',
      'Implemented role-based portal gating across committee, inspector, and admin routes, binding halal inspection sign-offs to the logged-in inspector’s verified account.',
      'Built a 4-attempt, 2-hour PIN brute-force lockout across client and server endpoints and created the PIN-protected Admin Dashboard (/admin) for assigning user roles.',
    ],
  },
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
          <p><strong>Role-based portals.</strong> Field committee, event scanner, halal inspector, and admin tools require assigned staff accounts protected by PIN verification and brute-force lockout.</p>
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
                  <span className="small muted">NIM {member.nim}</span>
                  <a className="link small" href={`https://github.com/${member.account}`}>@{member.account}</a>
                  <span>{member.role}</span>
                  {member.contributions.map(contribution => (
                    <span key={contribution} className="muted">{contribution}</span>
                  ))}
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