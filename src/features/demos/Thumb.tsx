import { demos } from '../../data/demos.ts';
import type { Category } from '../../domain/schemas/exercise.ts';
import { demoUrl } from './url.ts';

interface ThumbProps {
  id: string;
  name: string;
  /** Dá a cor do grupo. Ausente quando o exercício não pôde ser lido. */
  category?: Category | undefined;
}

/** Ilustração decorativa. O desenho é uma máscara, para seguir a cor do tema. */
export function Thumb({ id, name, category }: ThumbProps) {
  const demo = demos.get(id);
  const image = demo && `url("${demoUrl(`${demo.drawing}.svg`)}")`;
  return (
    <i className="thumb" aria-hidden="true" data-group={category}>
      {image ? <b style={{ maskImage: image, WebkitMaskImage: image }} /> : name.charAt(0)}
    </i>
  );
}
