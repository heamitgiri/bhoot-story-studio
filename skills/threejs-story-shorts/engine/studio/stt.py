"""Transcribe vo/lNN.mp3 with ai33 speech-to-text to check each line was spoken right."""
import json, os, sys, time, uuid, urllib.request
KEY = open(os.path.expanduser('~/.ai33_key')).read().strip(); API = 'https://api.ai33.pro'
ROOT = os.path.dirname(os.path.abspath(__file__)); S = json.load(open(f'{ROOT}/script.json', encoding='utf-8'))
def stt(path):
    b = uuid.uuid4().hex; body = f'--{b}\r\nContent-Disposition: form-data; name="model_id"\r\n\r\nscribe_v1\r\n'.encode()
    body += f'--{b}\r\nContent-Disposition: form-data; name="file"; filename="a.mp3"\r\nContent-Type: audio/mpeg\r\n\r\n'.encode() + open(path, 'rb').read() + f'\r\n--{b}--\r\n'.encode()
    r = json.load(urllib.request.urlopen(urllib.request.Request(API + '/v1/task/speech-to-text', body, {'xi-api-key': KEY, 'Content-Type': f'multipart/form-data; boundary={b}'})))
    tid = r['task_id']
    for _ in range(90):
        time.sleep(2); st = json.load(urllib.request.urlopen(urllib.request.Request(f'{API}/v1/task/{tid}', headers={'xi-api-key': KEY})))
        if st['status'] in ('done', 'error'): break
    md = st.get('metadata') or {}; u = md.get('json_url')
    if isinstance(u, list): u = u[0]
    if isinstance(u, dict): return u.get('text')
    if isinstance(u, str):
        j = json.load(urllib.request.urlopen(urllib.request.Request(u, headers={'User-Agent': 'Mozilla/5.0'}))); j = j[0] if isinstance(j, list) else j; return j.get('text')
    return str(st)[:300]
for n, L in enumerate(S['lines']):
    if L['voice'] == 'sil' or (sys.argv[1:] and str(n) not in sys.argv[1:]): continue
    print(n, L['voice'], '|', L['hi'], '=>', stt(f'{ROOT}/vo/l{n:02d}.mp3'), flush=True)
