"""Local stand-in for Supabase, for testing only.

Serves the app and answers the same /auth/v1 and /rest/v1 requests the app
makes, running every data request against the real local Postgres database
as the signed-in user, so the real privacy rules decide what's allowed.

Sign-in codes are written to OTP_LOG instead of being emailed.
Run: python3 local_supabase.py [port]
"""
import base64, hashlib, hmac, json, os, re, subprocess, sys, time, uuid
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from urllib.parse import urlparse, parse_qsl

PORT = int(sys.argv[1]) if len(sys.argv) > 1 else 8787
SOCK = os.environ.get('PGSOCK', '/tmp/jm-pg/sock')
DB = os.environ.get('PGDB', 'jm')
DIST = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'app', 'dist')
SECRET = b'local-test-secret'
OTP_LOG = os.environ.get('OTP_LOG', '/tmp/jm-otp.json')
OTP_FREQ = float(os.environ.get('OTP_FREQ', '60'))
last_sent = {}
ACCESS_TTL = int(os.environ.get('ACCESS_TTL', '3600'))
PSQL = ['psql', '-h', SOCK, '-p', '5499', '-U', 'postgres', '-d', DB, '-tAq', '-v', 'ON_ERROR_STOP=1']

codes, refresh_tokens, challenges = {}, {}, {}


def pw_hash(uid, pw): return hashlib.sha256(f'{uid}:{pw}'.encode()).hexdigest()


def totp(secret, step=0):
    key = base64.b32decode(secret + '=' * (-len(secret) % 8))
    counter = int(time.time() // 30) + step
    h = hmac.new(key, counter.to_bytes(8, 'big'), hashlib.sha1).digest()
    o = h[-1] & 15
    return f'{(int.from_bytes(h[o:o + 4], "big") & 0x7fffffff) % 1000000:06d}'
IDENT = re.compile(r'^[a-z_][a-z0-9_]*$')


def b64(b): return base64.urlsafe_b64encode(b).rstrip(b'=').decode()


def make_jwt(sub, email, aal='aal1'):
    head = b64(json.dumps({'alg': 'HS256', 'typ': 'JWT'}).encode())
    body = b64(json.dumps({'sub': sub, 'email': email, 'role': 'authenticated', 'aal': aal, 'exp': int(time.time()) + ACCESS_TTL}).encode())
    sig = b64(hmac.new(SECRET, f'{head}.{body}'.encode(), hashlib.sha256).digest())
    return f'{head}.{body}.{sig}'


def read_jwt(tok):
    try:
        head, body, sig = tok.split('.')
        good = b64(hmac.new(SECRET, f'{head}.{body}'.encode(), hashlib.sha256).digest())
        if not hmac.compare_digest(good, sig): return None
        claims = json.loads(base64.urlsafe_b64decode(body + '=' * (-len(body) % 4)))
        return claims if claims['exp'] > time.time() else 'expired'
    except Exception:
        return None


def lit(v):
    if v is None: return 'null'
    return "'" + str(v).replace("'", "''") + "'"


def sql(statement, sub=None, superuser=False, aal='aal1'):
    """Run statement as the user (RLS on) and return (ok, output)."""
    if superuser:
        script = statement
    elif sub:
        claims = json.dumps({'sub': sub, 'aal': aal})
        script = f"begin; set local role authenticated; select set_config('request.jwt.claim.sub', {lit(sub)}, true), set_config('request.jwt.claims', {lit(claims)}, true) \\g /dev/null\n{statement}; commit;"
    else:
        script = f"begin; set local role anon; {statement}; commit;"
    p = subprocess.run(PSQL, input=script, capture_output=True, text=True)
    if p.returncode != 0:
        msg = [l for l in p.stderr.splitlines() if l.startswith('ERROR:')]
        return False, (msg[0][6:].strip() if msg else p.stderr.strip())
    return True, p.stdout.strip()


OPS = {'eq': '=', 'neq': '<>', 'gt': '>', 'gte': '>=', 'lt': '<', 'lte': '<='}


def where(params, prefix=''):
    parts = []
    for k, v in params:
        if k in ('select', 'order', 'limit', 'offset'): continue
        if not IDENT.match(k): raise ValueError('bad column ' + k)
        op, _, val = v.partition('.')
        if op in OPS: parts.append(f'{prefix}{k} {OPS[op]} {lit(val)}')
        elif op == 'is' and val in ('null', 'true', 'false'): parts.append(f'{prefix}{k} is {val}')
        elif op == 'in':
            items = [x for x in val.strip('()').split(',') if x != '']
            parts.append(f'{prefix}{k} in ({",".join(lit(x) for x in items)})' if items else 'false')
        else: raise ValueError('unsupported filter ' + v)
    return (' where ' + ' and '.join(parts)) if parts else ''


def order(params):
    for k, v in params:
        if k == 'order':
            out = []
            for item in v.split(','):
                col, _, d = item.partition('.')
                if not IDENT.match(col) or d not in ('', 'asc', 'desc'): raise ValueError('bad order')
                out.append(f'{col} {d}'.strip())
            return ' order by ' + ', '.join(out)
    return ''


def columns(params):
    for k, v in params:
        if k == 'select' and v != '*':
            cols = v.split(',')
            if not all(IDENT.match(c) for c in cols): raise ValueError('bad select')
            return ', '.join(cols)
    return '*'


def pg_status(msg, sub):
    if 'permission denied' in msg or 'row-level security' in msg: return 401 if not sub else 403
    if 'duplicate key' in msg: return 409
    return 400


class H(BaseHTTPRequestHandler):
    def log_message(self, *a): pass

    def send(self, code, body=None, ctype='application/json'):
        data = b'' if body is None else (body if isinstance(body, bytes) else json.dumps(body).encode())
        self.send_response(code)
        self.send_header('Content-Type', ctype)
        self.send_header('Content-Length', str(len(data)))
        self.send_header('Access-Control-Allow-Origin', '*')
        self.end_headers()
        self.wfile.write(data)

    def do_OPTIONS(self):
        self.send_response(204)
        self.send_header('Access-Control-Allow-Origin', '*')
        self.send_header('Access-Control-Allow-Headers', 'apikey, authorization, content-type, prefer')
        self.send_header('Access-Control-Allow-Methods', 'GET, POST, PUT, PATCH, DELETE, OPTIONS')
        self.end_headers()

    def body(self):
        n = int(self.headers.get('Content-Length') or 0)
        return json.loads(self.rfile.read(n) or b'null') if n else None

    def who(self):
        auth = self.headers.get('Authorization', '')
        tok = auth[7:] if auth.startswith('Bearer ') else ''
        if '.' not in tok: return None, None  # publishable key = signed out
        c = read_jwt(tok)
        if c == 'expired': return 'expired', None
        return (c['sub'], c) if c else ('bad', None)

    def do_GET(self): self.route('GET')
    def do_POST(self): self.route('POST')
    def do_PATCH(self): self.route('PATCH')
    def do_PUT(self): self.route('PUT')
    def do_DELETE(self): self.route('DELETE')

    def route(self, method):
        u = urlparse(self.path)
        if u.path in ('/', '/index.html') and method == 'GET':
            return self.send(200, open(os.path.join(DIST, 'index-test.html'), 'rb').read(), 'text/html; charset=utf-8')
        if u.path in ('/admin', '/admin.html') and method == 'GET':
            return self.send(200, open(os.path.join(DIST, 'admin-test.html'), 'rb').read(), 'text/html; charset=utf-8')
        if not self.headers.get('apikey'):
            return self.send(401, {'message': 'No API key found in request'})
        try:
            if u.path.startswith('/auth/v1/'): return self.auth(u.path[9:], dict(parse_qsl(u.query)), method)
            if u.path.startswith('/rest/v1/'): return self.rest(method, u.path[9:], parse_qsl(u.query))
        except ValueError as e:
            return self.send(400, {'message': str(e)})
        self.send(404, {'message': 'not found'})

    # ---- auth ----
    def auth(self, path, q, method):
        b = self.body() or {}
        if path == 'otp':
            email = str(b.get('email', '')).strip().lower()
            if not re.match(r'^[^\s@]+@[^\s@]+\.[^\s@]{2,}$', email):
                return self.send(400, {'code': 400, 'error_code': 'validation_failed', 'msg': 'Unable to validate email address: invalid format'})
            # Like Supabase: one code per email per OTP_FREQ seconds (60 there).
            if time.time() - last_sent.get(email, 0) < OTP_FREQ:
                return self.send(429, {'code': 429, 'error_code': 'over_email_send_rate_limit', 'msg': 'For security purposes, you can only request this after 59 seconds.'})
            last_sent[email] = time.time()
            code = f'{int.from_bytes(os.urandom(3), "big") % 1000000:06d}'
            codes[email] = (code, time.time() + 600)
            log = {}
            try: log = json.load(open(OTP_LOG))
            except Exception: pass
            log[email] = code
            json.dump(log, open(OTP_LOG, 'w'))
            return self.send(200, {})
        if path == 'verify':
            email, token = str(b.get('email', '')).lower(), str(b.get('token', ''))
            c = codes.get(email)
            if not c or c[0] != token or c[1] < time.time():
                return self.send(403, {'code': 403, 'error_code': 'otp_expired', 'msg': 'Token has expired or is invalid'})
            del codes[email]
            ok, out = sql(f"select id from auth.users where email = {lit(email)}", superuser=True)
            uid = out or str(uuid.uuid4())
            if not out: sql(f"insert into auth.users(id,email) values ({lit(uid)},{lit(email)})", superuser=True)
            return self.session(uid, email)
        if path == 'token' and q.get('grant_type') == 'refresh_token':
            rt = refresh_tokens.pop(b.get('refresh_token'), None)
            if not rt: return self.send(400, {'error_code': 'refresh_token_not_found', 'msg': 'Invalid Refresh Token'})
            uid, aal = rt
            ok, out = sql(f"select email from auth.users where id = {lit(uid)}", superuser=True)
            if not out: return self.send(400, {'error_code': 'user_not_found', 'msg': 'User not found'})
            return self.session(uid, out, aal)
        if path == 'token' and q.get('grant_type') == 'password':
            email, pw = str(b.get('email', '')).strip().lower(), str(b.get('password', ''))
            ok, out = sql(f"select id || '|' || coalesce(pw, '') from auth.users where email = {lit(email)}", superuser=True)
            uid, _, hashed = out.partition('|') if out else ('', '', '')
            if not uid or not hashed or hashed != pw_hash(uid, pw):
                return self.send(400, {'code': 400, 'error_code': 'invalid_credentials', 'msg': 'Invalid login credentials'})
            return self.session(uid, email)
        # Everything below needs a signed-in user.
        sub, claims = self.who()
        if not sub or sub in ('expired', 'bad'): return self.send(401, {'code': 401, 'error_code': 'bad_jwt', 'msg': 'invalid JWT'})
        aal = claims.get('aal', 'aal1')
        if path == 'user' and method == 'GET':
            return self.send(200, self.user(sub))
        if path == 'user' and method == 'PUT':
            if 'password' in b:
                if len(str(b['password'])) < 8: return self.send(422, {'code': 422, 'error_code': 'weak_password', 'msg': 'Password should be at least 8 characters.'})
                sql(f"update auth.users set pw = {lit(pw_hash(sub, str(b['password'])))} where id = {lit(sub)}", superuser=True)
            if isinstance(b.get('data'), dict):
                sql(f"update auth.users set meta = coalesce(meta, '{{}}'::jsonb) || {lit(json.dumps(b['data']))}::jsonb where id = {lit(sub)}", superuser=True)
            return self.send(200, self.user(sub))
        if path == 'factors' and method == 'POST':
            secret = base64.b32encode(os.urandom(20)).decode().rstrip('=')
            ok, fid = sql(f"insert into auth.mfa_factors(user_id, friendly_name, secret) values ({lit(sub)}, {lit(b.get('friendly_name'))}, {lit(secret)}) returning id", superuser=True)
            fid = fid.splitlines()[0]
            uri = f'otpauth://totp/TradeStart:{sub}?secret={secret}&issuer=TradeStart'
            svg = "<svg xmlns='http://www.w3.org/2000/svg' width='180' height='180'><rect width='180' height='180' fill='white'/><text x='10' y='90' font-size='10'>test QR</text></svg>"
            return self.send(200, {'id': fid, 'type': 'totp', 'friendly_name': b.get('friendly_name'),
                                   'totp': {'qr_code': 'data:image/svg+xml;utf-8,' + svg, 'secret': secret, 'uri': uri}})
        m = re.match(r'^factors/([0-9a-f-]{36})(/challenge|/verify)?$', path)
        if m:
            fid, action = m.group(1), m.group(2)
            ok, row = sql(f"select status || '|' || secret from auth.mfa_factors where id = {lit(fid)} and user_id = {lit(sub)}", superuser=True)
            if not row: return self.send(404, {'code': 404, 'error_code': 'mfa_factor_not_found', 'msg': 'Factor not found'})
            status, _, secret = row.partition('|')
            if action == '/challenge':
                cid = str(uuid.uuid4()); challenges[cid] = fid
                return self.send(200, {'id': cid, 'type': 'totp', 'expires_at': int(time.time()) + 300})
            if action == '/verify':
                if challenges.pop(b.get('challenge_id'), None) != fid:
                    return self.send(422, {'code': 422, 'error_code': 'mfa_challenge_expired', 'msg': 'Challenge expired'})
                if str(b.get('code', '')) not in (totp(secret, -1), totp(secret, 0), totp(secret, 1)):
                    return self.send(422, {'code': 422, 'error_code': 'mfa_verification_failed', 'msg': 'Invalid TOTP code entered'})
                sql(f"update auth.mfa_factors set status = 'verified' where id = {lit(fid)}", superuser=True)
                ok, email = sql(f"select email from auth.users where id = {lit(sub)}", superuser=True)
                return self.session(sub, email, 'aal2')
            if method == 'DELETE':
                if status == 'verified' and aal != 'aal2':
                    return self.send(403, {'code': 403, 'error_code': 'insufficient_aal', 'msg': 'AAL2 required to unenroll verified factor'})
                sql(f"delete from auth.mfa_factors where id = {lit(fid)}", superuser=True)
                return self.send(200, {'id': fid})
        if path == 'logout':
            return self.send(204)
        return self.send(404, {'msg': 'not found'})

    def user(self, uid):
        ok, out = sql(f"select json_build_object('id', u.id, 'email', u.email, 'user_metadata', coalesce(u.meta, '{{}}'::jsonb), "
                      f"'factors', coalesce((select json_agg(json_build_object('id', f.id, 'status', f.status, 'factor_type', f.factor_type)) "
                      f"from auth.mfa_factors f where f.user_id = u.id), '[]'::json)) from auth.users u where u.id = {lit(uid)}", superuser=True)
        return json.loads(out) if out else {'id': uid}

    def session(self, uid, email, aal='aal1'):
        rt = uuid.uuid4().hex
        refresh_tokens[rt] = (uid, aal)
        self.send(200, {'access_token': make_jwt(uid, email, aal), 'token_type': 'bearer', 'expires_in': ACCESS_TTL,
                        'expires_at': int(time.time()) + ACCESS_TTL, 'refresh_token': rt, 'user': self.user(uid)})

    # ---- data ----
    def rest(self, method, path, params):
        sub, claims = self.who()
        if sub == 'expired': return self.send(401, {'code': 'PGRST303', 'message': 'JWT expired'})
        if sub == 'bad': return self.send(401, {'code': 'PGRST301', 'message': 'JWT invalid'})
        if path.startswith('rpc/'):
            fn = path[4:]
            if not IDENT.match(fn): raise ValueError('bad function')
            args = self.body() or {}
            if not all(IDENT.match(k) for k in args): raise ValueError('bad argument')
            call = ', '.join(f'{k} => {lit(v if not isinstance(v, bool) else str(v).lower())}' for k, v in args.items())
            ok, out = sql(f"select {fn}({call})", sub, aal=(claims or {}).get('aal', 'aal1'))
            if not ok: return self.send(pg_status(out, sub), {'code': '42501' if 'permission' in out else 'P0001', 'message': out})
            if out == '': return self.send(204)
            if out in ('t', 'f'): out = 'true' if out == 't' else 'false'   # booleans come back as JSON
            return self.send(200, out.encode(), 'application/json')
        table = path
        if not IDENT.match(table): raise ValueError('bad table')
        w = where(params)
        if method == 'GET':
            stmt = f"select coalesce(json_agg(t), '[]') from (select {columns(params)} from public.{table}{w}{order(params)}) t"
        elif method == 'POST':
            rows = self.body()
            rows = rows if isinstance(rows, list) else [rows]
            keys = sorted({k for r in rows for k in r})
            if not all(IDENT.match(k) for k in keys): raise ValueError('bad column')
            payload = json.dumps(rows).replace("'", "''")
            if 'return=minimal' in (self.headers.get('Prefer') or ''):
                stmt = (f"insert into public.{table} ({', '.join(keys)}) select {', '.join(keys)} "
                        f"from json_populate_recordset(null::public.{table}, '{payload}')")
            else:
                stmt = (f"with r as (insert into public.{table} ({', '.join(keys)}) select {', '.join(keys)} "
                        f"from json_populate_recordset(null::public.{table}, '{payload}') returning *) select coalesce(json_agg(r), '[]') from r")
        elif method == 'PATCH':
            patch = self.body()
            keys = list(patch)
            if not keys or not all(IDENT.match(k) for k in keys): raise ValueError('bad patch')
            payload = json.dumps(patch).replace("'", "''")
            sets = ', '.join(f'{k} = p.{k}' for k in keys)
            stmt = (f"with p as (select * from json_populate_record(null::public.{table}, '{payload}')), "
                    f"r as (update public.{table} t set {sets} from p{where(params, 't.')} returning t.*) "
                    f"select coalesce(json_agg(r), '[]') from r")
        elif method == 'DELETE':
            stmt = f"with r as (delete from public.{table}{w} returning *) select coalesce(json_agg(r), '[]') from r"
        else:
            return self.send(405, {'message': 'method not allowed'})
        ok, out = sql(stmt, sub, aal=(claims or {}).get('aal', 'aal1'))
        if not ok:
            code = '42501' if ('permission' in out or 'row-level' in out) else ('23505' if 'duplicate' in out else 'P0001')
            return self.send(pg_status(out, sub), {'code': code, 'message': out, 'details': None, 'hint': None})
        if method == 'POST' and 'return=minimal' in (self.headers.get('Prefer') or ''): return self.send(201)
        self.send(201 if method == 'POST' else 200, json.loads(out or '[]'))


if __name__ == '__main__':
    print(f'local Supabase stand-in on http://localhost:{PORT}', flush=True)
    ThreadingHTTPServer(('127.0.0.1', PORT), H).serve_forever()
