import contextlib
import io
import json
from pathlib import Path
import sys
import unittest
from unittest.mock import patch

sys.path.insert(0, str(Path(__file__).resolve().parents[1] / 'tools'))
import verify_nextdns_read_only as audit


class AuditTests(unittest.TestCase):
    def test_credentials_are_trimmed_and_paired_without_leaking_them(self):
        self.assertEqual([('45842f', 'one'), ('d224ac', 'two')],
                         audit.credentials('45842f, d224ac', 'one, two'))
        for ids, keys in [('45842f,d224ac', 'one'), ('', ''), ('45842f,', 'one,two'),
                          ('not-a-profile', 'one'), ('45842f', '')]:
            with self.subTest(ids=ids), self.assertRaises(ValueError):
                audit.credentials(ids, keys)

    def test_snapshot_fetch_uses_get_only(self):
        response = contextlib.closing(io.BytesIO(b'{"data": [{"id":"one"}]}'))
        with patch.object(audit, 'urlopen', return_value=response) as opened:
            self.assertEqual([{'id': 'one'}], audit.fetch('45842f', 'test-key', 'rewrites'))
        req = opened.call_args.args[0]
        self.assertEqual('GET', req.get_method())
        self.assertIsNone(req.data)
        self.assertEqual('https://api.nextdns.io/profiles/45842f/rewrites', req.full_url)
        self.assertGreater(opened.call_args.kwargs['timeout'], 0)

    def test_rejects_error_or_incomplete_snapshot(self):
        for body in [{'errors': [{'code': 'forbidden'}]}, {'data': None},
                     {'data': [], 'meta': {'next': 'another-page'}},
                     {'data': [], 'links': {'next': 'another-page'}}]:
            with self.subTest(body=body):
                response = contextlib.closing(io.BytesIO(json.dumps(body).encode()))
                with patch.object(audit, 'urlopen', return_value=response), self.assertRaises(ValueError):
                    audit.fetch('45842f', 'test-key', 'rewrites')

    def test_fingerprint_is_independent_of_api_row_order(self):
        rows = [{'id': 'two', 'name': 'two.test'}, {'id': 'one', 'name': 'one.test'}]
        self.assertEqual(audit.fingerprint(rows), audit.fingerprint(list(reversed(rows))))
        self.assertNotEqual(audit.fingerprint(rows), audit.fingerprint(rows[:1]))

    def test_snapshot_contains_counts_and_digests_without_credentials(self):
        with patch.object(audit, 'fetch', return_value=[{'id': 'test'}]) as fetched:
            snapshot = audit.snapshot([('45842f', 'private-test-key')])
        self.assertEqual({'rewrites', 'denylist'}, set(snapshot['45842f']))
        self.assertEqual(1, snapshot['45842f']['rewrites']['count'])
        self.assertEqual(2, fetched.call_count)
        self.assertNotIn('private-test-key', json.dumps(snapshot))
        self.assertNotIn('"id"', json.dumps(snapshot))

    def test_changed_snapshot_fails(self):
        with self.assertRaises(ValueError):
            audit.require_unchanged({'45842f': {'count': 1}}, {'45842f': {'count': 2}})

    def test_unchanged_snapshot_passes(self):
        audit.require_unchanged({'45842f': {'count': 1}}, {'45842f': {'count': 1}})


if __name__ == '__main__':
    unittest.main()
