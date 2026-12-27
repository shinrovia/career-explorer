"""Static checks for all generated pages. No network or browser needed."""
from pathlib import Path
from lxml import html, etree
import re, urllib.parse
r=Path(__file__).resolve().parent.parent
base='https://shinrovia.github.io/career-explorer/'
expected={'careers':1000,'academic':25,'faculty':19,'subjects':11,'challenges':12,'discover':0,'stories':20}
seen=set()
links=0
for kind,count in expected.items():
    paths=list((r/kind).glob('*/index.html'))
    assert len(paths)==count,(kind,len(paths))
    for p in [r/kind/'index.html',*paths]:
        t=html.parse(str(p))
        assert len(t.xpath('//h1'))==1,p
        assert len(t.xpath('//meta[@name="description"]'))==1,p
        canonical=t.xpath('//link[@rel="canonical"]/@href')[0]
        assert canonical==base+p.parent.relative_to(r).as_posix()+'/',p
        assert canonical not in seen,p
        seen.add(canonical)
        for val in t.xpath('//*[@href]/@href | //*[@src]/@src'):
            u=urllib.parse.urlsplit(val)
            if u.scheme or u.netloc or not u.path:continue
            target=(p.parent/urllib.parse.unquote(u.path)).resolve()
            assert target.exists(),(p,val)
            if target.is_dir():assert (target/'index.html').is_file(),(p,val)
            links+=1
        if kind=='careers' and p.parent!=r/kind:
            assert t.xpath('//body/@data-career-id')==[p.parent.name]
            assert len(t.xpath('//a[@style and starts-with(@href,"../../careers/")]'))<=6,p
            assert 'job tag掲載職業。仕事内容はjob tagの職業詳細で確認する。' not in p.read_text(),p
        elif p.parent!=r/kind:
            assert len(t.xpath('//div[@class="individual-hero"]//img'))==1,p
ns={'s':'http://www.sitemaps.org/schemas/sitemap/0.9'}
locations=etree.parse(str(r/'sitemap.xml')).xpath('//s:loc/text()',namespaces=ns)
assert set(locations)==seen|{base}
assert len(locations)==1095
print('個別ページ 1,087、索引 7、sitemap 1,095 URL、内部リンク',links,'件 OK')
