"""Publication includes the optional analytics beacon without a hardcoded site ID."""
from pathlib import Path
from tempfile import TemporaryDirectory
from html.parser import HTMLParser
import importlib.util
import json
import unittest

SPEC=importlib.util.spec_from_file_location('build_site',Path(__file__).resolve().parents[1]/'scripts/build_site.py')
module=importlib.util.module_from_spec(SPEC)
SPEC.loader.exec_module(module)

class Scripts(HTMLParser):
    def __init__(self):
        super().__init__()
        self.beacons=[]
    def handle_starttag(self,tag,attrs):
        values=dict(attrs)
        if tag=='script' and values.get('src')=='https://static.cloudflareinsights.com/beacon.min.js':
            self.beacons.append(values)

class PublicationAnalyticsTests(unittest.TestCase):
    def test_default_build_can_run_without_analytics(self):
        with TemporaryDirectory() as temp:
            destination=Path(temp)/'site'
            module.build(destination,analytics_token='')
            self.assertNotIn('beacon.min.js',(destination/'index.html').read_text())
            self.assertIn('./app.js',(destination/'index.html').read_text())

    def test_public_build_includes_one_beacon_and_leaves_editor_untracked(self):
        # Deliberately fake public-site identifier; no real credential or site token.
        public_site_id='0'*32
        with TemporaryDirectory() as temp:
            destination=Path(temp)/'site'
            module.build(destination,analytics_token=public_site_id)
            parser=Scripts()
            parser.feed((destination/'index.html').read_text())
            self.assertEqual(len(parser.beacons),1)
            self.assertEqual(parser.beacons[0]['type'],'module')
            self.assertEqual(json.loads(parser.beacons[0]['data-cf-beacon']),{'token':public_site_id})
            self.assertNotIn('cloudflareinsights',(destination/'admin.html').read_text())
            self.assertNotIn(public_site_id,(module.ROOT/'index.html').read_text())

    def test_invalid_config_cannot_inject_html_or_modify_output(self):
        with TemporaryDirectory() as temp:
            destination=Path(temp)/'site'
            for invalid in ['not-a-site-id', '\"><script>alert(1)</script>', '0'*33]:
                with self.assertRaises(ValueError):
                    module.build(destination,analytics_token=invalid)
            self.assertFalse(destination.exists())

if __name__=='__main__':
    unittest.main()
