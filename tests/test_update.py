from copy import deepcopy
from datetime import datetime, timezone
from pathlib import Path
import json
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from update_data import parse_feed,refresh,plain
from validate_data import validate

class FeedTests(unittest.TestCase):
    def setUp(self):
        self.data=json.loads((Path(__file__).resolve().parents[1]/'data/site.json').read_text())
        self.now=datetime(2026,12,1,23,30,tzinfo=timezone.utc)

    def test_publication_date_is_not_an_event_date(self):
        payload=b'<rss><channel><item><title>Evento</title><link>https://example.org/evento</link><pubDate>Tue, 01 Dec 2026 09:00:00 +0100</pubDate><description>&lt;p&gt;Programma&lt;/p&gt;</description></item></channel></rss>'
        entries=parse_feed(payload)
        self.assertEqual(entries[0]['published'],'2026-12-01')
        self.assertNotIn('date',entries[0])
        refresh(self.data,lambda url:entries,self.now)
        self.assertEqual(self.data['events'],[])
        self.assertFalse(self.data['eventSuggestions'][0]['approved'])
        self.assertEqual(self.data['news'][0]['checkedAt'],'2026-12-02')
        self.assertEqual(validate(self.data),[])

    def test_source_failures_retain_previous_data_and_success(self):
        original=deepcopy(self.data)
        def unavailable(url): raise TimeoutError('Source unavailable')
        failures=refresh(self.data,unavailable,self.now)
        self.assertEqual(failures,['news','events'])
        self.assertEqual(self.data['news'],original['news'])
        self.assertEqual(self.data['updates']['news']['lastSuccess'],original['updates']['news']['lastSuccess'])
        self.assertEqual(self.data['updates']['news']['status'],'error')

    def test_event_references_survive_refresh_and_are_validated(self):
        original=deepcopy(self.data['eventSources'])
        refresh(self.data,lambda url:[],self.now)
        self.assertEqual(self.data['eventSources'],original)
        self.assertEqual(validate(self.data),[])
        legacy=deepcopy(self.data)
        del legacy['eventSources']
        self.assertEqual(validate(legacy),[])
        for field,value in [('facebookUrl','javascript:alert(1)'),('url','tel:112'),('sourceId','missing'),('checkedAt','2026-02-30')]:
            broken=deepcopy(self.data)
            broken['eventSources'][0][field]=value
            self.assertTrue(any(message.startswith('eventSources[0]') for message in validate(broken)))
        broken=deepcopy(self.data)
        broken['eventSources']={}
        self.assertTrue(validate(broken))

    def test_empty_feed_does_not_erase_news(self):
        old=deepcopy(self.data['news'])
        refresh(self.data,lambda url:[],self.now)
        self.assertEqual(self.data['news'],old)
        self.assertEqual(self.data['updates']['events']['status'],'empty')

    def test_rejects_html_or_dtd_and_unsafe_links(self):
        for payload in [b'<html><body>oops</body></html>',b'<!DOCTYPE rss><rss/>']:
            with self.assertRaises(ValueError):parse_feed(payload)
        self.assertEqual(parse_feed(b'<rss><channel><item><title>X</title><link>javascript:alert(1)</link></item></channel></rss>'),[])
        self.assertEqual(plain('<p>Test</p><script>secret()</script><p>text</p>'),'Test text')

    def test_atom_feed_and_invalid_dates(self):
        entries=parse_feed(b'<feed xmlns="http://www.w3.org/2005/Atom"><entry><title>Avviso</title><link href="https://example.org/a"/><updated>2026-12-01T23:30:00Z</updated></entry></feed>')
        self.assertEqual(entries[0]['published'],'2026-12-02')
        broken=deepcopy(self.data)
        broken['services'][0]['checkedAt']='2026-02-30'
        self.assertTrue(validate(broken))

if __name__=='__main__':unittest.main()
