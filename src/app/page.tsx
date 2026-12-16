import type { ReactNode } from 'react';
import { redirect } from 'next/navigation';
import { currentUser } from '@/lib/session';
import AccountControls from './account-controls';

const sections = [
  { id: 'overview', label: 'Overview', icon: 'grid' },
  { id: 'pipeline', label: 'Applications', icon: 'briefcase' },
  { id: 'preparation', label: 'Interview preparation', icon: 'calendar' },
  { id: 'documents', label: 'Career documents', icon: 'file' },
] as const;

type IconName = (typeof sections)[number]['icon'] | 'arrow' | 'clock' | 'check';
const paths: Record<IconName, ReactNode> = {
  grid: <><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/></>,
  briefcase: <><rect x="3" y="7" width="18" height="14" rx="2"/><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2M3 13h18"/></>,
  calendar: <><rect x="3" y="5" width="18" height="16" rx="2"/><path d="M7 3v4M17 3v4M3 10h18"/></>,
  file: <><path d="M14 3H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V9zM14 3v6h6M8 13h8M8 17h6"/></>,
  arrow: <path d="M5 12h14m-6-6 6 6-6 6"/>,
  clock: <><circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/></>,
  check: <path d="m5 12 4 4L19 6"/>,
};

function Icon({ name }: { name: IconName }) {
  return <svg aria-hidden="true" width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round">{paths[name]}</svg>;
}

function Panel({ id, title, description, children }: { id: string; title: string; description: string; children: ReactNode }) {
  return <section id={id} className="panel" aria-labelledby={id + '-title'}>
    <header className="panel-header"><h2 id={id + '-title'}>{title}</h2><p>{description}</p></header>
    {children}
  </section>;
}

const metrics = [
  { label: 'Applications', icon: 'briefcase', note: 'Track your opportunities' },
  { label: 'Interviews', icon: 'calendar', note: 'Prepare for the next step' },
  { label: 'Offers', icon: 'check', note: 'Monitor your outcomes' },
  { label: 'Follow-ups', icon: 'clock', note: 'Keep deadlines in sight' },
] as const;

export default async function Home() {
  const user = await currentUser();
  if (!user) redirect('/sign-in');
  return (
    <div className="workspace">
      <a className="skip-link" href="#main">Skip to content</a>
      <aside className="sidebar">
        <a className="brand" href="#overview"><span className="brand-mark" aria-hidden="true">C</span><span>CareerOS<small>CAREER WORKSPACE</small></span></a>
        <nav aria-label="Workspace sections">
          <p className="nav-label">WORKSPACE</p>
          {sections.map(section => <a key={section.id} href={'#' + section.id}><Icon name={section.icon}/><span>{section.label}</span></a>)}
        </nav>
        <div className="sidebar-note"><span className="status-dot" aria-hidden="true"/>Signed in<p>Private workspace</p></div>
      </aside>
      <main id="main" className="main-content" tabIndex={-1}>
        <header className="topbar"><span>Workspace / Overview</span><span className="preview-tag">Private workspace</span></header>
        <section id="overview" aria-labelledby="overview-title" className="hero">
          <div><p className="eyebrow">YOUR NEXT CHAPTER</p><h1 id="overview-title">Make your next move<br className="desktop-break"/> with clarity.</h1><p>One workspace for your applications, preparation and professional growth.</p></div>
          <a className="primary-link" href="#pipeline">Explore workspace <Icon name="arrow"/></a>
        </section>
        <div className="section-heading"><h2>Career snapshot</h2><span>Analytics pending</span></div>
        <div className="metrics">
          {metrics.map(metric => <article className="metric" key={metric.label}><div className="metric-label">{metric.label}<Icon name={metric.icon}/></div><strong aria-label="Not available">—</strong><p>{metric.note}</p></article>)}
        </div>
        <div className="dashboard-grid">
          <Panel id="pipeline" title="Application pipeline" description="A clear view of every stage of your search.">
            <div className="pipeline">{['Saved', 'Applied', 'Interview', 'Offer'].map(stage => <div key={stage}><span>{stage}</span><strong aria-label="Not available">—</strong></div>)}</div>
            <div className="empty-state"><span className="empty-icon"><Icon name="briefcase"/></span><h3>Your pipeline starts here</h3><p>Application tracking will become available after the application UI milestone. No sample records are presented as real data.</p></div>
          </Panel>
          <Panel id="preparation" title="Interview preparation" description="Make preparation part of your routine.">
            <div className="empty-state"><span className="empty-icon"><Icon name="calendar"/></span><h3>Plan your next interview</h3><p>Interview sessions and follow-up reminders are upcoming milestones.</p></div>
          </Panel>
          <Panel id="documents" title="Career documents" description="Keep your professional evidence organized.">
            <div className="document-row"><Icon name="file"/><div><h3>Resume records</h3><p>Version and metadata management planned.</p></div></div>
            <div className="document-row"><Icon name="grid"/><div><h3>Portfolio projects</h3><p>Project evidence and links planned.</p></div></div>
          </Panel>
          <section className="panel roadmap" aria-labelledby="roadmap-title"><p className="eyebrow">BUILD STATUS</p><h2 id="roadmap-title">Designed for your next step.</h2><p>Your account is connected. Application tracking and analytics are the next interface milestones.</p><a href="#overview">Back to overview <Icon name="arrow"/></a></section>
        </div>
        <AccountControls name={user.name} email={user.email}/><footer>CareerOS · Private workspace</footer>
      </main>
    </div>
  );
}
