import { createRoot } from 'react-dom/client';
import { Blog } from '../../src/components/Blog';
import '../../src/styles/index.css';
import markdown from './blog.md?raw';

const query = new URLSearchParams(location.search);
document.documentElement.dataset.theme = query.get('theme') ?? 'light';
createRoot(document.getElementById('root')!).render(
  <div style={{ padding: '24px', display: 'grid', justifyItems: 'center' }}>
    <Blog
      markdown={markdown}
      basePath="/tests/fixtures/blog-assets/"
      lang={query.get('lang') ?? 'en'}
      id="article"
    />
  </div>,
);
