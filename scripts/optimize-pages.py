"""Idempotent SEO and image enhancements after page generation."""
from pathlib import Path
import re,json,html
from lxml import html as lh
root=Path(__file__).resolve().parent.parent
base='https://shinrovia.github.io/career-explorer/'
for p in root.rglob('*.html'):
 s=p.read_text(); t=lh.fromstring(s); canon=t.xpath('//link[@rel="canonical"]/@href')
 if not canon: continue
 extras=[]
 for name,value in [('og:site_name','SHINROVIA'),('og:locale','ja_JP')]:
  if not t.xpath(f'//meta[@property="{name}"]'): extras.append(f'<meta property="{name}" content="{value}">')
 for name,value in [('twitter:card','summary_large_image'),('robots','index,follow,max-image-preview:large')]:
  if not t.xpath(f'//meta[@name="{name}"]'): extras.append(f'<meta name="{name}" content="{value}">')
 if p==root/'index.html' and not t.xpath('//script[@type="application/ld+json"]'):
  extras.append('<script type="application/ld+json">'+json.dumps({'@context':'https://schema.org','@type':'WebSite','name':'SHINROVIA','url':base,'inLanguage':'ja'},ensure_ascii=False)+'</script>')
 if not t.xpath('//link[@rel="preconnect"]') and (p==root/'index.html' or 'noricp3.github.io' in s): extras.append('<link rel="preconnect" href="https://noricp3.github.io">')
 s=s.replace('</head>',''.join(extras)+'</head>',1)
 def img(m):
  a=m.group(); hero='decoding="async"' in a and 'width="900"' in a and 'loading=' not in a and 'individual-hero' in s
  if hero and 'fetchpriority=' not in a: a=a[:-1]+' fetchpriority="high">'
  elif 'loading=' not in a and ('/entry.webp' in a or ('width="900"' in a and not hero)): a=a[:-1]+' loading="lazy">'
  if 'decoding=' not in a: a=a[:-1]+' decoding="async">'
  return a
 s=re.sub(r'<img\b[^>]*>',img,s)
 p.write_text(s)
