import urllib.request, json
U = [l.strip() for l in open('tools/probe_urls.txt') if l.strip()]
for u in U:
    try:
        r = urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0', 'Accept': 'application/json'}), timeout=30)
        b = r.read().decode('utf8', 'replace')
        try:
            j = json.loads(b); info = ''
            def cnt(x):
                if isinstance(x, list): return 'list%d' % len(x)
                if isinstance(x, dict): return '{' + ','.join(k + ':' + cnt(v) for k, v in list(x.items())[:12]) + '}'
                return type(x).__name__
            info = cnt(j)
        except Exception: info = ''
        print('OK', r.status, len(b), u, info[:300]); print('   ', b[:450].replace('\n', ' '))
    except urllib.error.HTTPError as e: print('ERR', e.code, u, e.read()[:200])
    except Exception as e: print('ERR', u, e)
