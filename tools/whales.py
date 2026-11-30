# Собирает список крупных трейдеров Hyperliquid (публичный лидерборд ~40 МБ) в маленький data/whales.json,
# чтобы приложение на телефоне не качало весь лидерборд. Запускается GitHub Actions раз в 6 часов.
import json, urllib.request, time, sys
def get(url, data=None):
    req = urllib.request.Request(url, data=json.dumps(data).encode() if data else None,
                                 headers={'Content-Type': 'application/json', 'User-Agent': 'CryptoBubblesAdi'})
    with urllib.request.urlopen(req, timeout=120) as r: return json.load(r)
rows = get('https://stats-data.hyperliquid.xyz/Mainnet/leaderboard')['leaderboardRows']
print('rows', len(rows))
def perf(r, w):
    for k, v in r.get('windowPerformances', []):
        if k == w: return {'pnl': float(v.get('pnl') or 0), 'roi': float(v.get('roi') or 0), 'vlm': float(v.get('vlm') or 0)}
    return {'pnl': 0, 'roi': 0, 'vlm': 0}
cand = []
for r in rows:
    av = float(r.get('accountValue') or 0)
    if av < 300000: continue
    m, a, w = perf(r, 'month'), perf(r, 'allTime'), perf(r, 'week')
    if m['vlm'] < 1e6: continue          # кто не торговал за месяц — неинтересен
    cand.append({'a': r['ethAddress'].lower(), 'n': r.get('displayName') or '', 'av': round(av), 'pm': round(m['pnl']), 'rm': round(m['roi'], 4),
                 'pw': round(w['pnl']), 'pa': round(a['pnl']), 'ra': round(a['roi'], 4), 'vm': round(m['vlm'])})
by_pnl = sorted([c for c in cand if c['pm'] > 0], key=lambda c: -c['pm'])[:35]
by_av = sorted(cand, key=lambda c: -c['av'])[:35]
by_all = sorted([c for c in cand if c['pa'] > 0], key=lambda c: -c['pa'])[:20]
seen, out = set(), []
for grp, tag in ((by_pnl, 'pnl'), (by_av, 'big'), (by_all, 'all')):
    for c in grp:
        if c['a'] in seen: continue
        seen.add(c['a']); c['t'] = tag; out.append(c)
out = out[:70]
import os; os.makedirs('data', exist_ok=True)
json.dump({'t': int(time.time() * 1000), 'w': out}, open('data/whales.json', 'w'), separators=(',', ':'))
print('saved', len(out))
# проверка формата живых позиций на 2 кошельках (видно в логе сборки)
for c in out[:2]:
    try:
        st = get('https://api.hyperliquid.xyz/info', {'type': 'clearinghouseState', 'user': c['a']})
        print('pos', c['a'][:10], json.dumps(st.get('assetPositions', [])[:2])[:600])
        f = get('https://api.hyperliquid.xyz/info', {'type': 'userFillsByTime', 'user': c['a'], 'startTime': int(time.time()*1000) - 86400000, 'aggregateByTime': True})
        print('fills', len(f), json.dumps(f[:2])[:600])
    except Exception as e: print('err', e)
