/** SVG project cards. Content and tags are loaded from JSON by build.ts. */
import { pixelText, width, wrap } from './pixel.ts';
import { iconImage, type IconCatalog } from './icons.ts';
import { iconOutline, palette, type Theme } from './theme.ts';
export const escapeXml = (value: string): string => value.replace(/[&<>"']/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&apos;'}[c] ?? c));
const rect = (x:number,y:number,w:number,h:number,c:string,rx=0) => `<rect x="${x}" y="${y}" width="${w}" height="${h}" rx="${rx}" fill="${c}"/>`;
export type ArtworkProject={name:string;icon:string;description:string;tags:string[]};
export function projectTitle(name:string, maxWidth=245):{lines:string[];size:number}{
 const size=18;
 const words=name.trim().split(/\s+/);
 const text=words.join(' ');
 if(width(text,size)<=maxWidth)return {lines:[text],size};
 const splits=words.slice(1).map((_,i)=>[words.slice(0,i+1).join(' '),words.slice(i+1).join(' ')]);
 const longest=(lines:string[])=>Math.max(...lines.map(line=>width(line,size)));
 const midpoint=Math.ceil(text.length/2);
 const lines=splits.sort((a,b)=>longest(a)-longest(b))[0]??[text.slice(0,midpoint),text.slice(midpoint)];
 return {lines,size:Math.min(size,size*maxWidth/longest(lines))};
}
export function cardSvg(project:ArtworkProject, icons:IconCatalog, theme:Theme):string{
 const colors = palette[theme];
 const w=350,h=235; const lines=wrap(project.description,15,310,3);
 const projectIcon = icons[project.icon].image ? icons[project.icon] : icons.project;
 const pills = project.tags.map(id => icons[id]);
 const gap = 8;
 const badgeBaseWidth = 34;
 const labelWidth = pills.reduce((sum, tag) => sum + (tag.iconOnly ? 0 : width(tag.label, 1)), 0);
 const availableLabelWidth = w - 40 - pills.length * badgeBaseWidth - Math.max(0, pills.length - 1) * gap;
 const labelSize = Math.min(12, availableLabelWidth / Math.max(1, labelWidth));
 let x = 20;
 const tags = pills.map(tag => {
   const badgeWidth = badgeBaseWidth + (tag.iconOnly ? 0 : width(tag.label, labelSize));
   const badge = rect(x, 171, badgeWidth, 27, colors.tag, 8);
   const icon = iconImage(tag, x + 8, 175, 18, theme);
   const label = tag.iconOnly ? '' : pixelText(x + 28, 185 + labelSize / 3, tag.label, labelSize, colors.text);
   x += badgeWidth + gap;
   return badge + icon + label;
 }).join('');
 const alt = [project.name, project.description, ...pills.map(tag => tag.label)].join(' — ');
 const title=projectTitle(project.name);
 return `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${escapeXml(alt)}">`
 +iconOutline(theme)+rect(0,0,w,h,colors.card,12)
 +rect(22,27,50,50,colors.iconTile,12)+iconImage(projectIcon,22,27,50,theme)
 +title.lines.map((line,i)=>pixelText(84,(title.lines.length===1?59:49)+i*21,line,title.size,colors.text)).join('')
 +lines.map((line,i)=>pixelText(20,105+i*21,line,15,colors.text)).join('')
 +tags+rect(20,208,62,4,colors.accents[0],2)+rect(90,208,46,4,colors.accents[1],2)+`</svg>`;
}
