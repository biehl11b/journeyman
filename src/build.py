"""Bundles the app into one file: dist/index.html (for the web, and for the
iPhone/Android apps later). Adds a strict security policy that only lets the
page talk to TradeStart's Supabase project and load Google Fonts."""
import hashlib, base64, os, sys
here = os.path.dirname(os.path.abspath(__file__))
rd = lambda f: open(os.path.join(here, f)).read()
css = rd('base.css') + rd('extra.css')
core = rd('core.js')
url = 'https://lkephslogarnrmfkkiry.supabase.co'
FONTS = 'https://fonts.googleapis.com/css2?family=Archivo:wght@400;500;600;700&family=Barlow+Condensed:wght@600;700&family=IBM+Plex+Mono:wght@500&display=swap'
test = '--test' in sys.argv   # test build: no CSP so it can talk to the local stand-in
native = '--native' in sys.argv   # phone app build: fonts and Capacitor bundled inside the app
def page(js, shell, title, name, extra_meta=''):
    h = base64.b64encode(hashlib.sha256(js.encode()).digest()).decode()
    csp = ("default-src 'none'; script-src 'sha256-%s'; style-src 'unsafe-inline' https://fonts.googleapis.com; "
           "font-src https://fonts.gstatic.com; img-src data:; connect-src %s; base-uri 'none'; form-action 'none'; object-src 'none'") % (h, url)
    if native:
        csp = ("default-src 'self'; script-src 'self' 'sha256-%s'; style-src 'self' 'unsafe-inline'; "
               "font-src 'self' data:; img-src 'self' data:; connect-src %s; base-uri 'none'; form-action 'none'; object-src 'none'") % (h, url)
    head = ('<!doctype html>\n<html lang="en">\n<head>\n<meta charset="utf-8">\n'
            '<meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">\n'
            + ('' if test else '<meta http-equiv="Content-Security-Policy" content="%s">\n' % csp) + extra_meta +
            '<meta name="referrer" content="no-referrer">\n<title>%s</title>\n' % title
            + (('<meta name="format-detection" content="telephone=no">\n<link rel="stylesheet" href="vendor/fonts/fonts.css">\n<script src="vendor/capacitor.js"></script>\n') if native else
            '<link rel="preconnect" href="https://fonts.googleapis.com">\n<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>\n'
            '<link rel="stylesheet" href="' + FONTS + '">\n') +
            '<style>body{margin:0}[hidden]{display:none!important}img{max-width:100%}' + css + '</style>\n</head>\n<body>\n')
    out = head + shell + '<script>' + js + '</script>\n</body>\n</html>\n'
    os.makedirs(os.path.join(here, 'dist'), exist_ok=True)
    fn = name.replace('.html', '-test.html') if test else name.replace('.html', '-native.html') if native else name
    open(os.path.join(here, 'dist', fn), 'w').write(out)
    print('built dist/' + fn, len(out), 'bytes')

# noindex while in testing; remove at launch
page(core + rd('app.js'), rd('shell.html'), 'TradeStart', 'index.html', '<meta name="robots" content="noindex,nofollow">\n')
if not native: page(core + rd('admin.js'), rd('admin_shell.html'), 'TradeStart Admin', 'admin.html', '<meta name="robots" content="noindex,nofollow">\n')
