import fs from 'node:fs/promises';import path from 'node:path';import {createHash} from 'node:crypto';
const root=process.cwd(),check=process.argv.includes('--check');
const outIdx=process.argv.indexOf('--out');
const outRoot=outIdx!==-1&&process.argv[outIdx+1]?path.resolve(process.argv[outIdx+1]):root;
const manifest=JSON.parse(await fs.readFile(path.join(root,'theme-collection/manifest.json'),'utf8'));
const css=[],registry=[];
for(const item of manifest){
 const dir=path.join(root,'theme-collection/themes',item.id),theme=JSON.parse(await fs.readFile(path.join(dir,'theme.json'),'utf8'));
 const outputs={};
 for(const [kind,filename] of Object.entries(theme.assets)){
  const bytes=await fs.readFile(path.join(dir,filename));const hash=createHash('sha256').update(bytes).digest('hex').slice(0,12);const ext=path.extname(filename);const generatedName=`${kind}.${hash}${ext}`;const outDir=path.join(outRoot,'public/themes',item.id);await fs.mkdir(outDir,{recursive:true});await write(path.join(outDir,generatedName),bytes);outputs[kind]=`/themes/${item.id}/${generatedName}`;
 }
 const tokens={...theme.tokens,'--cc-hero-image':`url("${outputs.hero}")`,'--cc-chat-wallpaper':`url("${outputs.wallpaper}")`};
 css.push(`[data-theme="${item.id}"] {\n${Object.entries(tokens).map(([k,v])=>`  ${k}: ${v};`).join('\n')}\n}`);
 registry.push({...item,assets:outputs,effect:theme.effect});
}
await fs.mkdir(path.join(outRoot,'src/themes/generated'),{recursive:true});
await write(path.join(outRoot,'src/themes/generated/themes.css'),`${css.join('\n\n')}\n`);
await write(path.join(outRoot,'src/themes/generated/manifest.json'),`${JSON.stringify(registry,null,2)}\n`);
async function write(file,content){if(check){let prior;try{prior=await fs.readFile(file)}catch{}if(!prior||!prior.equals(Buffer.isBuffer(content)?content:Buffer.from(content))){throw new Error(`Generated file is stale: ${path.relative(root,file)}. Run npm run generate.`)}}else await fs.writeFile(file,content)}
console.log(check?'Generated theme CSS, manifest, and hashed assets are current.':'Generated theme CSS, manifest copy, and hashed public assets.');
