#!/usr/bin/env python3
"""Generate AI art sheets from art/ai/prompts.json through an image API. Stdlib only (no pip installs).

The key is read from the environment, never from a file in the project:
  GEMINI_API_KEY   (Google AI Studio key)      OPENAI_API_KEY   (OpenAI key)

Usage (from source/):
  python3 -I tools/ai_batch.py list                              sheets, which are done, cost estimate
  python3 -I tools/ai_batch.py gemini-batch s4 t01-route1 --yes  Gemini Batch API (~50% off, results within 24 h)
  python3 -I tools/ai_batch.py gemini-poll                       check / download the last submitted batch
  python3 -I tools/ai_batch.py gemini s4 --yes                   Gemini, immediate (full price)
  python3 -I tools/ai_batch.py openai s4 --yes                   OpenAI image edit with the reference sheet, immediate
Without --yes nothing is sent: it prints what would be sent and the estimated cost.
Every request attaches the style-lock reference image (raw/s1.png) so new sheets match it.
Results land in art/ai/raw/<sheet>.png; then run tools/ai_slice.py.
Options: --model NAME  --all (every sheet not yet in raw/)  --force (redo sheets already in raw/)
"""
import sys, os, json, base64, time, urllib.request, urllib.error, argparse, uuid

AI = os.path.join(os.getcwd(), 'art', 'ai'); RAW = os.path.join(AI, 'raw')
# Prices are estimates (USD per 1K-square image, Dec 2026 web sources); check the provider's pricing page.
MODELS = {
    'gemini': ('gemini-2.5-flash-image', 0.039),       # "Nano Banana"; batch = half
    'openai': ('gpt-image-1', 0.053),                   # medium quality 1024x1024
}
G = 'https://generativelanguage.googleapis.com'
STATE = os.path.join(AI, '.batch_state.json')

ap = argparse.ArgumentParser()
ap.add_argument('cmd', choices=['list', 'gemini', 'gemini-batch', 'gemini-poll', 'openai'])
ap.add_argument('sheets', nargs='*'); ap.add_argument('--yes', action='store_true')
ap.add_argument('--all', action='store_true'); ap.add_argument('--force', action='store_true'); ap.add_argument('--model')
A = ap.parse_args()
P = {p['id']: p for p in json.load(open(os.path.join(AI, 'prompts.json')))['prompts']}
done = lambda sid: any(os.path.exists(os.path.join(RAW, sid + e)) for e in ('.png', '.jpg', '.webp'))


def pick():
    ids = [s for s in P if not done(s)] if A.all else A.sheets
    bad = [s for s in ids if s not in P]
    if bad: sys.exit(f'unknown sheet(s): {bad}. Run: python3 -I tools/ai_batch.py list')
    if not A.force:
        skip = [s for s in ids if done(s)]
        if skip: print('already in raw/ (use --force to redo):', skip)
        ids = [s for s in ids if not done(s)]
    if not ids: sys.exit('nothing to do')
    return ids


def key(name):
    k = os.environ.get(name)
    if not k: sys.exit(f'{name} is not set. Set it in your shell/environment secrets; do not paste it into chat or files.')
    return k


def http(method, url, hdr=None, body=None, raw=False):
    req = urllib.request.Request(url, data=body, method=method, headers=hdr or {})
    try:
        with urllib.request.urlopen(req, timeout=600) as r:
            data = r.read(); return (data, r.headers) if raw else json.loads(data or b'{}')
    except urllib.error.HTTPError as e:
        sys.exit(f'HTTP {e.code} from {url.split("?")[0]}: {e.read()[:800].decode(errors="replace")}')


def ref_b64(p):
    with open(os.path.join(AI, p['ref']), 'rb') as f: return base64.b64encode(f.read()).decode()


def gem_req(p):
    return {'contents': [{'parts': [{'inlineData': {'mimeType': 'image/png', 'data': ref_b64(p)}}, {'text': p['prompt']}]}],
            'generationConfig': {'responseModalities': ['IMAGE'], 'imageConfig': {'aspectRatio': '1:1'}}}


def save_parts(sid, resp):
    for c in resp.get('candidates', []):
        for part in c.get('content', {}).get('parts', []):
            d = part.get('inlineData') or part.get('inline_data')
            if d:
                ext = '.png' if 'png' in d.get('mimeType', d.get('mime_type', 'png')) else '.jpg'
                open(os.path.join(RAW, sid + ext), 'wb').write(base64.b64decode(d['data'])); print('saved', sid + ext); return True
    print('no image for', sid, json.dumps(resp)[:400]); return False


def confirm(ids, price, label):
    print(f'{label}: {len(ids)} sheet(s) {ids}\nestimated cost ~${len(ids) * price:.2f}')
    if not A.yes: sys.exit('dry run: add --yes to send (this spends money once past the free tier)')


os.makedirs(RAW, exist_ok=True)
if A.cmd == 'list':
    for s in P: print(('DONE ' if done(s) else 'todo ') + s)
    n = sum(not done(s) for s in P)
    print(f'{n} to do: Gemini batch ~${n * MODELS["gemini"][1] / 2:.2f}, Gemini ~${n * MODELS["gemini"][1]:.2f}, OpenAI ~${n * MODELS["openai"][1]:.2f}')

elif A.cmd == 'gemini':
    ids = pick(); m = A.model or MODELS['gemini'][0]; confirm(ids, MODELS['gemini'][1], m); k = key('GEMINI_API_KEY')
    for s in ids:
        r = http('POST', f'{G}/v1beta/models/{m}:generateContent', {'x-goog-api-key': k, 'Content-Type': 'application/json'}, json.dumps(gem_req(P[s])).encode())
        save_parts(s, r)

elif A.cmd == 'gemini-batch':
    ids = pick(); m = A.model or MODELS['gemini'][0]; confirm(ids, MODELS['gemini'][1] / 2, m + ' (batch)'); k = key('GEMINI_API_KEY')
    jsonl = '\n'.join(json.dumps({'key': s, 'request': gem_req(P[s])}) for s in ids).encode()
    # resumable upload of the JSONL request file
    _, h = http('POST', f'{G}/upload/v1beta/files', {'x-goog-api-key': k, 'X-Goog-Upload-Protocol': 'resumable', 'X-Goog-Upload-Command': 'start',
                'X-Goog-Upload-Header-Content-Length': str(len(jsonl)), 'X-Goog-Upload-Header-Content-Type': 'application/jsonl', 'Content-Type': 'application/json'},
                json.dumps({'file': {'display_name': 'mc-art-' + uuid.uuid4().hex[:8]}}).encode(), raw=True)
    up = h.get('X-Goog-Upload-URL') or h.get('x-goog-upload-url')
    f = http('POST', up, {'X-Goog-Upload-Offset': '0', 'X-Goog-Upload-Command': 'upload, finalize', 'Content-Length': str(len(jsonl))}, jsonl)
    fname = f['file']['name']
    b = http('POST', f'{G}/v1beta/models/{m}:batchGenerateContent', {'x-goog-api-key': k, 'Content-Type': 'application/json'},
             json.dumps({'batch': {'display_name': 'mc-art', 'input_config': {'file_name': fname}}}).encode())
    json.dump({'batch': b['name'], 'sheets': ids, 'at': time.time()}, open(STATE, 'w'))
    print('submitted', b['name'], '- run "gemini-poll" later (usually minutes, at most 24 h)')

elif A.cmd == 'gemini-poll':
    st = json.load(open(STATE)); k = key('GEMINI_API_KEY')
    b = http('GET', f'{G}/v1beta/{st["batch"]}', {'x-goog-api-key': k})
    state = (b.get('metadata') or b).get('state', '?'); print(st['batch'], state)
    if 'SUCCEEDED' in state:
        resp = (b.get('response') or b.get('metadata', {}).get('output') or {})
        rf = resp.get('responsesFile') or resp.get('responses_file')
        if rf:
            data, _ = http('GET', f'{G}/download/v1beta/{rf}:download?alt=media', {'x-goog-api-key': k}, raw=True)
            for line in data.decode().splitlines():
                if line.strip(): o = json.loads(line); save_parts(o.get('key'), o.get('response', {}))
        else:
            for i, r in enumerate(resp.get('inlinedResponses', {}).get('inlinedResponses', [])): save_parts(st['sheets'][i], r.get('response', {}))

elif A.cmd == 'openai':
    ids = pick(); m = A.model or MODELS['openai'][0]; confirm(ids, MODELS['openai'][1], m); k = key('OPENAI_API_KEY')
    for s in ids:
        p = P[s]; bd = uuid.uuid4().hex
        def fld(n, v): return f'--{bd}\r\nContent-Disposition: form-data; name="{n}"\r\n\r\n{v}\r\n'.encode()
        body = fld('model', m) + fld('prompt', p['prompt']) + fld('size', '1024x1024') + fld('quality', 'medium')
        body += (f'--{bd}\r\nContent-Disposition: form-data; name="image[]"; filename="ref.png"\r\nContent-Type: image/png\r\n\r\n').encode()
        body += open(os.path.join(AI, p['ref']), 'rb').read() + f'\r\n--{bd}--\r\n'.encode()
        r = http('POST', 'https://api.openai.com/v1/images/edits', {'Authorization': 'Bearer ' + k, 'Content-Type': 'multipart/form-data; boundary=' + bd}, body)
        open(os.path.join(RAW, s + '.png'), 'wb').write(base64.b64decode(r['data'][0]['b64_json'])); print('saved', s + '.png')
