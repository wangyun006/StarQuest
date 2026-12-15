// Collect the license files shipped with packaged dependencies and the renderer.
const fs = require('node:fs')
const path = require('node:path')
const lock = require('./package-lock.json')
const renderer = new Set(['react','react-dom','scheduler','lucide-react','motion','framer-motion','motion-dom','motion-utils','tslib','preact','electron'])
const notices = ['# Third-party notices\n\nElectron and Chromium also ship their own license files alongside the application.']
for(const [dir,pkg] of Object.entries(lock.packages)){
 if(!dir) continue
 const name=dir.split('node_modules/').at(-1)
 if(pkg.dev&&!name.startsWith('@fullcalendar/')&&!renderer.has(name))continue
 if(!fs.existsSync(dir))continue
 const names=fs.readdirSync(dir).filter(v=>/^(licen[sc]e|notice|copying)(?:$|[.-])/i.test(v))
 const content=names.map(v=>fs.readFileSync(path.join(dir,v),'utf8').trim()).join('\n\n')
 notices.push('## '+name+' '+pkg.version+' ('+(pkg.license||"see package")+')\n\n'+(content||'https://www.npmjs.com/package/'+name+'/v/'+pkg.version))
}
fs.writeFileSync('THIRD_PARTY_NOTICES.md',notices.join('\n\n'))
