// frontend/src/components/ChatMarkdown.tsx
import React from 'react';
import { Link } from 'react-router-dom';
import ReactMarkdown, { Components } from 'react-markdown';

// Only links to stock chart pages are treated as in-app links, e.g. /stock/AAPL or /stock/BRK.B
const STOCK_LINK = /^\/stock\/[A-Za-z0-9.\-:]{1,15}$/;

const components: Components = {
  a: ({ href, children }) => {
    if (href && STOCK_LINK.test(href)) {
      return <Link to={href}>{children}</Link>;
    }
    if (href && /^https?:\/\//i.test(href)) {
      return (
        <a href={href} target="_blank" rel="noopener noreferrer">
          {children}
        </a>
      );
    }
    // Anything else (relative paths, unknown schemes) is rendered as plain text.
    return <>{children}</>;
  },
};

/** Renders the Markdown of an AI reply, turning stock links into in-app navigation. */
const ChatMarkdown: React.FC<{ text: string }> = ({ text }) => (
  <ReactMarkdown components={components}>{text}</ReactMarkdown>
);

export default ChatMarkdown;
