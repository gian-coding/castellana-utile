from copy import deepcopy
from datetime import date, timedelta
from html import escape
from pathlib import Path
import json
import sys
import unittest

sys.path.insert(0,str(Path(__file__).resolve().parents[1]/'scripts'))
from update_pharmacies import LISTINGS,parse_listing,refresh,search_url

START=date(2026,12,2)

def page(day,entries=None,selected=None):
    dates=''.join(f'<a data-target="#daySelect #selected-date" data-val="{START+timedelta(days=i):%d-%m-%Y}">Giorno</a>' for i in range(8))
    header=f'<div id="selected-date" data-val="{selected or day:%d-%m-%Y}"></div><div id="selected-turn" data-val="DAYTIME"></div>{dates}'
    if entries is None:
        key=str((day.weekday()+1)%7+1)
        entries=[(path,{key:['08:30 - 13:00']},'') for path in LISTINGS]
    cards=[]
    for path,timeline,extra in entries:
        cards.append(f'<div class="search-itm"><h2>Farmacia</h2><div class="search-itm__adr"><svg><path /></svg><div>Via Esempio 1 - 70013 Castellana Grotte (BA)</div></div><span class="open-now" data-time="{escape(json.dumps(timeline),quote=True)}" data-timeextra="{escape(extra,quote=True)}" title="Tutti gli orari di Farmacia Esempio"></span><div><a class="search-itm__vrt-hour-link" href="https://www.paginegialle.it{path}#azienda-orari">Vedi orari</a></div></div>')
    return (header+''.join(cards)).encode()

class PharmacyTests(unittest.TestCase):
    def data(self):
        return {'pharmacies':{'records':[{'id':identifier} for identifier in LISTINGS.values()]}}

    def test_parses_only_known_local_listings_and_keeps_raw_intervals(self):
        path=next(iter(LISTINGS))
        payload=page(START,[(path,{'4':['00:00 - 23:59']},''),('/conversano-ba/farmacia',{'4':['00:00 - 23:59']},'')])
        parsed=parse_listing(payload,START)
        self.assertEqual(len(parsed['entries']),1)
        self.assertEqual(parsed['entries'][0]['hoursAsPublished'],'00:00–24:00')
        self.assertEqual(parsed['entries'][0]['intervalsAsProvided'],['00:00 - 23:59'])
        self.assertEqual(parsed['sourceUrl'],search_url(START))

    def test_different_or_unsupported_date_and_changed_mode_are_rejected(self):
        with self.assertRaises(ValueError):parse_listing(page(START,selected=date(2026,12,3)),START)
        with self.assertRaises(ValueError):parse_listing(page(date(2026,12,15)),date(2026,12,15))
        with self.assertRaises(ValueError):parse_listing(page(START).replace(b'DAYTIME',b'NOWOPEN'),START)

    def test_missing_day_is_not_imported_as_closed(self):
        paths=list(LISTINGS)
        parsed=parse_listing(page(START,[(paths[0],{'4':['08:30 - 13:00']},''),(paths[1],{'5':['09:00 - 13:00']},'')]),START)
        self.assertEqual(len(parsed['entries']),1)
        self.assertNotIn(LISTINGS[paths[1]],[e['pharmacyId'] for e in parsed['entries']])

    def test_invalid_and_extra_hours_or_wrong_address_fail_safely(self):
        path=next(iter(LISTINGS))
        for intervals in [['27:00 - 28:00'],['14:00 - 10:00'],['testo non riconosciuto']]:
            with self.assertRaises(ValueError):parse_listing(page(START,[(path,{'4':intervals},'')]),START)
        with self.assertRaises(ValueError):parse_listing(page(START,[(path,{'4':['08:30 - 13:00']},'{"extra":1}')]),START)
        with self.assertRaises(ValueError):parse_listing(page(START).replace(b'70013 Castellana Grotte',b'70014 Conversano'),START)

    def test_complete_week_is_transactional_skips_same_day_and_retains_old_dates_on_failure(self):
        data=self.data()
        def fetch(url):
            day=date.fromisoformat('-'.join(reversed(url.split('/')[-2].split('-'))))
            return page(day)
        self.assertTrue(refresh(data,fetch,start=START,checked_at='2026-12-02'))
        saved=deepcopy(data['pharmacies']['pagineGialle'])
        self.assertEqual(len(saved['days']),7)
        self.assertEqual(saved['windowEnd'],'2026-12-08')
        def no_fetch(url):raise AssertionError('Non deve ripetere una verifica completa nella stessa giornata')
        self.assertTrue(refresh(data,no_fetch,start=START,checked_at='2026-12-02'))
        calls=[]
        def incomplete(url):
            calls.append(url)
            if len(calls)==3:raise TimeoutError('Fonte non disponibile')
            return fetch(url)
        self.assertFalse(refresh(data,incomplete,start=START,checked_at='2026-12-03'))
        self.assertEqual(data['pharmacies']['pagineGialle'],saved)
        self.assertEqual(data['pharmacies']['pagineGialleUpdate']['lastSuccess'],'2026-12-02')
        self.assertEqual(data['pharmacies']['pagineGialleUpdate']['status'],'error')

    def test_incomplete_set_of_pharmacies_does_not_replace_snapshot(self):
        data=self.data()
        path=next(iter(LISTINGS))
        def partial(url):
            day=date.fromisoformat('-'.join(reversed(url.split('/')[-2].split('-'))))
            return page(day,[(path,{str((day.weekday()+1)%7+1):['08:30 - 13:00']},'')])
        self.assertFalse(refresh(data,partial,start=START,checked_at='2026-12-02'))
        self.assertNotIn('pagineGialle',data['pharmacies'])

if __name__=='__main__':unittest.main()
