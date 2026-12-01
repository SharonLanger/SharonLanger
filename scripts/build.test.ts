import test from 'node:test';
import assert from 'node:assert/strict';
import {load, renderProjectTable, renderReadme, validate, outputs} from './build.ts';
import {palette, themes} from './theme.ts';
import {projectTitle} from './art.ts';
import {width} from './pixel.ts';

const {profile,projects,icons}=load();
test('valid configuration with repository links',()=>{validate(profile,projects,icons);assert.ok(projects.every(p=>p.links.repo.startsWith('https://')))});
test('three to six cards retain order, link the entire image and render complete rows',()=>{
  for(const count of [3,4,5,6]){
    const expanded=Array.from({length:count},(_,i)=>({...projects[0],id:'project-'+i,name:'Project '+i,links:{repo:`https://github.com/example/project-${i}`}}));
    const result=renderProjectTable(expanded,icons,2);
    assert.equal((result.match(/<p align="center">/g)??[]).length,Math.ceil(count/2));
    assert.ok(!result.includes('<details>'));
    assert.equal((result.match(/<a href=/g)??[]).length,2*count);
    assert.equal((result.match(/<img /g)??[]).length,2*count);
    assert.equal((result.split('</p>')[0].match(/<a href=/g)??[]).length,4);
    assert.ok(result.includes('width="404"'));
    assert.ok(!/<table|<td|Repository<\/a>|stroke=/i.test(result));
    for(const theme of themes){
      const links=[...result.matchAll(new RegExp(`<a href="([^"]+)#gh-${theme}-mode-only"[^>]*><img `,'g'))].map(match=>match[1]);
      assert.deepEqual(links,expanded.map(item=>item.links.repo));
    }
  }
});
test('three cards are the desktop default and project titles are drawn without clipping',()=>{
  assert.equal(profile.layout.projectsPerRow,3);
  const featured=projects.filter(p=>p.featured);
  assert.equal((renderProjectTable(featured,icons,3).match(/<p align="center">/g)??[]).length,1);
  for(const project of featured)assert.deepEqual(projectTitle(project.name).lines,[project.name]);
  const longer='Exceptionally Long Project Title for Test';
  const wrapped=projectTitle(longer);
  assert.equal(wrapped.lines.length,2);
  assert.equal(wrapped.lines.join(' '),longer);
  assert.ok(wrapped.lines.every(line=>width(line,wrapped.size)<=245));
});
test('showcases exactly the JSON selection in JSON order on one page',()=>{
 const files=outputs(profile,projects,icons),readme=files.get('README.md')!;
 for(const theme of themes){
  const cardIds = [...readme.matchAll(new RegExp(`aria-label="[^"]+ repository"><img src="assets/generated/project-([^"]+)-${theme}\\.svg"`,'g'))].map(match=>match[1]);
  assert.deepEqual(cardIds,projects.filter(p=>p.featured).map(p=>p.id));
  for(const project of projects){
   assert.equal(readme.includes(`href="${project.links.repo}#gh-${theme}-mode-only"`),project.featured);
   assert.equal(files.has(`assets/generated/project-${project.id}-${theme}.svg`),project.featured);
  }
 }
 assert.ok(!readme.includes('pager-'));
 assert.ok(![...files.keys()].some(path=>path.startsWith('projects/')));
 assert.match(readme,/aria-label="All projects"/);
 assert.match(readme,/href="https:\/\/github.com\/SharonLanger\?tab=repositories#gh-light-mode-only"/);
});
test('mobile selects an identity without the portrait and retains full cards',()=>{
 const files=outputs(profile,projects,icons),readme=files.get('README.md')!;
 assert.match(readme,/media="\(max-width: 600px\)" srcset="assets\/generated\/identity-light.svg"/);
 assert.match(readme,/project-agent-playbook-light\.svg/);
 assert.ok(!readme.includes('agent-playbook-mobile.svg'));
 assert.ok(!files.get('assets/generated/identity-light.svg')!.includes('<image'));
 assert.match(files.get('assets/generated/identity-desktop-light.svg')!,/data:image\/png;base64,/);
 assert.ok(!readme.includes('src="assets/avatar-circle'));
});
test('LinkedIn is the first profile link and empty optional links remain hidden',()=>{
 const readme=renderReadme(profile,projects,icons);
 assert.ok(!readme.includes('href=""'));
 assert.ok(!readme.includes('aria-label="Contact"'));
 assert.match(readme,/<p align="center"><a href="https:\/\/www\.linkedin\.com\/in\/[^"#]+#gh-light-mode-only" aria-label="LinkedIn">/);
});
test('profile SVGs reflect changed text and escape markup',()=>{
  const changed={...profile,name:'A New Name',headline:'A new headline',about:{description:'Hello <world>',highlights:['Build & share']}};
  const files=outputs(changed,projects,icons);
  assert.match(files.get('assets/generated/identity-dark.svg')!,/A New Name/);
  assert.match(files.get('assets/generated/identity-desktop-dark.svg')!,/A New Name/);
  assert.match(files.get('assets/generated/profile-info-mobile-dark.svg')!,/Hello &lt;world&gt;/);
  assert.match(files.get('assets/generated/profile-info-mobile-dark.svg')!,/Build &amp; share/);
  assert.match(files.get('assets/generated/profile-info-desktop-dark.svg')!,/Tech and Tools/);
  assert.match(files.get('assets/generated/profile-info-desktop-dark.svg')!,/x="420"/);
  assert.match(files.get('assets/generated/profile-info-mobile-dark.svg')!,/width="350"/);
  assert.match(files.get('README.md')!,/A New Name/);
  assert.ok(!files.get('README.md')!.includes('<table'));
});
test('reject duplicate IDs and unsafe URLs',()=>{
  assert.throws(()=>validate(profile,[projects[0],projects[0]],icons),/Duplicate/);
  assert.throws(()=>validate(profile,[{...projects[0],links:{repo:'javascript:alert(1)'}}],icons),/https/);
});
test('generated assets are deterministic',()=>{
  assert.deepEqual([...outputs(profile,projects,icons).entries()],[...outputs(profile,projects,icons).entries()]);
});

test('all project tags use shared icons and keep accessible names',()=>{
  const files=outputs(profile,projects,icons);
  for(const theme of themes){
    for(const project of projects.filter(p=>p.featured)){
      const card=files.get(`assets/generated/project-${project.id}-${theme}.svg`)!;
      for(const id of project.tags){
        assert.ok(card.includes(icons[id].image!));
        assert.ok(card.includes(icons[id].label));
      }
    }
    const tools=files.get(`assets/generated/profile-info-mobile-${theme}.svg`)!;
    const repositories=files.get(`assets/generated/link-all-projects-${theme}.svg`)!;
    assert.ok(tools.includes(icons.python.image!));
    assert.ok(tools.includes(icons.github.image!));
    assert.ok(repositories.includes(icons.github.image!));
  }
  const withLinkedIn={...profile,links:profile.links.map(link=>link.icon==='linkedin'?{...link,url:'https://www.linkedin.com/in/example/'}:link)};
  assert.ok(outputs(withLinkedIn,projects,icons).get('assets/generated/link-linkedin-dark.svg')!.includes(icons.linkedin.image!));
  assert.throws(()=>validate(profile,[{...projects[0],tags:['unknown-tag']}],icons),/Unknown icon or tag ID/);
  assert.throws(()=>validate(profile,[{...projects[0],tags:['text-only']}],{...icons,'text-only':{label:'Text only'}}),/requires an SVG/);
});

test('theme pairs use matching palettes and preserve responsive assets and scene images',()=>{
  const files=outputs(profile,projects,icons), readme=files.get('README.md')!;
  for(const theme of themes){
    const colors=palette[theme];
    const card=files.get(`assets/generated/project-agent-playbook-${theme}.svg`)!;
    assert.ok(card.includes(`fill="${colors.card}"`));
    assert.ok(card.includes(`fill="${colors.tag}"`));
    assert.ok(card.includes(`fill="${colors.text}"`));
    for(const size of ['desktop','mobile']){
      const info=files.get(`assets/generated/profile-info-${size}-${theme}.svg`)!;
      assert.ok(info.includes(`fill="${colors.card}"`));
      assert.ok(info.includes(`fill="${colors.link}"`));
    }
    assert.ok(files.get(`assets/generated/link-blog-${theme}.svg`)!.includes(`fill="${colors.link}"`));
    assert.ok(readme.includes(`profile-info-desktop-${theme}.svg#gh-${theme}-mode-only"><picture>`));
    assert.ok(readme.includes(`srcset="assets/generated/profile-info-mobile-${theme}.svg"`));
  }
  for(const asset of ['hero','footer']){
    assert.equal((readme.match(new RegExp(`src="assets/${asset}\\.webp"`,'g'))??[]).length,1);
  }
  assert.match(readme,/href="assets\/footer-light.svg#gh-light-mode-only"/);
  assert.match(readme,/href="assets\/footer.webp#gh-dark-mode-only"/);
  const imageRefs=[...readme.matchAll(/(?:src|srcset)="(assets\/generated\/[^"#]+)"/g)].map(match=>match[1]);
  assert.deepEqual(new Set(imageRefs),new Set([...files.keys()].filter(path=>path.endsWith('.svg'))));
});

test('a configured URL fragment remains part of the destination',()=>{
  const url='https://example.com/blog#posts';
  const withFragment={...profile,links:[{label:'Blog',icon:'book',url}]};
  const readme=renderReadme(withFragment,projects,icons);
  assert.ok(readme.includes(`href="${url}"`));
  assert.ok(readme.includes('srcset="assets/generated/link-blog-dark.svg"'));
});
