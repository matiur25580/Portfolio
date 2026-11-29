import React, { lazy, Suspense, useEffect, useState } from 'react';
import Navbar from './components/Navbar';
import { HomePage, AboutPage, SkillsPage, ExperiencePage, ServicesPage } from './components/Pages';
import Contact from './components/Contact';

const Admin = lazy(() => import('./pages/Admin'));
const Resume = lazy(() => import('./components/Resume'));
const ProjectsPage = lazy(() => import('./components/ProjectsPage.jsx'));

const SectionLoading = () => <div className="min-h-[40vh] bg-[#0a0a0a] text-gray-400 flex items-center justify-center text-sm" role="status">Loading section…</div>;

// Isolates rendering failures so one unavailable portfolio section does not take down the whole page.
class SectionErrorBoundary extends React.Component {
  constructor(props) { super(props); this.state = { failed: false }; }
  static getDerivedStateFromError() { return { failed: true }; }
  componentDidCatch(error, info) {
    console.error('Portfolio section failed: ' + this.props.name, error, info.componentStack);
  }
  render() {
    if (this.state.failed) {
      return <section className="min-h-[35vh] bg-[#0a0a0a] text-white flex flex-col items-center justify-center px-6 py-16 text-center" role="alert">
        <p className="text-xs font-bold tracking-widest text-yellow-400">SECTION TEMPORARILY UNAVAILABLE</p>
        <h2 className="mt-3 text-2xl font-bold">{this.props.name} section could not load</h2>
        <p className="mt-2 max-w-lg text-sm text-gray-400">The rest of the portfolio is still available. Please reload later or use the navigation to continue.</p>
      </section>;
    }
    return this.props.children;
  }
}

const SafeSection = ({ name, children }) => <SectionErrorBoundary name={name}>{children}</SectionErrorBoundary>;

export default function App(){
  const [isAdmin,setIsAdmin]=useState(window.location.hash.startsWith('#/admin'));
  const [active,setActive]=useState(()=>{ const hash=window.location.hash.toLowerCase(); return hash==='#projects' || hash.startsWith('#project-') ? 'Projects' : 'Home'; });
  const [projectsReady,setProjectsReady]=useState(false);
  const scrollToSection=(name)=>{
    const sections=['Home','About','Skills','Experience','Services','Projects','Contact','Resume'];
    const section=sections.find(item=>item.toLowerCase()===String(name).toLowerCase()) || 'Home';
    setActive(section);
    const target=document.getElementById('section-'+section.toLowerCase());
    if(target) target.scrollIntoView({behavior:'smooth',block:'start'});
  };
  useEffect(()=>{
    const section=document.getElementById('section-projects');
    if(!section || !('IntersectionObserver' in window)){
      setProjectsReady(true);
      return;
    }
    const observer=new IntersectionObserver(([entry])=>{
      if(entry.isIntersecting){
        setProjectsReady(true);
        observer.disconnect();
      }
    },{rootMargin:'1000px 0px'});
    observer.observe(section);
    return ()=>observer.disconnect();
  },[]);
  useEffect(()=>{
    const h=()=>{
      const hash=window.location.hash;
      setIsAdmin(hash.startsWith('#/admin'));
      if(hash.toLowerCase()==='#projects' || hash.startsWith('#project-')){
        setActive('Projects');
        window.requestAnimationFrame(()=>document.getElementById('section-projects')?.scrollIntoView({behavior:'smooth',block:'start'}));
      }
    };
    window.addEventListener('hashchange',h);
    if(window.location.hash.startsWith('#project-')) window.requestAnimationFrame(()=>document.getElementById('section-projects')?.scrollIntoView({behavior:'auto',block:'start'}));
    return ()=>window.removeEventListener('hashchange',h);
  },[]);
  if(isAdmin) return <Suspense fallback={<SectionLoading />}><SafeSection name="Admin"><Admin /></SafeSection></Suspense>;
  return (
    <div className="bg-black min-h-screen">
      <a href="#main-content" className="skip-link">Skip to main content</a>
      <SafeSection name="Navigation"><Navbar active={active} setActive={scrollToSection} /></SafeSection>
      <div id="main-content" tabIndex="-1">
        <div id="section-home" className="scroll-mt-20"><SafeSection name="Home"><HomePage go={scrollToSection} setActive={scrollToSection}/></SafeSection></div>
        <div id="section-about" className="scroll-mt-20"><SafeSection name="About"><AboutPage/></SafeSection></div>
        <div id="section-skills" className="scroll-mt-20"><SafeSection name="Skills"><SkillsPage/></SafeSection></div>
        <div id="section-experience" className="scroll-mt-20"><SafeSection name="Experience"><ExperiencePage/></SafeSection></div>
        <div id="section-services" className="scroll-mt-20"><SafeSection name="Services"><ServicesPage/></SafeSection></div>
        <div id="section-projects" className="scroll-mt-20">{projectsReady ? <Suspense fallback={<SectionLoading />}><SafeSection name="Projects"><ProjectsPage/></SafeSection></Suspense> : <div className="min-h-[40vh] bg-[#080b14] text-gray-400 flex items-center justify-center px-6 text-center text-sm" role="status" aria-live="polite">Projects will load as you approach this section…</div>}</div>
        <div id="section-contact" className="scroll-mt-20"><SafeSection name="Contact"><Contact/></SafeSection></div>
        <div id="section-resume" className="scroll-mt-20"><SafeSection name="Resume"><Suspense fallback={<SectionLoading />}><Resume/></Suspense></SafeSection></div>
      </div>
      <footer className="flex flex-wrap items-center justify-center gap-x-2 gap-y-1 border-t border-gray-900 bg-black px-3 py-4 text-center text-xs text-gray-600">© 2026 Matiur Rahaman <span aria-hidden="true">|</span> <a href="#/admin" className="min-h-11 inline-flex items-center underline">Admin</a></footer>
    </div>
  );
}
