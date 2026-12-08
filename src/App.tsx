import { LogoAlt } from './components/LogoAlt';
import { MainPage } from './pages/main';
import { BlogPage } from './pages/blog';
import { AboutMePage } from './pages/about-me';

// Native navigation keeps the initial scaffold free of a routing dependency.
const pages = { '/': MainPage, '/blog': BlogPage, '/about-me': AboutMePage };
export function App() {
  const path = window.location.pathname.replace(/\/$/, '') || '/';
  const Page = pages[path as keyof typeof pages];
  if (path === '/')
    return (
      <main id="main" className="home-main">
        <MainPage />
      </main>
    );
  return (
    <>
      <a className="skip-link" href="#main">
        Skip to content
      </a>
      <header className="site-header">
        <a className="home-link" href="/" aria-label="yuan.tokyo home">
          <LogoAlt decorative />
        </a>
      </header>
      <main id="main" tabIndex={-1}>
        {Page ? (
          <Page />
        ) : (
          <section className="page-intro">
            <h1>Page not found.</h1>
            <p>
              <a href="/">Return home</a>
            </p>
          </section>
        )}
      </main>
    </>
  );
}
