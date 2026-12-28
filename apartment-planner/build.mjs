import {mkdir,readFile,writeFile} from 'node:fs/promises';
import {build} from 'esbuild';

const [result,page,style,license] = await Promise.all([
  build({entryPoints:['src/app.js'],bundle:true,format:'iife',minify:true,write:false,legalComments:'inline'}),
  readFile('src/page.html','utf8'),
  readFile('src/style.css','utf8'),
  readFile('node_modules/three/LICENSE','utf8'),
]);
const bundle=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const output=page.replace('/* STYLES */',()=>style).replace('/* BUNDLE */',()=>bundle);
const destination=new URL('../dist/apartment/',import.meta.url);
await mkdir(destination,{recursive:true});
const withLicense=output.replace('</head>',`<!-- Three.js license\n${license}-->\n</head>`);
await writeFile(new URL('index.html',destination),withLicense.replace(/[ \t]+$/gm,''));
