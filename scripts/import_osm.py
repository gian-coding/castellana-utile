#!/usr/bin/env python3
"""Build the offline quiz map from OSM API XML tiles and relation 40791/full.
Usage: python3 scripts/import_osm.py RAW_DIRECTORY [--date YYYY-MM-DD]
Raw files: boundary-full.xml and tile-*.xml. The website never calls OSM APIs.
The set covers named highway ways in this snapshot, not the official street register.
"""
import argparse,json,math,unicodedata,xml.etree.ElementTree as ET
from pathlib import Path
P=argparse.ArgumentParser(description=__doc__);P.add_argument('raw',type=Path);P.add_argument('--date',default='2026-12-01');args=P.parse_args()
nodes={};ways={};relation=None
for file in [args.raw/'boundary-full.xml',*sorted(args.raw.glob('tile-*.xml'))]:
 root=ET.parse(file).getroot()
 for e in root.findall('node'):nodes[e.get('id')]=(float(e.get('lon')),float(e.get('lat')))
 for e in root.findall('way'):ways[e.get('id')]=([n.get('ref') for n in e.findall('nd')],{t.get('k'):t.get('v') for t in e.findall('tag')})
 for e in root.findall('relation'):
  if e.get('id')=='40791':relation=e
assert relation is not None,'Municipal boundary missing'
pieces=[ways[m.get('ref')][0][:] for m in relation.findall('member') if m.get('type')=='way' and m.get('role')=='outer']
rings=[]
while pieces:
 ring=pieces.pop()
 while ring[0]!=ring[-1]:
  for i,p in enumerate(pieces):
   if p[0]==ring[-1]:ring+=p[1:];pieces.pop(i);break
   if p[-1]==ring[-1]:ring+=list(reversed(p))[1:];pieces.pop(i);break
  else:raise ValueError('Boundary ring is not closed')
 rings.append([nodes[n] for n in ring])
def contains(p):
 x,y=p;inside=False
 for ring in rings:
  for a,b in zip(ring,ring[1:]):
   if (a[1]>y)!=(b[1]>y) and x<(b[0]-a[0])*(y-a[1])/(b[1]-a[1])+a[0]:inside=not inside
 return inside
inside={k:contains(v) for k,v in nodes.items() if 17.116<=v[0]<=17.259 and 40.799<=v[1]<=40.925}
def project(p):return [round((p[0]-17.167)*111320*math.cos(math.radians(40.883)),1),round(-(p[1]-40.883)*111320,1)]
def simplify(p,tol=1):
 if len(p)<3:return p
 a,b=p[0],p[-1];dx,dy=b[0]-a[0],b[1]-a[1];length=dx*dx+dy*dy;best,index=0,0
 for i,c in enumerate(p[1:-1],1):
  t=max(0,min(1,((c[0]-a[0])*dx+(c[1]-a[1])*dy)/length)) if length else 0
  d=(c[0]-a[0]-t*dx)**2+(c[1]-a[1]-t*dy)**2
  if d>best:best,index=d,i
 if best>tol*tol:return simplify(p[:index+1],tol)[:-1]+simplify(p[index:],tol)
 return [a,b]
def key(name):return ' '.join(unicodedata.normalize('NFD',name).casefold().split())
streets={};roads=[];buildings=[];parks=[];rail=[];landmarks=[]
for osm_id,(refs,tags) in ways.items():
 if not any(inside.get(r,False) for r in refs):continue
 pts=[project(nodes[r]) for r in refs if r in nodes]
 if len(pts)<2:continue
 pts=simplify(pts,.7)
 if tags.get('highway'):
  roads.append({'points':pts,'kind':tags['highway']})
  if tags.get('name') and tags.get('area')!='yes' and tags['highway'] not in ('construction','proposed'):
   name=tags['name'];s=streets.setdefault(key(name),{'id':'osm-'+osm_id,'name':name,'aliases':[],'lines':[],'osmWayIds':[]})
   s['lines'].append(pts);s['osmWayIds'].append(int(osm_id))
   for k in ('alt_name','short_name','official_name'):
    s['aliases']+= [n.strip() for n in tags.get(k,'').split(';') if n.strip()]
 if tags.get('building') and pts[0]==pts[-1]:buildings.append(pts)
 if tags.get('leisure') in ('park','garden') or tags.get('landuse') in ('recreation_ground','forest'):parks.append(pts)
 if tags.get('railway')=='rail':rail.append(pts)
 kind=tags.get('amenity')
 if kind in ('townhall','place_of_worship') or tags.get('name','').startswith('Villa Comunale'):
  if kind=='townhall':name='Municipio'
  else:name=tags.get('name')
  if name:
   unique=pts[:-1] if pts[0]==pts[-1] else pts
   point=[round(sum(p[i] for p in unique)/len(unique),1) for i in (0,1)]
   if not any(l['name']==name for l in landmarks):landmarks.append({'name':name,'point':point,'kind':'townhall' if kind=='townhall' else 'church' if kind=='place_of_worship' else 'park','osmId':'way/'+osm_id})
for s in streets.values():
 pts=[p for l in s['lines'] for p in l];s['scope']='urbano' if min(math.hypot(*p) for p in pts)<1800 else 'agro';s['aliases']=sorted(set(s['aliases']))
value={'version':1,'checkedAt':args.date,'source':'OpenStreetMap contributors','sourceUrl':'https://www.openstreetmap.org/relation/40791','license':'ODbL 1.0','licenseUrl':'https://opendatacommons.org/licenses/odbl/1-0/','boundaryRelation':40791,'coverage':'Tutti i nomi presenti sulle way highway del territorio comunale recuperate da OpenStreetMap. Non equivale allo stradario ufficiale; nomi mancanti o varianti possono richiedere correzioni.','projection':{'origin':[17.167,40.883],'units':'metres','north':'negative y'},'streets':sorted(streets.values(),key=lambda s:s['name']),'roads':roads,'buildings':buildings,'parks':parks,'rail':rail,'boundary':[[project(p) for p in ring] for ring in rings],'landmarks':landmarks}
destination=Path(__file__).resolve().parents[1]/'data/streets.json';destination.write_text(json.dumps(value,ensure_ascii=False,separators=(',',':'))+'\n')
print(json.dumps({'streets':len(streets),'roads':len(roads),'buildings':len(buildings),'landmarks':landmarks,'bytes':destination.stat().st_size},ensure_ascii=False,indent=2))
