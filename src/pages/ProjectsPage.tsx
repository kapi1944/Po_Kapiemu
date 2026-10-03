import { useState } from 'react';
import { ProjectCard } from '../components/ProjectCard';
import { projects } from '../data/siteData';

export function ProjectsPage() {
  const [filtr, ustawFiltr] = useState<'all' | 'active' | 'finished'>('all');
  const projekty = projects.filter(projekt => filtr === 'all' || (filtr === 'active' && projekt.active) || (filtr === 'finished' && projekt.status === 'Ukończony'));
  return <div className="page-wrap inner-page">
    <div className="page-hero"><span className="section-kicker">PROJEKTY</span><h1>Od pomysłu do działającej rzeczy.</h1><p>Tu znajdziesz wszystkie projekty — aktywne, planowane i te, które kiedyś trafią do archiwum.</p></div>
    <div className="toolbar"><div className="segmented"><button className={filtr === 'all' ? 'active' : ''} onClick={() => ustawFiltr('all')}>Wszystkie</button><button className={filtr === 'active' ? 'active' : ''} onClick={() => ustawFiltr('active')}>Aktywne</button><button className={filtr === 'finished' ? 'active' : ''} onClick={() => ustawFiltr('finished')}>Zakończone</button></div><span>{projekty.length} projektów</span></div>
    {projekty.length ? <div className="projects-grid">{projekty.map(projekt => <ProjectCard key={projekt.slug} project={projekt}/>)}</div> : <div role="status"><p>Brak projektów w wybranym filtrze.</p><button type="button" className="button secondary" onClick={() => ustawFiltr('all')}>Pokaż wszystkie projekty</button></div>}
  </div>;
}
