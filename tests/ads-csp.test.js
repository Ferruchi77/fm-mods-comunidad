// AdSense: la CSP no se elimina; con ADSENSE informado admite los dominios de Google y por defecto va en modo solo-aviso.
const {test}=require('node:test'),assert=require('node:assert'),fs=require('fs'),os=require('os'),p=require('path'),{execFileSync}=require('child_process');
const build=env=>{const out=fs.mkdtempSync(p.join(os.tmpdir(),'ads-'));
 execFileSync('node',['build.js'],{cwd:p.join(__dirname,'..'),stdio:'pipe',env:{...process.env,NO_STATS_FETCH:'1',SYNC_AUTHORS:'0',OUT_DIR:out,...env}});
 return {h:fs.readFileSync(p.join(out,'_headers'),'utf8'),out}};
test('sin AdSense: CSP normal, sin dominios de Google',()=>{const {h}=build({ADSENSE:''});
 assert.match(h,/^\s+Content-Security-Policy: /m);assert.doesNotMatch(h,/googlesyndication/)});
test('con AdSense: modo aviso por defecto, ads.txt y dominios de Google',()=>{const {h,out}=build({ADSENSE:'ca-pub-1234567890123456',SLOT_BAJO_TITULO:'1234567890'});
 assert.match(h,/^\s+Content-Security-Policy-Report-Only: .*pagead2\.googlesyndication\.com/m);
 assert.doesNotMatch(h,/^\s+Content-Security-Policy: .*googlesyndication/m);
 assert.match(h,/^\s+Content-Security-Policy: .*'unsafe-eval'/m,'el panel /admin/ mantiene su CSP');
 assert.match(fs.readFileSync(p.join(out,'ads.txt'),'utf8'),/pub-1234567890123456/)});
test('con AdSense y ADS_CSP=enforce: se aplica',()=>{const {h}=build({ADSENSE:'ca-pub-1234567890123456',ADS_CSP:'enforce'});
 assert.match(h,/^\s+Content-Security-Policy: .*pagead2\.googlesyndication\.com/m);assert.doesNotMatch(h,/Report-Only/)});
test('ADSENSE mal escrito se ignora',()=>{const {h,out}=build({ADSENSE:'pub-123'});
 assert.doesNotMatch(h,/googlesyndication/);assert.ok(!fs.existsSync(p.join(out,'ads.txt')))});
