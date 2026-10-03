import { useState } from 'react';
import { Link } from 'react-router-dom';
import { nazwyKategorii, projects, type Project } from '../data/siteData';
import { Icon } from './Icons';
import { StatusBadge } from './ui/ElementyUI';
import { useAutoryzacja } from '../moduly/auth/useAutoryzacja';

const kluczZapisanychProjektow = 'pk-saved-projects';
const domyslneSlugiZapisanychProjektow = projects.filter(projekt => projekt.saved).map(projekt => projekt.slug);

function pobierzSlugiZapisanychProjektow() {
  if (typeof window === 'undefined') return domyslneSlugiZapisanychProjektow;
  try {
    const zapisaneProjekty = window.localStorage.getItem(kluczZapisanychProjektow);
    if (!zapisaneProjekty) return domyslneSlugiZapisanychProjektow;
    const slugi = JSON.parse(zapisaneProjekty) as unknown;
    return Array.isArray(slugi) && slugi.every(slug => typeof slug === 'string') ? [...new Set(slugi)] : domyslneSlugiZapisanychProjektow;
  } catch {
    return domyslneSlugiZapisanychProjektow;
  }
}

function zapiszSlugiZapisanychProjektow(slugi: string[]) {
  try {
    window.localStorage.setItem(kluczZapisanychProjektow, JSON.stringify(slugi));
    return true;
  } catch {
    return false;
  }
}

export function ProjectCard({ project: projekt }: { project: Project }) {
  const { uzytkownik } = useAutoryzacja();
  const [bladZapisu, ustawBladZapisu] = useState('');
  const zablokowany = projekt.locked && !uzytkownik;
  const [zapisany, ustawZapisany] = useState(() => pobierzSlugiZapisanychProjektow().includes(projekt.slug));
  const sygnalSpolecznosciowy = projekt.commentsCount ? `${projekt.commentsCount} komentarzy` : 'Cisza na razie';
  const przelaczZapisanie = () => {
    const slugi = new Set(pobierzSlugiZapisanychProjektow());
    if (zapisany) slugi.delete(projekt.slug);
    else slugi.add(projekt.slug);
    ustawBladZapisu(zapiszSlugiZapisanychProjektow([...slugi]) ? '' : 'Bookmark zmieniono tylko na tej stronie. Zapis lokalny jest niedostępny.');
    ustawZapisany(!zapisany);
  };

  return <article className={`project-card category-${projekt.category} ${zablokowany ? 'locked' : ''}`}>
    <div className="project-visual">
      {projekt.image ? <img src={projekt.image} alt=""/> : <><div className="visual-grid"/><div className="visual-orb one"/><div className="visual-orb two"/><div className="visual-symbol">{projekt.title.slice(0,2).toUpperCase()}</div></>}
      <div className="project-visual-meta"><span className="category-badge">{nazwyKategorii[projekt.category]}</span><StatusBadge status={projekt.status}/></div>
      <button type="button" className="bookmark-button" aria-label={zapisany ? `Usuń ${projekt.title} z zapisanych` : `Zapisz ${projekt.title}`} aria-pressed={zapisany} onClick={przelaczZapisanie}><Icon name="bookmark" size={15}/></button>
    </div>
    <div className="project-card-body">
      <h3>{zablokowany ? projekt.title : <Link to={`/projekty/${projekt.slug}`}>{projekt.title}</Link>}</h3><p>{projekt.description}</p>
      {bladZapisu && <p role="alert">{bladZapisu}</p>}
      <div className="project-progress-label"><span>Postęp</span><strong>{projekt.progress}%</strong></div>
      <div className="progress-track" aria-label={`Postęp: ${projekt.progress}%`}><span style={{width:`${projekt.progress}%`}}/></div>
      <div className="project-card-footer"><span className="project-signal"><Icon name="people" size={13}/>{sygnalSpolecznosciowy}</span></div>
    </div>
  </article>;
}
