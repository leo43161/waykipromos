// Texto del asistente en markdown (listas, títulos, links, imágenes). Mismas reglas que producción.
import ReactMarkdown from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { WAYKI_IMG } from '@/lib/wayki';
import s from './wayki.module.css';

export default function Texto({ children }: { children: string }) {
  return (
    <div className={s.md}>
      <ReactMarkdown
        remarkPlugins={[remarkGfm]}
        components={{
          a: ({ node, ...props }) => <a {...props} target="_blank" rel="noopener noreferrer" />,
          img: ({ node, src, alt, ...props }) => {
            const url = typeof src === 'string' && !/^https?:\/\//.test(src) ? `${WAYKI_IMG}${src}` : src;
            // eslint-disable-next-line @next/next/no-img-element
            return <img {...props} src={url as string} alt={alt || 'Imagen de Tucumán'} loading="lazy" />;
          },
        }}
      >
        {children}
      </ReactMarkdown>
    </div>
  );
}
