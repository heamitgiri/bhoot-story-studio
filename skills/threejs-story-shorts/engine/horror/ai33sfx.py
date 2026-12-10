"""Generate sound effects with ai33.pro (ElevenLabs SFX), cached in sfx/<name>.mp3"""
import json, os, sys, time, urllib.request
KEY = open(os.path.expanduser('~/.ai33_key')).read().strip(); API = 'https://api.ai33.pro'
ROOT = os.path.dirname(os.path.abspath(__file__))
FX = {
  'wedding_amb': ('Indian village wedding at night, festive crowd chatter and laughter, distant dhol drum beat and shehnai melody, joyful', 15, True),
  'dhol': ('Energetic Indian dhol drum rhythm at a wedding, punjabi bhangra beat, loud and festive', 10, True),
  'shutter': ('DSLR camera shutter click with a flash firing, single photo, crisp', 1.5, False),
  'focus_beep': ('Digital camera autofocus double beep, small and electronic', 1, False),
  'fire': ('Small wood fire crackling in a havan fire pit, warm close crackles', 8, True),
  'drone': ('Low dark horror ambient drone, cold and uneasy, slowly building, no melody', 10, False),
  'sting': ('Soft eerie horror sting, reversed whisper and high violin screech, short', 2.5, False),
  'flicker': ('String lights flickering and buzzing electrically, short power dip and crackle', 1.5, False),
  'heartbeat': ('Two heavy slow heartbeats, deep thump, horror tension, close and muffled', 2.0, False),
  'boom': ('Deep cinematic horror impact boom with a short metallic tail', 2.5, False),
  'gasp': ('Man sharp frightened gasp inhale, single breath, close', 1.0, False),
  'zoom_whoosh': ('Fast digital zoom whoosh, short swoosh with subtle tension', 1.2, False),
}
def req(url, data=None, headers={}):
    h = {'xi-api-key': KEY, **headers}; return json.load(urllib.request.urlopen(urllib.request.Request(url, data, h)))
for name, (text, dur, loop) in FX.items():
    out = f'{ROOT}/sfx/{name}.mp3'
    if os.path.exists(out): continue
    body = json.dumps({'text': text, 'duration_seconds': dur, 'prompt_influence': 0.45, 'loop': loop, 'model_id': 'eleven_text_to_sound_v3'}).encode()
    tid = req(API + '/v1/task/sound-effect', body, {'Content-Type': 'application/json'})['task_id']
    for _ in range(120):
        time.sleep(2); st = req(f'{API}/v1/task/{tid}')
        if st['status'] in ('done', 'error'): break
    if st['status'] != 'done': print('FAIL', name, st.get('error_message')); continue
    md = st['metadata']; url = md.get('output_uri') or md.get('audio_url')
    open(out, 'wb').write(urllib.request.urlopen(urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})).read())
    print('got', name, st.get('credit_cost'))
