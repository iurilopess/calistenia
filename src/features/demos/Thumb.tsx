import { demos } from '../../data/demos.ts';
import { demoUrl } from './url.ts';

/** Miniatura decorativa para listas. O desenho é uma máscara, para seguir a cor do tema. */
export function Thumb({ id, name }: { id: string; name: string }) {
  const demo = demos.get(id);
  const image = demo && `url("${demoUrl(`${demo.drawing}.svg`)}")`;
  return (
    <i className="thumb" aria-hidden="true">
      {image ? <b style={{ maskImage: image, WebkitMaskImage: image }} /> : name.charAt(0)}
    </i>
  );
}
