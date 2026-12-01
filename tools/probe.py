# Проверка публичных API бирж (запускается вручную в GitHub Actions)
import urllib.request, json, sys
U = [l.strip() for l in open('tools/probe_urls.txt') if l.strip() and not l.startswith('#')]
for u in U:
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}), timeout=25)
        b = r.read().decode('utf8', 'replace'); print('OK', r.status, len(b), u); print('   ', b[:700].replace('\n', ' '))
    except urllib.error.HTTPError as e:
        print('ERR', e.code, u, e.read()[:200])
    except Exception as e:
        print('ERR', u, e)
