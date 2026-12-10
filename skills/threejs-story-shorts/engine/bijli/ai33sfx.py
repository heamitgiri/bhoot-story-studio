"""Generate sound effects with ai33.pro (ElevenLabs SFX), cached in sfx/<name>.mp3"""
import json, os, sys, time, urllib.request
KEY = open(os.path.expanduser('~/.ai33_key')).read().strip(); API = 'https://api.ai33.pro'
ROOT = os.path.dirname(os.path.abspath(__file__))
FX = {
  'night_amb': ('Quiet Indian village at night, crickets chirping steadily, very faint distant dog bark, still air', 15, True),
  'day_amb': ('Indian village courtyard daytime ambience, birds chirping, distant cow bell, soft children voices far away, calm', 15, True),
  'dusk_amb': ('Indian village at dusk, birds settling, distant temple bell, a few crickets starting, calm wind', 15, True),
  'bulb_hum': ('Single old incandescent bulb electrical hum, low steady buzz, quiet room', 8, True),
  'power_cut': ('Electric power cut, a sharp click khat of a switch tripping then electrical hum dying out instantly, silence', 1.5, False),
  'flicker': ('Old light bulb flickering and buzzing, electrical crackle stutter, short', 1.5, False),
  'knock3': ('Three slow heavy knocks on an old wooden door, thak, thak, thak, evenly spaced, in a silent house', 3.0, False),
  'match': ('Matchstick strike and flare, then kerosene lantern wick catching fire with a soft whoosh', 2.0, False),
  'clock_tick': ('Old wall clock ticking slowly, loud mechanical tick tock in a quiet room', 6, True),
  'heartbeat': ('Two heavy slow heartbeats, deep thump, horror tension, close and muffled', 2.0, False),
  'sting': ('Soft eerie horror sting, reversed whisper and high violin screech, short', 2.5, False),
  'boom': ('Deep cinematic horror impact boom with a short metallic tail', 2.5, False),
  'drone': ('Low dark horror ambient drone, cold and uneasy, slowly building, no melody', 10, False),
  'chulha': ('Wood fire crackling in a clay stove chulha, a pot simmering, close and warm', 8, True),
  'kanche': ('Glass marbles clicking together on hard mud ground, a few clinks', 2.0, False),
  'gasp': ('Woman sharp frightened gasp inhale, single breath, close', 1.0, False),
  'lantern_flicker': ('Kerosene lantern flame fluttering softly, faint hiss and flutter, quiet', 4, True),
  'whoosh': ('Soft dark cinematic whoosh transition, airy, short', 1.2, False),
  'footsteps': ('Two people walking slowly on a dusty village lane, chappal footsteps on dirt', 5, False),
  'hit': ('Sudden horror stinger hit, dissonant orchestra slam then ringing silence', 3.0, False),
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
