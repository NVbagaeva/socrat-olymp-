import { href, LAB, LAB_EMBED, LAB_TASKS } from '@/lib/paths';

export const labHref = (): string => href(LAB);
export const labTasksHref = (): string => href(LAB, LAB_TASKS);
export const labTaskHref = (id: string): string => `${href(LAB, LAB_TASKS)}?task=${encodeURIComponent(id)}`;
export const labEmbedHref = (): string => href(LAB, LAB_EMBED);
