const files = import.meta.glob('../assets/hd/*.webp', { eager: true, import: 'default', query: '?url' }) as Record<string, string>;
export const hd = (name: string): string => files[`../assets/hd/${name}.webp`];
