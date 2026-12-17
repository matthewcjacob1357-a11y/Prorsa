import re,sys
src=open(sys.argv[1]).read(); out=sys.argv[2]
tpl=re.search(r'<x-dc>([\s\S]*)</x-dc>',src).group(1)
js=re.search(r'<script type="text/x-dc"[^>]*>([\s\S]*?)</script>',src).group(1)
rt=open(sys.argv[3]).read()
# link the logo back to the pitch site
a='<div style="display: flex; align-items: center; gap: 10px; padding: 4px 8px">'
assert tpl.count(a)==1
tpl=tpl.replace(a,'<a href="../" title="Back to the PRORSA site" style="display: flex; align-items: center; gap: 10px; padding: 4px 8px; color: #fff; text-decoration: none">',1)
tpl=tpl.replace('<div style="font-weight: 800; font-size: 19px; letter-spacing: 0.06em">PRORSA</div>\n  </div>','<div style="font-weight: 800; font-size: 19px; letter-spacing: 0.06em">PRORSA</div>\n  </a>',1)
assert '</a>' in tpl
tpl_js=tpl.replace('</script','<\\/script')
html=f'''<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>PRORSA product demo · protocol amendment workspace</title>
<meta name="description" content="Interactive demo of PRORSA: one workspace for clinical operations teams to review protocol amendments, map their impact, draft updated documents and roll them out to every trial site.">
<link rel="icon" href="../favicon.svg" type="image/svg+xml">
<meta property="og:title" content="PRORSA product demo">
<meta property="og:description" content="Click through how clinical operations teams review a protocol amendment, see its impact and roll it out to every trial site.">
<meta property="og:image" content="https://matthewcjacob1357-a11y.github.io/Prorsa/og.png">
<meta property="og:url" content="https://matthewcjacob1357-a11y.github.io/Prorsa/demo/">
<meta name="twitter:card" content="summary_large_image">
<link rel="preconnect" href="https://fonts.googleapis.com"><link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
<style>body{{margin:0;background:#F8FAFC}}</style>
</head>
<body>
<div id="app"></div>
<noscript>This demo needs JavaScript.</noscript>
<script>
{rt}
</script>
<script>
{js}
(function () {{
  var q = new URLSearchParams(location.search);
  var src = document.getElementById('tpl').textContent;
  var inst = mountDC(src, Component, document.getElementById('app'), {{ start: q.get('screen') || undefined, ctaHref: '../#interest' }});
  if (q.has('tour') && inst.__vals && inst.__vals.startTour) inst.__vals.startTour();
  document.addEventListener('keydown', function (e) {{
    var v = inst.__vals || {{}}; if (e.target && e.target.tagName === 'INPUT' && e.key !== 'Escape') return;
    if (e.key === 'Escape') {{ if (v.siteOpen) v.closeSite(); else if (v.tourOn) v.endTour(); else if (v.bellOpen) v.toggleBell(); else if (v.searchOpen) inst.setState({{ q: '' }}); }}
    else if (v.tourOn && e.key === 'ArrowRight') v.tourNext(); else if (v.tourOn && e.key === 'ArrowLeft') v.tourBack();
  }});
}})();
</script>
</body>
</html>'''
# template must exist before script runs: insert before scripts
html=html.replace('<div id="app"></div>','<div id="app"></div>\n<script type="text/plain" id="tpl">'+tpl_js+'</script>',1)
open(out,'w').write(html); print(len(html))
