import os
import time
import random
import shutil
from flask import Flask, send_from_directory, Response, request, jsonify
from flask_socketio import SocketIO, emit
from flask_cors import CORS
from mutagen import File

app = Flask(__name__)
app.config['SECRET_KEY'] = 'super-secret-music-key'
CORS(app, resources={r"/*": {"origins": "*"}})
socketio = SocketIO(app, cors_allowed_origins="*", async_mode='threading')

MUSIC_DIR = os.path.join(os.path.dirname(__file__), 'music')
ALLOWED_EXTENSIONS = ('.mp3', '.flac', '.m4a', '.wav', '.ogg', '.aac')

UPLOAD_STATUS = 'true'

app_state = {
    'available_tracks': [],
    'current_track': None,
    'track_duration': 0,
    'track_start_time': 0,
    'voting_options': [], 
    'votes': {},
    'effects': {'bass': False, 'eightD': False, 'eq': 'normal', 'speed': 1.0, 'reverb': False},
    'volume': 1.0,
    'blind_mode': False,
    'theme': 'auto' 
}

def get_full_state():
    elapsed = time.time() - app_state['track_start_time']
    remaining = max(0, app_state['track_duration'] - elapsed)
    return {
        'current_track': app_state['current_track'],
        'duration': app_state['track_duration'],
        'elapsed_time': elapsed,
        'remaining_time': remaining,
        'vote_remaining_time': remaining,
        'voting_options': app_state['voting_options'],
        'votes': app_state['votes'],
        'effects': app_state.get('effects', {}),
        'volume': app_state.get('volume', 1.0),
        'blind_mode': app_state.get('blind_mode', False),
        'theme': app_state.get('theme', 'auto')
    }

def scan_music_folder():
    if not os.path.exists(MUSIC_DIR):
        os.makedirs(MUSIC_DIR)
    tracks = []
    for filename in os.listdir(MUSIC_DIR):
        clean_filename = filename.replace('\n', '').replace('\r', '').strip()
        if clean_filename != filename:
            old_path = os.path.join(MUSIC_DIR, filename)
            new_path = os.path.join(MUSIC_DIR, clean_filename)
            try:
                os.rename(old_path, new_path)
                filename = clean_filename
            except Exception:
                pass
        
        if filename.lower().endswith(ALLOWED_EXTENSIONS):
            tracks.append(filename)
    return tracks

def get_track_metadata(filename):
    filepath = os.path.join(MUSIC_DIR, filename)
    name = os.path.splitext(filename)[0]
    artist = "Unknown Artist"
    
    try:
        audio = File(filepath)
        if audio and audio.tags:
            if 'title' in audio.tags: name = audio.tags['title'][0]
            elif 'TIT2' in audio.tags: name = audio.tags['TIT2'].text[0]
            elif '\xa9nam' in audio.tags: name = audio.tags['\xa9nam'][0]
            
            if 'artist' in audio.tags: artist = audio.tags['artist'][0]
            elif 'TPE1' in audio.tags: artist = audio.tags['TPE1'].text[0]
            elif '\xa9ART' in audio.tags: artist = audio.tags['\xa9ART'][0]
    except Exception:
        pass
        
    return {'filename': filename, 'name': name, 'artist': artist}
    
PENDING_MUSIC_DIR = os.path.join(os.path.dirname(__file__), 'pending_music')
if not os.path.exists(PENDING_MUSIC_DIR):
    os.makedirs(PENDING_MUSIC_DIR)

ADMIN_PASSWORD = "admin"

def check_admin():
    token = request.headers.get('X-Admin-Key') or request.args.get('token')
    return token == ADMIN_PASSWORD

@app.route('/admin/pending', methods=['GET'])
def get_pending():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    
    tracks = []
    for filename in os.listdir(PENDING_MUSIC_DIR):
        if filename.lower().endswith(ALLOWED_EXTENSIONS):
            tracks.append({"filename": filename})
    return jsonify(tracks)

@app.route('/admin/approve', methods=['POST'])
def approve_track():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    
    filename = request.json.get('filename')
    old_path = os.path.join(PENDING_MUSIC_DIR, filename)
    new_path = os.path.join(MUSIC_DIR, filename)
    
    if os.path.exists(old_path):
        os.rename(old_path, new_path) 
        app_state['available_tracks'] = scan_music_folder() 
        return jsonify({"success": True})
    return jsonify({"error": "File not found"}), 404

@app.route('/admin/reject', methods=['POST'])
def reject_track():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    
    filename = request.json.get('filename')
    path = os.path.join(PENDING_MUSIC_DIR, filename)
    
    if os.path.exists(path):
        os.remove(path) 
        return jsonify({"success": True})
    return jsonify({"error": "File not found"}), 404

@app.route('/pending_music/<path:filename>')
def serve_pending_music(filename):
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    return send_from_directory(PENDING_MUSIC_DIR, filename)

@app.route('/cover/<path:filename>')
def serve_cover(filename):
    try:
        filepath = os.path.join(MUSIC_DIR, filename)
        audio = File(filepath)
        if audio is None: return "", 404
        
        if hasattr(audio, 'pictures') and audio.pictures:
            return Response(audio.pictures[0].data, mimetype=audio.pictures[0].mime)
        elif hasattr(audio, 'tags') and audio.tags:
            for tag in audio.tags.values():
                if tag.__class__.__name__ == 'APIC':
                    return Response(tag.data, mimetype=tag.mime)
        elif audio.tags and 'covr' in audio.tags:
            covr = audio.tags['covr'][0]
            mime = 'image/jpeg' if covr.imageformat == 13 else 'image/png'
            return Response(covr, mimetype=mime)
    except Exception:
        pass
    return "", 404

def get_track_duration(filename):
    try:
        audio = File(os.path.join(MUSIC_DIR, filename))
        if audio and audio.info:
            duration = audio.info.length
            return duration if duration >= 10 else 60
    except Exception:
        pass
    return 60

def generate_voting_options(exclude_track=None):
    tracks = app_state['available_tracks'].copy()
    if exclude_track in tracks: tracks.remove(exclude_track)
    
    num_options = min(random.choice([3, 4]), len(tracks))
    options = random.sample(tracks, num_options)
    app_state['voting_options'] = [get_track_metadata(t) for t in options]
    app_state['votes'] = {t: 0 for t in options}

def start_new_track(track_filename=None):
    if not app_state['available_tracks']: return False
    if not track_filename or track_filename not in app_state['available_tracks']:
        track_filename = random.choice(app_state['available_tracks'])

    app_state['current_track'] = get_track_metadata(track_filename)
    app_state['track_duration'] = get_track_duration(track_filename)
    app_state['track_start_time'] = time.time()
    
    generate_voting_options(exclude_track=track_filename)
    socketio.emit('track_changed', get_full_state())
    return True

def background_playback_loop():
    app_state['available_tracks'] = scan_music_folder()
    if app_state['available_tracks']: start_new_track()

    while True:
        socketio.sleep(1)
        if not app_state['current_track']: continue
        
        elapsed = time.time() - app_state['track_start_time']
        remaining = app_state['track_duration'] - elapsed
        socketio.emit('time_tick', {'remaining_time': max(0, remaining), 'elapsed_time': elapsed})

        if remaining <= 0:
            votes = app_state['votes']
            if votes:
                max_votes = max(votes.values())
                winners = [track for track, count in votes.items() if count == max_votes]
                next_track = random.choice(winners) if winners else None
            else: next_track = None
            
            app_state['available_tracks'] = scan_music_folder()
            start_new_track(next_track)

@app.route('/music/<path:filename>')
def serve_music(filename): return send_from_directory(MUSIC_DIR, filename)

@app.route('/upload', methods=['POST'])
def upload_track():
    if UPLOAD_STATUS.lower() != 'true':
        return {"error": "Uploads disabled"}, 403

    if 'file' not in request.files:
        return {"error": "No file provided"}, 400
        
    file = request.files['file']
    if file and file.filename.lower().endswith(ALLOWED_EXTENSIONS):
        clean_filename = file.filename.replace('\n', '').replace('\r', '').strip()
        filepath = os.path.join(PENDING_MUSIC_DIR, clean_filename)
        file.save(filepath)
        
        return {"success": True, "message": "Uploaded for moderation"}, 200
        
    return {"error": "Invalid file extension"}, 400

@socketio.on('connect')
def handle_connect(): emit('sync_state', get_full_state())

@socketio.on('vote')
def handle_vote(data):
    filename = data.get('filename')
    if filename in app_state['votes']:
        app_state['votes'][filename] += 1
        socketio.emit('votes_updated', app_state['votes'])


@app.route('/admin/skip', methods=['POST'])
def force_skip():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    app_state['track_start_time'] = 0 
    return jsonify({"success": True, "message": "Track skipped"})

@app.route('/admin/set_voting', methods=['POST'])
def manual_voting():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    
    tracks = request.json.get('tracks', [])
    if not tracks:
        return jsonify({"error": "No tracks provided"}), 400
        
    app_state['voting_options'] = [get_track_metadata(t) for t in tracks]
    app_state['votes'] = {t: 0 for t in tracks}
    
    socketio.emit('track_changed', get_full_state()) 
    return jsonify({"success": True})

@app.route('/admin/effects', methods=['POST'])
def toggle_effects():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    
    effects = request.json.get('effects', {})
    app_state['effects'].update(effects)
    
    socketio.emit('effects_changed', app_state['effects'])
    return jsonify({"success": True, "effects": app_state['effects']})
    
@app.route('/admin/all_tracks', methods=['GET'])
def get_all_tracks():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    return jsonify([{"filename": t} for t in app_state['available_tracks']])

@app.route('/admin/inject_vote', methods=['POST'])
def inject_vote():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    filename = request.json.get('filename')
    amount = request.json.get('amount', 1)
    if filename in app_state['votes']:
        app_state['votes'][filename] += amount
        socketio.emit('votes_updated', app_state['votes'])
    return jsonify({"success": True})

@app.route('/admin/system_state', methods=['POST'])
def update_system_state():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    data = request.json
    if 'volume' in data: app_state['volume'] = data['volume']
    if 'blind_mode' in data: app_state['blind_mode'] = data['blind_mode']
    if 'theme' in data: app_state['theme'] = data['theme']
    
    socketio.emit('sync_state', get_full_state())
    return jsonify({"success": True})

@app.route('/admin/trigger_vfx', methods=['POST'])
def trigger_vfx():
    if not check_admin(): return jsonify({"error": "Unauthorized"}), 401
    vfx_type = request.json.get('type')
    socketio.emit('vfx_event', {'type': vfx_type})
    return jsonify({"success": True})

if __name__ == '__main__':
    socketio.start_background_task(background_playback_loop)
    socketio.run(app, host='0.0.0.0', port=5000)
