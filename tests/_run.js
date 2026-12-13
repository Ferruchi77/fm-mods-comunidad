#!/usr/bin/env node
// V3.11 · TST-05: `npm test`. Compila el sitio estándar UNA vez (tests/_sitio.js), lo comparte con las pruebas que lo necesitan (FM_SITIO) y lanza node --test.
// Argumentos extra de `npm test -- …` (p. ej. --test-name-pattern) pasan a node --test. Devuelve su código de salida.
const fs=require('fs'),os=require('os'),p=require('path'),cp=require('child_process');
const {compilar}=require('./_sitio.js');
const base=fs.mkdtempSync(p.join(os.tmpdir(),'fm-sitio-')),r=compilar(p.join(base,'out'));
fs.writeFileSync(p.join(base,'build.json'),JSON.stringify(r));
const files=fs.readdirSync(__dirname).filter(f=>/\.test\.(js|mjs)$/.test(f)).sort().map(f=>p.join('tests',f));
const t=cp.spawnSync(process.execPath,['--test',...process.argv.slice(2),...files],{stdio:'inherit',env:{...process.env,FM_SITIO:base}});
fs.rmSync(base,{recursive:true,force:true});
process.exit(t.status===null?1:t.status);
