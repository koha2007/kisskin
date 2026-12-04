import sharp from 'sharp'
import { existsSync, readFileSync } from 'node:fs'
import { resolve } from 'node:path'
const ROOT='/workspaces/kisskin'
for (const f of ['.env','.env.local','.dev.vars']) { const p=resolve(ROOT,f); if (existsSync(p)) for (const l of readFileSync(p,'utf8').split('\n')) { const m=l.match(/^\s*([A-Z0-9_]+)\s*=\s*"?([^"\n]*)"?/); if (m&&!process.env[m[1]]) process.env[m[1]]=m[2] } }
const KEY=process.env.OPENAI_API_KEY!
const base='Casual front-facing smartphone selfie of a fictional ordinary person (not a celebrity, not a model), natural indoor window light, plain light wall behind, head and shoulders, neutral relaxed expression, no makeup or very minimal, realistic skin texture with pores, slight phone-camera softness. No text.'
const P:Record<string,string>={
 'west-f':'White European woman, about 32 years old, light brown wavy shoulder-length hair, green-grey eyes, a few freckles, plain grey t-shirt.',
 'black-m':'Black African-American man, about 24 years old, short twists hairstyle, warm dark brown skin, slight beard stubble, navy hoodie.',
 'sea-f':'Filipino woman, about 22 years old, long straight black hair, tan skin, round face, simple white tee.',
}
await Promise.all(Object.entries(P).map(async([id,d])=>{
 const out=resolve(ROOT,`tmp-character-samples/selfies/${id}.webp`); if (existsSync(out)) return
 const res=await fetch('https://api.openai.com/v1/images/generations',{method:'POST',headers:{Authorization:`Bearer ${KEY}`,'Content-Type':'application/json'},body:JSON.stringify({model:'gpt-image-2',prompt:`${base} ${d}`,size:'1024x1536',quality:'medium',n:1})})
 const t=await res.text(); if(!res.ok){console.log('FAIL',id,res.status,t.slice(0,200));return}
 await sharp(Buffer.from(JSON.parse(t).data[0].b64_json,'base64')).resize(640).webp({quality:88}).toFile(out); console.log('ok',id)
}))
