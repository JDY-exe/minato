# Blog

Import a Markdown file as text with Vite and pass it to the component:

```tsx
import { Blog } from './components/Blog';
import markdown from './posts/tokyo.md?raw';

<Blog markdown={markdown} basePath="/posts/tokyo/" lang="en" />;
```

For `[Field notes](./files/notes.txt)` and `![Tokyo](./images/tokyo.jpg)` in that file,
put the assets at `public/posts/tokyo/files/notes.txt` and
`public/posts/tokyo/images/tokyo.jpg`. Vite copies public files into the build;
links inside imported Markdown do not automatically import or bundle assets.
`basePath` is a public directory, not the Markdown source filename. It defaults
to `/` and accepts a trailing slash or no trailing slash. For a deployment under
a subpath, include `import.meta.env.BASE_URL` in the supplied directory.

Relative paths (including `../`) resolve against that directory. Root-relative
paths, absolute URLs, email links, and fragment-only links retain their meaning.
Files use normal hyperlinks, so the browser decides whether to display or download
them. A link to another `.md` file opens that file; it does not create a page route.

The component renders a semantic article, accepts standard article attributes,
and uses the app's shared styles and theme. Set `lang="ja"` for Japanese typography.
Headings, lists, quotes, code, images, tables, task lists, and footnotes are supported.
Raw HTML is skipped. There is no fetching, frontmatter parsing, syntax highlighting,
or automatic heading anchor generation. Empty Markdown produces an empty article.
