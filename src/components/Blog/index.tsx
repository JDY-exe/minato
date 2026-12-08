import type { ComponentPropsWithoutRef } from 'react';
import Markdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Text } from '../Text';
import { resolveBlogUrl } from './resolve-url';
import './styles.css';

export type BlogProps = Omit<ComponentPropsWithoutRef<'article'>, 'children'> & {
  /** Markdown source, typically imported from a .md?raw file. */
  markdown: string;
  /** Public directory for relative links and images, e.g. /posts/tokyo/. Defaults to /. */
  basePath?: string;
};

export function Blog({ markdown, basePath = '/', className = '', ...props }: BlogProps) {
  return (
    <article {...props} className={`blog mn-text ${className}`.trim()}>
      <Markdown
        remarkPlugins={[remarkGfm]}
        skipHtml
        urlTransform={(url) => resolveBlogUrl(url, basePath)}
        components={{
          h1: ({ node: _node, ...rest }) => <Text as="h1" variant="display" {...rest} />,
          h2: ({ node: _node, ...rest }) => <Text as="h2" variant="title" {...rest} />,
          h3: ({ node: _node, ...rest }) => <Text as="h3" size="large" weight="bold" {...rest} />,
          h4: ({ node: _node, ...rest }) => <Text as="h4" weight="bold" {...rest} />,
          h5: ({ node: _node, ...rest }) => <Text as="h5" weight="medium" {...rest} />,
          h6: ({ node: _node, ...rest }) => <Text as="h6" size="small" weight="bold" {...rest} />,
          p: ({ node: _node, ...rest }) => <Text as="p" {...rest} />,
          img: ({ node: _node, ...rest }) => <img loading="lazy" decoding="async" {...rest} />,
          table: ({ node: _node, ...rest }) => (
            <div className="blog__table" role="region" aria-label="Table" tabIndex={0}>
              <table {...rest} />
            </div>
          ),
        }}
      >
        {markdown}
      </Markdown>
    </article>
  );
}
