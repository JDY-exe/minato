import { Blog } from '../../components/Blog';
import markdown from '../../../content/about-me.md?raw';

export function AboutMePage() {
  return <Blog markdown={markdown} className="about-me-page" />;
}
