import { Link, Navigate } from 'react-router-dom';
import { useAuth } from '../lib/auth';
import { CheckIcon, ShieldIcon, DocIcon, PenIcon } from '../components/Icons';

export function Landing() {
  const { user, ready } = useAuth();
  if (ready && user) return <Navigate to="/dashboard" replace />;

  return (
    <div className="landing">
      <section className="hero">
        <div className="hero__copy">
          <span className="eyebrow">Silk Road LLC · Carrier Onboarding</span>
          <h1>Get on the road faster.</h1>
          <p className="lead">
            Create your driver account, upload your credentials once, and sign
            your company and lease agreements online — no paper packets.
          </p>
          <div className="hero__actions">
            <Link className="btn btn--primary btn--lg" to="/signup">
              Create driver account
            </Link>
            <Link className="btn btn--outline btn--lg" to="/signin">
              Sign in
            </Link>
          </div>
        </div>
        <div className="hero__panel">
          <img className="hero__logo" src="./silkroad-logo.png" alt="Silk Road LLC — Safe · Reliable · On Time" />
          <ul>
            <li><CheckIcon width={16} height={16} /> CDL front &amp; back</li>
            <li><CheckIcon width={16} height={16} /> Medical certificate</li>
            <li><CheckIcon width={16} height={16} /> Work authorization</li>
            <li><CheckIcon width={16} height={16} /> Company &amp; bank details</li>
            <li><CheckIcon width={16} height={16} /> E-sign agreements</li>
          </ul>
        </div>
      </section>

      <section className="feature-grid">
        <article className="card">
          <DocIcon width={26} height={26} />
          <h3>Upload once</h3>
          <p className="muted">Add your CDL, SSN card, work authorization, and medical card. Save and continue any time.</p>
        </article>
        <article className="card">
          <ShieldIcon width={26} height={26} />
          <h3>Secure by design</h3>
          <p className="muted">SSN and bank numbers are masked on screen. Passwords are hashed before they are stored.</p>
        </article>
        <article className="card">
          <PenIcon width={26} height={26} />
          <h3>Sign online</h3>
          <p className="muted">Read the Lease Agreement and Driver Safety Handbook in-app, then sign with your mouse or finger.</p>
        </article>
      </section>
    </div>
  );
}
