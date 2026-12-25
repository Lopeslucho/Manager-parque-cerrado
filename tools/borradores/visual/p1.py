import re
p='src/render/world/materials.ts'; s=open(p).read()
s=s.replace("uNight: { value: 0 }, uMirror:","uNight: { value: 0 }, uCiudad: { value: 0 }, uMirror:",1)
x="uCiudad: { value: st.glow > 0.75 ? 1 : 0 }"; assert x in s
s=s.replace(x,"uCiudad: S.uCiudad!")
m=re.search(r"export (?:function|const) groundMaterial[^\n]*\{\n",s); assert m,'gm'
s=s[:m.end()]+"  S.uCiudad!.value = st.glow > 0.75 ? Math.min(1.3, st.glow) : 0;\n"+s[m.end():]
a=".13; } } diffuseColor.rgb = col; }"
assert s.count(a)==1
s=s.replace(a,".13; } } gE += col * vec3(1., .74, .50) * uNight * uCiudad * .011; diffuseColor.rgb = col; }")
open(p,'w').write(s)
p='src/render/world/arch.ts'; s=open(p).read()
s=s.replace("lit: 11 } as const","lit: 11, roof: 12 } as const")
b="      if (k == 0 || k == 11) { c *= .9 + .14 * dirt; }"; assert b in s
s=s.replace(b,"""      if (k == 12) { vec2 q = vWp.xz, j = abs(fract(q / vec2(2.4, 9.)) - .5), f = max(fwidth(q) / vec2(2.4, 9.), vec2(.001)); vec3 n1 = nz(q / 31.), n2 = nz(q / 5.3); float lod = 1. - smoothstep(.12, .5, max(f.x, f.y)); // techo plano: paños de membrana, manchas de agua y remiendos
        c *= .66 + .34 * n1.r + .2 * (n2.g - .5); c *= 1. - .2 * lod * max(smoothstep(.488 - f.x, .488 + f.x, j.x), smoothstep(.494 - f.y, .494 + f.y, j.y)); c = mix(c, c * vec3(.62, .60, .57), smoothstep(.52, .74, nz(q / 13.).b)); c *= .94 + .12 * hs2(floor(q / vec2(2.4, 9.))); me = 0.; }
"""+b)
a="if (k == 11) gE = vC * vM.z * mix(.34, .8, uNight) / uExpo; }`"; assert a in s
s=s.replace(a,"if (k == 11) gE = vC * vM.z * mix(.34, .8, uNight) / uExpo; else gE += c * vec3(1., .74, .50) * uNight * uCiudad * (.009 + .005 * max(0., vUp)); }`")
assert "uniform float uEmis;" in s
s=s.replace("uniform float uEmis;","uniform float uEmis, uCiudad;",1)
open(p,'w').write(s)
p='src/render/world/city.ts'; s=open(p).read()
a="(sd < 0.5 ? '#a19d94' : '#c0bbb0') : rc, 0.9);"; assert a in s
s=s.replace(a,"['#a19d94', '#b5afa3', '#8f9293', '#a88f7d'][Math.floor(sd * 4)]! : rc, 0.9, 0, 0, flat ? K.roof : K.plain);")
a="const m = 1 + Math.floor(R() * 3); for (let q = 0; q < m; q++) { O.set(cx + (R() - 0.5) * Math.sqrt(area) * 0.45, top, cz + (R() - 0.5) * Math.sqrt(area) * 0.45);"; assert a in s
s=s.replace(a,"const m = Math.min(14, 1 + Math.floor(R() * 3 + area / 550)); for (let q = 0; q < m; q++) { O.set(cx + (R() - 0.5) * Math.sqrt(area) * 0.6, top, cz + (R() - 0.5) * Math.sqrt(area) * 0.6); if (!dentro(r, O.x, O.z)) continue;")
open(p,'w').write(s)
