export const themes = ['light', 'dark'] as const;
export type Theme = typeof themes[number];

export const palette = {
  light: {
    name: '#694920',
    headline: '#263c60',
    heading: '#614b22',
    text: '#26354a',
    checklist: '#176047',
    card: '#f7f0e5',
    iconTile: '#e7e3f4',
    tag: '#e5dff1',
    link: '#e5eef8',
    linkText: '#234b74',
    accents: ['#3975b3', '#7858a4'],
  },
  dark: {
    name: '#ffda86',
    headline: '#d3e5fb',
    heading: '#f5e7bf',
    text: '#e0eaf7',
    checklist: '#a7e0cc',
    card: '#162132',
    iconTile: '#263454',
    tag: '#343c74',
    link: '#243b57',
    linkText: '#aee5ff',
    accents: ['#5a9fee', '#946fe8'],
  },
};

// Keep the existing pixel art readable on pale tiles, including near-white logos.
export function iconOutline(theme: Theme): string {
  return theme === 'light'
    ? '<defs><filter id="icon-outline" color-interpolation-filters="sRGB"><feMorphology in="SourceAlpha" operator="dilate" radius="0.8" result="outline"/><feFlood flood-color="#565277"/><feComposite in2="outline" operator="in" result="ink"/><feMerge><feMergeNode in="ink"/><feMergeNode in="SourceGraphic"/></feMerge></filter></defs>'
    : '';
}
