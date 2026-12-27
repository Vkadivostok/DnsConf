"""Compare NextDNS rewrite and denylist snapshots using GET requests only.

The temporary state file contains counts and digests, never API keys or DNS rules.
"""
import hashlib
import json
import os
from pathlib import Path
import re
import sys
import time
from urllib.error import HTTPError, URLError
from urllib.request import Request, urlopen


def credentials(client_ids, api_keys):
    ids = [value.strip() for value in client_ids.split(',')]
    keys = [value.strip() for value in api_keys.split(',')]
    if (len(ids) != len(keys) or len(set(ids)) != len(ids)
            or any(not re.fullmatch(r'[a-fA-F0-9]{6}', value) for value in ids)
            or any(not key for key in keys)):
        raise ValueError('Invalid profile credentials configuration')
    return list(zip(ids, keys))


def fetch(profile, key, resource):
    if resource not in ('rewrites', 'denylist'):
        raise ValueError('Unsupported snapshot resource')
    request = Request('https://api.nextdns.io/profiles/' + profile + '/' + resource,
                      headers={'X-Api-Key': key, 'Accept': 'application/json'}, method='GET')
    for attempt in range(3):
        try:
            with urlopen(request, timeout=20) as response:
                payload = json.load(response)
            break
        except HTTPError as error:
            if error.code not in (408, 429, 500, 502, 503, 504) or attempt == 2:
                raise
            time.sleep(2 ** attempt)
        except (URLError, TimeoutError):
            if attempt == 2:
                raise
            time.sleep(2 ** attempt)
    meta = payload.get('meta') or {}
    pagination = meta.get('pagination') or {}
    if (payload.get('errors') or not isinstance(payload.get('data'), list)
            or meta.get('next') or meta.get('cursor') or pagination.get('next') or pagination.get('cursor')
            or (payload.get('links') or {}).get('next')):
        raise ValueError('Unexpected or incomplete NextDNS snapshot')
    return payload['data']


def fingerprint(rows):
    encoded = sorted(json.dumps(row, sort_keys=True, separators=(',', ':')) for row in rows)
    return hashlib.sha256(json.dumps(encoded, separators=(',', ':')).encode()).hexdigest()


def snapshot(pairs):
    result = {}
    for profile, key in pairs:
        result[profile] = {}
        for resource in ('rewrites', 'denylist'):
            rows = fetch(profile, key, resource)
            result[profile][resource] = {'count': len(rows), 'sha256': fingerprint(rows)}
    return result


def require_unchanged(before, after):
    if before != after:
        raise ValueError('NextDNS snapshot changed during read-only verification')


def main():
    if len(sys.argv) != 2 or sys.argv[1] not in ('before', 'after'):
        raise ValueError('Expected before or after')
    pairs = credentials(os.environ.get('CLIENT_ID', ''), os.environ.get('AUTH_SECRET', ''))
    state_file = Path(os.environ['RUNNER_TEMP']) / 'nextdns-read-only-snapshot.json'
    current = snapshot(pairs)
    if sys.argv[1] == 'before':
        state_file.write_text(json.dumps(current, sort_keys=True), encoding='utf-8')
        for number, data in enumerate(current.values(), 1):
            print(f"Profile {number} baseline: rewrites={data['rewrites']['count']}, denylist={data['denylist']['count']}")
    else:
        require_unchanged(json.loads(state_file.read_text(encoding='utf-8')), current)
        print('Read-only verification PASS: rewrite and denylist snapshots unchanged for every profile.')


if __name__ == '__main__':
    try:
        main()
    except Exception as error:
        # Never print request objects, headers, response bodies, or credentials.
        print('Read-only verification FAILED: ' + type(error).__name__, file=sys.stderr)
        sys.exit(1)
