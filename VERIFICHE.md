# Verifiche della prima versione

Eseguite il 1 dicembre 2026 sul Mac di sviluppo.

- 9 test JavaScript superati: fuso Europe/Rome, cambio ora legale, passaggio d’anno, raccolta della sera precedente, ricerca con accenti e parole chiave, eventi approvati e in corso, URL sicuri, esportazione iCalendar con caratteri Unicode e validazione dei contenuti.
- 5 test Python superati: lettura RSS/Atom, distinzione tra data di pubblicazione ed evento, conservazione dei dati dopo errori, feed vuoti, markup non valido e rimozione di contenuti HTML dalle descrizioni.
- Archivio pubblico validato con il validatore Python e quello JavaScript.
- Recupero reale: cinque avvisi importati dal feed news del Comune; feed eventi valido ma vuoto. HTTPS verificato, senza disabilitare controlli sui certificati.
- Browser desktop: Home, ricerca “identità”, salvataggio di un servizio e persistenza dopo ricarica.
- Browser mobile a 390 px: nessuno scorrimento orizzontale, navigazione inferiore, finestra proposte e configurazione della raccolta.
- Raccolta: un calendario di prova con ritiro mercoledì produce correttamente un promemoria per il martedì sera. Dati di prova rimossi dopo la verifica.
- Editor: documento valido accettato; JSON non valido respinto con messaggio; contenuto iniziale ripristinato dopo il test.
- Consultazione senza server: dopo una prima visita online, server Python arrestato; ricarica dell’app e ricerca “grotte” funzionanti dalla cache. Indicatore “Copia salvata · verifica le date” visibile.
- Build statica prodotta in `_site`, con soli file pubblici e risorse locali.
- Revisione grafica editoriale: verificati testata orizzontale, Home e pagine servizi, ricerca con accenti e finestra del calendario. Layout controllato a 390 e 320 pixel, senza scorrimento orizzontale. Aggiornate illustrazioni, icone installabili e versione della cache offline.

Non sono state effettuate installazioni su dispositivi fisici, pubblicazioni su GitHub o verifiche di un workflow remoto. Le istruzioni di installazione dipendono dal browser usato. Sono ora inclusi dati datati da fonte secondaria per le farmacie e guide del gestore per la raccolta; non sono servizi in tempo reale.

## Farmacie, raccolta e quiz — 1 dicembre 2026

- 20 test JavaScript superati complessivamente, inclusi scadenza dei turni, data senza osservazioni, sovrapposizione del 7 dicembre, esposizioni mattutine e serali, fasi quindicinali separate, compostaggio domestico e organico aziende.
- Verificati mazzi senza ripetizioni, punteggi, confronto normalizzato dei nomi e distanza del clic dal tracciato.
- Dataset cartografico: 339 nomi, 2.028 way stradali di contesto, 12.490 sagome di edifici, 12 riferimenti; provenienza OSM e licenza ODbL conservate. Completezza rispetto allo stradario ufficiale non certificata.
- 32 domande culturali controllate con fonti Grotte di Castellana e portale turistico comunale, ciascuna con spiegazione e fonte.
- Browser: quiz culturale con risposta corretta, salto, punteggio 1/2 e riepilogo; mappa con clic errato e confronto dei tracciati; modalità scritta verificata a 390 px con risposta errata.
- Farmacie: selezionata data 12 dicembre, verificata rimozione degli orari scaduti; contatti ancora visibili.
- Raccolta: centro storico mostra esposizione 06–09 nello stesso giorno del ritiro, vetro segnalato da verificare.

- Quiz geografico: risposta scritta corretta accettata anche senza il prefisso “Via”; clic corretto verificato con risultato 1/1; il ripasso ripropone solo gli errori.
- Correzione mobile: il tracciato evidenziato ha priorità sulle etichette dei riferimenti, anche per vicoli brevi. In modalità clic l’inquadratura iniziale è comune alle domande urbane (o al comune intero per l’agro), evitando di suggerire la risposta con il centro della mappa.

- Correzioni editoriali ricevute: Anelli come distrattore per la Grotta Bianca; San Leone Magno per i Fanòve; impanata con pane in pezzi e cipolle facoltative; domanda sulla sagra semplificata; denominazione locale San Giuseppe nella domanda su Largo Porta Grande. Le integrazioni locali sono annotate nel dataset.
- Nell’agro una data di ritiro della carta confermata rimuove l’incertezza solo dalla carta, lasciando il vetro da verificare. Preferenza di prova rimossa.

- Sito ufficiale delle Grotte reso esplicito nelle pagine Scopri e nel quiz culturale.
- Pinch su trackpad: sostituito lo scatto del 20% per evento con uno zoom proporzionale al movimento, aggregato per frame e limitato nei gesti ampi; il punto sotto il cursore resta fermo. Aggiunti test su sensibilità, simmetria, limiti e ancoraggio. Il gesto fisico sul trackpad non è simulato dalle verifiche automatiche.

- Prova offline dei nuovi quiz: arrestato il server locale, ricaricata l’app dalla cache, aperto e avviato il quiz geografico con dataset completo; indicatore “Copia salvata” presente. Server riavviato dopo la prova.

## Blu e argento — 1 dicembre 2026

- Palette blu e argento ispirata al velo della Madonna della Vetrana applicata a testata, superfici, manifesti dei giochi, illustrazioni originali e icone PWA. Conservati i colori dello stemma fornito dall’utente e i colori funzionali di risposte ed avvisi.
- Aggiunta la trentatreesima domanda sui colori di Castellana e sul velo della Patrona. Il contributo è attribuito alla conoscenza locale, distinguendolo dalle fonti web.
- Versione della cache offline aggiornata.

- Verifica browser: nuova domanda estratta nella categoria Tradizioni, risposta “Blu e argento” accettata e spiegazione con attribuzione locale visibile. Home e manifesti dei giochi controllati visivamente, nessun errore nella console. Superati 20 test JavaScript e validazione dei dati; build aggiornata.

## La Grave e accenti di colore — 1 dicembre 2026

- Aggiunti terracotta, ocra e verde salvia alla base blu e argento: schede Home, manifesti dei giochi, timbro e dettagli.
- Sostituita l’illustrazione accanto a “Ci si vede in paese” con una rielaborazione locale della fotografia della Grave fornita dall’utente, preservando apertura nella volta, albero e rocce.
- Su schermi stretti l’immagine passa sotto al titolo e conserva il formato orizzontale. Risorsa inclusa nella cache offline v12.

- Browser desktop: nuova immagine della Grave caricata a 1200×800, composizione accanto al titolo controllata visivamente. Controllati sintassi JavaScript, build e presenza delle risorse nella cache.
- Verifica dello stemma: lo Statuto comunale pubblicato sul sito ufficiale, art. 7 comma 3, richiede autorizzazione per l’uso dei simboli da parte di terzi. L’asset resta locale e non è stato pubblicato.

## Nuovo stemma illustrato — 1 dicembre 2026

- Immagine fornita dall’utente inserita nella testata del sito e dell’editor. Trasparenza preservata, ritagliato solo lo spazio esterno e mantenute le proporzioni.
- Favicon, icone installabili e cache offline aggiornate. Il precedente stemma comunale è stato conservato fuori dagli asset pubblici e rimosso dalla distribuzione del sito.

- Browser desktop: nuovo PNG caricato correttamente accanto al titolo; proporzioni preservate con object-fit contain. A 390 px: stemma caricato in 48×48 px, larghezza della pagina pari al viewport senza scorrimento orizzontale. Build e riferimenti di favicon, manifest e cache verificati.

## Eventi e associazioni locali — 2 dicembre 2026

- Verificati direttamente l’indice eventi di ViviCastellanaGrotte e la sua pagina Facebook; confermate denominazione e localizzazione delle pagine Facebook del Circolo Pivot e dell’Associazione Musicale Culturale “Nino Rota”. Nessun profilo ipotizzato o appuntamento importato automaticamente.
- Aggiunte tre schede sempre visibili in Eventi, anche quando il calendario è vuoto o filtrato. Fonte e controllo del 02/12/2026 riportati su ogni scheda; collegamenti HTTPS aperti con noopener/noreferrer. Nessun embed social o nuova richiesta automatica verso siti terzi.
- “Attività locali” rimossa da menu, scorciatoie Home, ricerca e salvati. Il vecchio hash #attivita mostra Eventi; lo schema businesses rimane compatibile con l’editor.
- Superati 21 test JavaScript e 6 Python, compresi validazione dei riferimenti, URL non sicuri, compatibilità degli archivi precedenti e conservazione della rubrica durante il recupero RSS. Archivio valido e build statica aggiornata; cache v14.
- Browser desktop: tre schede presenti, collegamenti verificati nel DOM, permanenza dopo il filtro “Questo weekend”, ricerca “nino rota”, assenza di collegamenti alle attività in Home e apertura corretta del vecchio hash. Nessun errore nella console.
- Browser a 390 px: schede su una colonna, pagina larga 390 px senza scorrimento orizzontale, navigazione mobile e apertura della proposta evento funzionanti. Anteprima ripristinata al viewport ordinario.

## Orari farmacie PagineGialle — 2 dicembre 2026

- Consultate nel browser le sette ricerche DAYTIME dal 2 all’8 dicembre; confermati sei risultati locali nei feriali e sabato, uno domenica (Madonna della Vetrana) e uno all’Immacolata (Miccolis). I comuni vicini sono esclusi. Le ricerche contengono complessivamente 32 schede giornaliere.
- Eseguito il recupero reale con `scripts/update_pharmacies.py`; gli orari estratti coincidono con quelli mostrati nel browser, compresi sabato, cambio del 7 dicembre e festivo dell’8. Verificati i valori della timeline e la resa 23:59 → 24:00 della pagina originale. Indirizzi conservati; discrepanza Della Villa fra Via Papa Pio 59 e recapito Federfarma segnalata.
- Nuovo selettore per oggi e i sei giorni successivi. Fonte e controllo del 2 dicembre per gli orari PagineGialle; reperibilità e contatti della copia precedente mantengono il controllo del 1 dicembre. Nessun orario di una settimana esteso alle settimane successive; assenze dai risultati non convertite in chiusure.
- Aggiunto aggiornamento al workflow GitHub esistente, con massimo un recupero completo riuscito al giorno e conservazione della copia precedente in caso di errore. Nessuna pubblicazione o esecuzione remota effettuata.
- Superati 22 test JavaScript e 12 Python: date esatte e scadenza indipendente dalle reperibilità, esclusione dei comuni vicini, date/filtro incoerenti, intervalli invalidi e straordinari non gestiti, giorni mancanti, salvataggio dell’intera settimana e mantenimento dei dati dopo errore. Validazione archivio e build completate; cache v15.
- Browser desktop: controllati orari del sabato; l’8 dicembre mostra un solo orario PagineGialle e cinque assenze esplicite. Selezionando il 12 dicembre scompaiono tutti gli orari e i vecchi turni.
- Browser a 390 px: sette pulsanti leggibili e selezionabili, sei schede, pagina larga esattamente 390 px senza scorrimento orizzontale; domenica mostra un solo orario PagineGialle e cinque assenze. Nessun errore nella console; viewport ripristinato.

## Collegamento InfoAlert non funzionante — 2 dicembre 2026

- Confermata risposta HTTP 403 con titolo “HTTP Server Test Page” sul portale InfoAlert comunale. Il sito del Comune continua a collegarlo; il guasto riguarda il servizio esterno.
- Verificati nel browser il portale nazionale del Dipartimento della Protezione Civile e il collegamento al bollettino di criticità; la pagina contiene il bollettino con data di emissione e fasi previsionali. Il portale regionale provato non era accessibile (421), quindi non è stato usato come sostituto.
- Sostituito InfoAlert in Home, scheda Allerte meteo e Protezione Civile e fonte associata. La Home usa il link della scheda, evitando due indirizzi da aggiornare separatamente. Aggiunto collegamento agli avvisi del Comune, verificato con HTTP 200.
- Non viene riportato un livello di allerta locale corrente: viene richiesto di consultare validità e zone della Puglia nel bollettino. Le comunicazioni locali restano attribuite al Comune.
- Superati 22 test JavaScript, controllo sintassi, validazione dei contenuti e build. Nessun collegamento InfoAlert nei file pubblici aggiornati; cache v16.
- Browser: Home con entrambi i collegamenti corretti; ricerca “allerta” restituisce la scheda del bollettino con fonte e controllo del 02/12/2026. Nessun errore nella console.

## Noi Per e volontariato — 9 dicembre 2026

- Verificati sito ufficiale noiper.it, pagine Contatti e Collabora con noi e canali social indicati dall’associazione. Inseriti solo recapiti pubblicati; nessun vecchio requisito ISEE o orario presentato come attuale.
- Aggiunti menu Volontariato (Aiuto su mobile), richiamo in Home e pagina Noi Per OdV con attività, telefono, sede, email, iniziative e collegamenti per chiedere informazioni o collaborare. Scheda disponibile anche nella ricerca e nei preferiti. Nessun social incorporato o invio di moduli.
- Browser: ricerca “Noiper” e “Noi Per”, apertura da Home e preferiti, salvataggio e rimozione verificati; riferimenti e destinazioni dei link controllati. Corretto il rientro dalla ricerca quando il collegamento punta alla pagina già selezionata.
- Layout verificato al viewport ordinario e a 390 e 320 px, senza scorrimento orizzontale; menu mobile con sei voci. Nessun errore nella console.
- Superati 22 test JavaScript e 12 Python, validazione archivio, controllo sintassi e build statica. Cache offline aggiornata a v17.
- Sorgenti e build preparati per la pubblicazione tramite GitHub Actions.

## Anteprima Facebook — 9 dicembre 2026

- Individuata l’assenza di metadati Open Graph nell’HTML iniziale. Aggiunti titolo, descrizione, URL canonico e immagine HTTPS assoluta con formato, dimensioni e testo alternativo; inclusa la card Twitter.
- Creata copertina PNG RGB 1200×630 da stemma e illustrazione già presenti, senza nuove immagini di terzi. Generatore Pillow incluso nei sorgenti; nessuna dipendenza aggiunta al sito. Copertina controllata visivamente.
- Verificati con parser HTML i metadati statici, il percorso pubblico, le dimensioni del PNG e l’identità fra sorgente e copia nella build. Superati validazione dei contenuti, controllo sintassi del service worker e diff; cache v18.
- Facebook conserva una cache esterna: la comparsa sui post già pubblicati può richiedere una nuova acquisizione nel Debugger di condivisione e non è garantita dalla modifica del sito.

## Cloudflare Web Analytics — 9 dicembre 2026

- Predisposto il beacon module fornito dal gestore nella build pubblica, con il token pubblico configurato nella variabile GitHub Actions CLOUDFLARE_WEB_ANALYTICS_TOKEN. Il controllo Block Secrets ha rifiutato l’identificativo hardcoded: rimosso dai sorgenti e gestito tramite variabile di build, senza disabilitare il controllo. Nessun file di ambiente letto o aggiunto.
- Aggiornati la finestra “Il progetto, le fonti e la privacy” e README per dichiarare le richieste a Cloudflare e le statistiche aggregate. Preferiti, calendario e risultati dei quiz restano locali; nessun evento personalizzato aggiunto.
- Lo script esterno è escluso dalla cache offline; versione della cache v19. Editor e anteprima locale non includono il beacon. Il token viene controllato prima della generazione del markup.
- Browser locale: Home e informativa apribili senza errori. La ricezione e l’elaborazione delle statistiche vanno controllate nel pannello Cloudflare.
- Superati 22 test JavaScript e 15 Python: aggiunte verifiche della build senza statistiche, inclusione unica con identificativo fittizio e rifiuto di configurazioni non valide prima di scrivere file. Validazione dati e build completate.
