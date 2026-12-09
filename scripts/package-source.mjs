import fs from 'node:fs';
import {sourceArchive} from '../server/services/source.js';
fs.mkdirSync('client/public',{recursive:true});
for(const item of ['portraits','fonts','favicon.svg'])fs.cpSync('public/'+item,'client/public/'+item,{recursive:true});
fs.mkdirSync('artifacts',{recursive:true});
fs.rmSync('public/downloads/campus-sync-source.zip',{force:true});
const bytes=sourceArchive();fs.writeFileSync('artifacts/campus-sync-source.zip',bytes);console.log(`Private coursework archive: ${bytes.length.toLocaleString()} bytes. Not published with the site.`);
