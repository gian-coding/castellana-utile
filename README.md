# Castellana Utile

Una web app indipendente per Castellana Grotte: servizi, avvisi, eventi, luoghi, farmacie, calendari della raccolta e quiz locali. HTML, CSS e JavaScript standard, senza framework o dipendenze da installare. Installabile come PWA; progettata per GitHub Pages e aggiornamenti tramite GitHub Actions.

La grafica si ispira a un giornale di paese e ai manifesti stampati: testata orizzontale, caratteri grandi, blu e argento come base identitaria, con accenti di terracotta, ocra e verde salvia, cartoline illustrate e schede da bacheca. Illustrazioni, texture e icone sono risorse locali; non vengono caricati font o immagini da servizi esterni.

## Aprila subito sul Mac

Fai doppio clic su **Avvia Castellana.command**. Si aprono il terminale del server e il browser. Lascia il terminale aperto mentre usi l’anteprima; Ctrl+C chiude il server.

In alternativa, nel terminale:

```sh
cd ~/Desktop/castellana-utile
python3 scripts/serve.py
```

Richiede Python 3.10 o superiore (sul computer di sviluppo è stato usato Python 3.13). L’indirizzo iniziale è `http://127.0.0.1:8765/`; se occupato viene scelta una delle nove porte successive. Il server ascolta solo sul computer locale. Il telefono non può raggiungere questo indirizzo: per usarla dal telefono pubblicala in HTTPS.

Non aprire `index.html` con un semplice doppio clic: i moduli JavaScript e i dati JSON richiedono il server HTTP. Il sito pubblicato funziona senza Python sul dispositivo dell’utente.

## Cosa funziona

- Home con servizi prioritari, avvisi e percorsi di scoperta.
- Ricerca unica per parole, accenti e parole chiave tra servizi, luoghi, eventi, associazioni e avvisi.
- Servizi con filtri per categoria e collegamenti ufficiali.
- Volontariato: sezione Noi Per OdV con dispensa sociale, recupero alimentare, contatti pubblici e link per collaborare. Riferimenti verificati il 9 dicembre 2026 sul sito ufficiale noiper.it; nessun modulo o social incorporato.
- Preferiti conservati nel browser, senza account.
- Farmacie: sei schede con contatti Federfarma, sette ricerche giornaliere PagineGialle (2–8 dicembre 2026 nella copia iniziale) e reperibilità separata da FarmacieDiTurno.org (1–11 dicembre 2026). Pulsanti per i prossimi sette giorni, fonti e date esplicite; le date non coperte non mostrano turni vecchi.
- Raccolta: dieci profili Multiservizi con esposizione e ritiro distinti, PDF e mappe delle zone, gestione separata delle alternanze quindicinali di carta e vetro.
- Quiz delle vie: 339 nomi OpenStreetMap del territorio comunale, due modalità (tocca la via / scrivi il nome), filtri centro-agro, giri da 10, 25 o tutte le vie. Mappa muta locale con edifici, ferrovia, aree verdi e 12 riferimenti tra municipio, villa Tacconi e chiese. Zoom, trascinamento, pinch e tastiera.
- “Quante ne sai di Castellana?”: 33 domande documentate, categorie, spiegazione e fonte per ogni risposta. Entrambi i quiz includono risultati, ripasso degli errori e record locali.
- Rimane disponibile il calendario personale manuale: assume esposizione la sera precedente e va usato solo quando corrisponde alla propria guida.
- Esportazione dei promemoria della raccolta per le quattro settimane successive in formato `.ics`. Festività ed eccezioni non sono dedotte automaticamente.
- Eventi approvati, filtri Oggi/Questo weekend, gestione degli eventi su più giorni e promemoria per l’intera giornata in formato `.ics`.
- Proposte di eventi e attività scaricabili come JSON: nessun invio esterno.
- Editor locale `admin.html`: importa, modifica, valida e scarica l’archivio da pubblicare.
- Manifest, icone PWA e service worker per consultare l’ultima copia del sito senza connessione, dopo una prima visita online completata.
- Navigazione desktop e mobile, scorciatoia `/` per la ricerca, rispetto della preferenza di movimento ridotto.

## Dati reali e integrazioni ancora aperte

I collegamenti iniziali sono stati controllati sul sito del Comune il **1 dicembre 2026**. Le notizie sono importate dal feed RSS ufficiale, conservando la data di pubblicazione originale. Durante la verifica sono stati recuperati cinque avvisi.

Turni e calendari sono copie datate delle fonti, non un flusso in tempo reale. I turni derivano da farmaciediturno.org e la colonna “Turno + Apertura” non è equivalente a un turno esclusivo; * indica reperibilità. Le discrepanze nei contatti sono visibili. I calendari Multiservizi richiedono verifica delle festività; l’alternanza quindicinale non viene inventata, e il vetro urbano resta da confermare dopo gli avvisi del 2025. Prezzi dei carburanti, livelli di allerta e disponibilità dei trasporti si consultano alla fonte. Il calendario eventi parte vuoto; la directory attività è temporaneamente nascosta dalla parte pubblica. Il calendario comunale consultato durante lo sviluppo non riportava eventi futuri.

Le schede mostrano fonte e data di controllo. Dopo 90 giorni la data appare come “Da ricontrollare”. Le notizie mantengono la data originale: non diventano recenti quando si aggiorna il sito. Le illustrazioni SVG sono originali del progetto, non fotografie dei luoghi.

## Come modificare i contenuti

Apri **Gestisci contenuti** dal fondo della web app. L’editor lavora nel browser e non ha privilegi per scrivere nel sito online. La presenza della pagina pubblica non consente agli utenti di pubblicare modifiche.

1. Modifica o importa l’archivio JSON.
2. Controlla gli errori con il pulsante dedicato.
3. Scarica `site.json` validato.
4. Sostituisci il file `data/site.json` nel progetto.
5. Ricarica la pagina per vedere i cambiamenti locali. Per il sito online pubblica il nuovo file nel repository.

Una proposta importata richiede l’aggiunta della relativa fonte nell’elenco `sources`, il collegamento tramite `sourceId` e la verifica dei dati. Gli eventi con `approved: false` restano esclusi dalle viste pubbliche e dalla ricerca. Imposta `approved: true` solo dopo la verifica. Lo schema `businesses` resta compatibile con l’editor, ma le attività non sono mostrate nel sito.

L’editor non conserva automaticamente una bozza persistente: scarica il documento prima di chiudere. I preferiti e il calendario personale possono essere esportati o cancellati dalla finestra **Progetto e fonti**.

## Aggiornamento automatico delle fonti

```sh
python3 scripts/update_data.py
```

Lo script legge esclusivamente l’archivio pubblico e consulta i due feed RSS elencati dal Comune:

- `https://www.comune.castellanagrotte.ba.it/it/news/feed`
- `https://www.comune.castellanagrotte.ba.it/it/eventi/feed`

Le notizie con una data valida vengono importate in `news`. Gli elementi del feed eventi vengono salvati in `eventSuggestions`: un feed può riportare la data di pubblicazione, che non prova la data dell’evento. Le proposte vanno trasformate editorialmente in voci `events` con data verificata e approvazione.

Se una fonte fallisce, lo script conserva gli ultimi contenuti e la data di successo precedente; registra lo stato in `updates` e termina con codice 1. Feed news vuoti o non validi non cancellano gli avvisi precedenti. I feed hanno un limite di 2 MB e un timeout; nessuna libreria esterna è necessaria.

Su alcuni Python macOS il certificato del sito può non essere verificabile per mancanza di CA locali. In quel caso viene tentato il recupero con `curl` del sistema, mantenendo attiva la verifica HTTPS e senza caricare configurazioni personali di curl. Se anche quel tentativo fallisce, i dati precedenti restano disponibili. Non vengono disattivati controlli TLS.

## Pubblicazione gratuita su GitHub Pages

Nessuna pubblicazione viene eseguita dagli script locali di avvio o build. Il workflow incluso si attiva soltanto dopo che il progetto viene caricato su GitHub.

1. Crea un repository **pubblico** con branch `main` e carica i sorgenti, inclusa `.github/workflows/publish.yml`. Escludi `_site`, cache e file locali.
2. In **Settings → Pages → Build and deployment → Source** scegli **GitHub Actions**.
3. Consenti al workflow i permessi necessari per salvare `data/site.json` e pubblicare Pages. Repository con regole di protezione potrebbero richiedere una configurazione dedicata.
4. Avvia il workflow “Aggiorna e pubblica Castellana Utile” dalla scheda Actions, oppure esegui un push su `main`.
5. Il sito sarà disponibile al sottodominio gratuito assegnato da GitHub.

Il workflow verifica il codice, aggiorna i feed e gli orari PagineGialle, salva i dati e prepara un artefatto con soli file pubblici. Gli orari vengono recuperati al massimo una volta al giorno dopo un aggiornamento completo riuscito; una fonte non disponibile può essere ritentata nelle esecuzioni successive. Sono previste tre esecuzioni programmate al giorno, in UTC. GitHub può ritardare o disabilitare le esecuzioni programmate dei repository inattivi: controlla la scheda Actions. Gli aggiornamenti non sono in tempo reale.

I percorsi relativi e lo scope del service worker supportano anche una pubblicazione sotto `utente.github.io/nome-repository/`. Nessuna chiave API, dominio acquistato o servizio a pagamento è richiesto. Si applicano limiti e condizioni del piano gratuito del provider; non attivare prodotti a pagamento.

## Verifiche e build

I test JavaScript richiedono Node.js 20 o superiore. Non serve `npm install`.

```sh
node --test tests/*.test.mjs
python3 -m unittest discover -s tests -p 'test_*.py'
python3 scripts/validate_data.py
python3 scripts/build_site.py
```

La build produce `_site/`, contenente solo l’app pubblica, i dati e le risorse grafiche. Gli script Python, i test e il launcher non vengono inclusi nella pubblicazione. Non occorre compilare JavaScript o CSS.

Prima di rilasciare modifiche alla cache offline, incrementa la versione `CACHE` in `sw.js`. Verifica la nuova versione con una visita online prima di provare l’offline.

## Struttura

```text
index.html, styles.css, app.js    Interfaccia e funzionalità
core.js                          Ricerca, date, calendari e validazione
admin.html, admin.js             Editor locale dell’archivio
data/site.json                   Servizi, notizie e contenuti editoriali
data/services.json               Farmacie e dieci calendari con fonti
data/streets.json                Mappa vettoriale locale OSM, licenza ODbL
data/trivia.json                 Domande, spiegazioni e fonti del quiz
extras.js, extras.css             Pagine servizi e quiz
local-map.js, quiz-core.js        Mappa interattiva e regole di gioco
services-core.js                 Date dei turni ed esposizioni della raccolta
scripts/import_osm.py             Importazione riproducibile da XML OSM
assets/                          Icone e illustrazioni locali
manifest.webmanifest, sw.js      Installazione e consultazione offline
scripts/serve.py                 Anteprima locale
scripts/update_data.py           Raccolta dei feed pubblici
scripts/validate_data.py         Controllo dell’archivio
scripts/build_site.py            Preparazione dei file per Pages
tests/                           Test delle funzioni e dei feed
.github/workflows/publish.yml    Verifiche, aggiornamento e pubblicazione
```

## Privacy e limiti

Non è richiesto un account ai visitatori e non vengono usati cookie applicativi o font esterni. Preferiti, calendario e record dei quiz restano nel browser; il codice dell’app non li invia al servizio di statistiche. La pagina pubblica carica Cloudflare Web Analytics per statistiche aggregate di utilizzo e prestazioni: vengono effettuate richieste automatiche a Cloudflare oltre a quelle verso l’hosting dell’app. Secondo la documentazione del servizio, le misure non usano cookie, localStorage o fingerprinting per identificare i visitatori. I fornitori di hosting possono registrare accessi tecnici. I collegamenti esterni aprono servizi con condizioni proprie.

Il sito è indipendente, non è un canale ufficiale del Comune e non sostituisce i servizi di emergenza. Non contiene notifiche push, invio email, ricezione centralizzata delle proposte o sincronizzazione dei preferiti tra dispositivi. Queste funzioni richiederebbero ulteriori scelte architetturali. I promemoria `.ics` si importano nel proprio calendario; non sono notifiche inviate dal sito.

## Manutenzione dei nuovi dati

`admin.html` modifica esclusivamente `data/site.json`. I dataset `services.json`, `streets.json` e `trivia.json` si aggiornano nei rispettivi file, dopo verifica delle fonti. Il job RSS non aggiorna i turni delle farmacie: oltre l’11 dicembre 2026 vanno importati nuovi dati per mostrare altri turni. Le date di controllo non vanno cambiate senza una verifica reale. Nessun parser deduce il turno esclusivo dalla fascia combinata del fornitore.

La mappa è un’estrazione OpenStreetMap del 1 dicembre 2026 per il confine comunale, relazione 40791. Comprende 339 nomi su strade che intersecano il territorio; i segmenti con lo stesso nome sono raggruppati. Non è lo stradario ufficiale e può contenere omissioni o varianti. Il filtro centro/agro è soltanto un filtro del gioco, basato sulla vicinanza al centro; non corrisponde alle zone dei rifiuti.

Per rigenerare la mappa, procurare dal servizio OSM i file XML `boundary-full.xml` (relazione 40791/full) e `tile-*.xml` per piccoli riquadri che coprano il comune, rispettando i limiti e le condizioni del servizio. Eseguire `python3 scripts/import_osm.py DIRECTORY_XML --date YYYY-MM-DD`. Nessuna chiamata OSM avviene durante le partite. Dati cartografici © OpenStreetMap contributors, distribuiti sotto ODbL 1.0; il JSON scaricabile conserva fonte e licenza.

Il sito non effettua chiamate a servizi di mappe esterni. La mappa locale pesa circa 1,9 MB e viene inclusa nella cache offline con gli altri dataset. Per usare i quiz offline occorre completare una prima visita online e il salvataggio del service worker. I collegamenti alle fonti e ai PDF richiedono connessione.

Le date della fase quindicinale sono facoltative e distinte per carta e vetro. Devono essere date di ritiro confermate nel giorno previsto dalla guida. Il vetro del centro abitato resta sempre “da verificare” in assenza di una validazione dell’ambito attuale degli avvisi. Non vengono generati promemoria automatici dai profili incerti.

La foto della Grave fornita dall’utente è stata rielaborata localmente in `assets/grave-illustrata.png`, con forme semplificate, palette limitata e una leggera grana da stampa. L’immagine della Home è inclusa nel sito e nella cache offline; non richiede generatori o API a pagamento. Su telefono viene mostrata sotto al titolo con il suo taglio orizzontale, per mantenere visibili la volta e l’albero.

## Stemma del progetto

Il nuovo stemma illustrato fornito dall’utente è in `assets/stemma-castellana-utile.png`. È usato nella testata del sito e dell’editor, nella favicon e nelle icone installabili. Sostituisce il precedente stemma comunale, che non è più distribuito con il sito. Lo sfondo dell’immagine è trasparente e le proporzioni sono preservate.

Le icone derivate si rigenerano con `python3 scripts/generate_icons.py`; questo strumento grafico richiede Pillow, mentre il sito e il server di anteprima non hanno nuove dipendenze.

## Eventi e associazioni locali — 2 dicembre 2026

Eventi include una rubrica sempre visibile con ViviCastellanaGrotte (indice eventi e Facebook), Associazione Musicale Culturale “Nino Rota” e Circolo Pivot (Facebook). I collegamenti sono stati controllati direttamente il 2 dicembre 2026. Le schede sono in `data/site.json`, elenco facoltativo `eventSources`, con fonte, data di controllo, descrizione e collegamenti HTTPS. Si possono modificare anche nell’editor JSON; l’aggiornamento RSS le conserva. Non vengono incorporati widget o feed social.

La rubrica raccoglie riferimenti, non importa automaticamente appuntamenti. Le date degli eventi restano nell’elenco `events` e richiedono verifica e approvazione. Facebook può chiedere l’accesso per vedere i contenuti completi. Le pagine esterne richiedono connessione.

“Attività locali” è rimossa da navigazione, Home, ricerca e salvati. Il vecchio indirizzo `#attivita` mostra Eventi. Lo schema dati resta disponibile per una futura riattivazione.

## Orari PagineGialle — 2 dicembre 2026

Il dataset `pharmacies.pagineGialle` in `data/services.json` contiene sette date esatte, dal 2 all’8 dicembre 2026, con 32 schede giornaliere complessive. Ogni giorno conserva URL di ricerca, data del controllo e schede restituite con denominazione, indirizzo e orari pubblicati. Domenica e Immacolata non vengono ricavate ripetendo uno schema settimanale. Il selettore rapido mostra sempre oggi e i sei giorni successivi: le date senza copia valida restano esplicitamente non disponibili.

Per aggiornare gratuitamente:

```sh
python3 scripts/update_pharmacies.py
```

Lo script consulta sette pagine HTML pubbliche, una per data a partire da oggi in Italia, con il filtro `DAYTIME` selezionabile sul sito. Evita il filtro `NOWOPEN`, dipendente dall’ora. Legge la timeline usata dalle schede pubbliche, controlla la data selezionata e i giorni effettivamente offerti dal sito, riconosce le sei schede locali tramite URL e indirizzo e scarta i comuni limitrofi. Il marcatore 23:59 della timeline viene visualizzato come 24:00, come nella pagina PagineGialle; il valore originario resta in `intervalsAsProvided`.

Se un giorno manca nella timeline o la scheda non compare, non viene creata una chiusura. Se una risposta è invalida, manca una delle sei farmacie nell’intero periodo, compaiono orari straordinari in un formato non gestito o una fonte non risponde, l’intera copia precedente rimane con le date originali. L’esito è in `pharmacies.pagineGialleUpdate`. Non vengono aggregate fasce di giorni diversi. È possibile usare `--start AAAA-MM-GG` per una prima data diversa, purché offerta dal sito, oppure `--force` per ripetere un controllo già riuscito nello stesso giorno.

Il workflow GitHub esistente include questo aggiornamento e conserva anche `data/services.json`. Nessun job remoto è stato avviato o pubblicato durante lo sviluppo. Il launcher locale non avvia un aggiornamento periodico. Non servono librerie aggiuntive, account o chiavi API. La consultazione dell’app usa la copia locale e non contatta PagineGialle finché non si apre un collegamento esterno.

Gli orari PagineGialle possono includere reperibilità o turno e non provano che il banco sia accessibile senza chiamata per tutta la fascia. Le indicazioni di reperibilità contrassegnate da * restano attribuite separatamente a FarmacieDiTurno.org e non vengono prolungate con i nuovi orari. “Confronta l’altra fonte” conserva visibili le differenze senza mescolare i dati. Per Della Villa è segnalata anche la sede PagineGialle in Via Papa Pio 59, diversa dal recapito Federfarma salvato.

## Collegamento allerte corretto — 2 dicembre 2026

Il portale InfoAlert comunale mostrava “HTTP Server Test Page” con codice HTTP 403, pur essendo ancora collegato dalla Home del Comune. È stato sostituito nella Home, nei servizi e nelle fonti con il bollettino nazionale del Dipartimento della Protezione Civile, verificato nel browser: `https://mappe.protezionecivile.gov.it/it/mappe-rischi/bollettino-di-criticita/`. La scheda Home usa ora il medesimo URL salvato nella scheda del servizio. È presente anche il collegamento agli avvisi del Comune per le comunicazioni locali. Non viene dedotto o memorizzato un livello di allerta attuale: il lettore deve consultare data di validità e zone della Puglia alla fonte.

## Anteprima dei link condivisi

`index.html` include i metadati Open Graph e Twitter, disponibili nel primo HTML anche senza JavaScript. L’immagine pubblica `assets/anteprima-social-v1.png` è una composizione 1200×630 dello stemma e dell’illustrazione già usati sul sito. Per rigenerarla: `python3 scripts/generate_social_image.py` (Pillow e Georgia/Arial su macOS oppure DejaVu su Linux).

Facebook conserva una propria cache: dopo una modifica usa il [Debugger di condivisione](https://developers.facebook.com/tools/debug/) sul link del sito e richiedi una nuova acquisizione. L’aggiornamento dei post già pubblicati dipende da Facebook e non è garantito dalla sola modifica dei metadati.

## Statistiche gratuite Cloudflare

La build di pubblicazione inserisce una sola volta il beacon fornito dal gestore alla fine del body. L’identificativo pubblico del sito è configurato nella variabile di repository GitHub Actions `CLOUDFLARE_WEB_ANALYTICS_TOKEN`, passata al solo step di build. Il sorgente contiene soltanto un segnaposto: senza la variabile, la build e l’anteprima locale non includono statistiche. Non vengono letti file di ambiente. Il token è un identificativo destinato all’HTML pubblico, non una credenziale API segreta; non richiede servizi a pagamento. `admin.html` non include il beacon.

Le statistiche si consultano nell’account Cloudflare del gestore, sezione Web Analytics; partono dall’attivazione e possono essere incomplete con blocchi del browser, assenza di connessione o filtri del servizio. È l’integrazione standard: non vengono aggiunti eventi personalizzati, termini di ricerca, preferiti o risposte ai quiz. Il sito usa rotte hash (`#farmacie`, `#giochi`): l’integrazione non configura un conteggio distinto di ciascuna sezione e non va presentata come analisi dettagliata delle partite o dei clic.

Lo script esterno non viene incluso nella cache offline del service worker; un suo mancato caricamento non impedisce l’uso dell’app. I dati e la versione dello script remoto sono gestiti da Cloudflare. Riferimenti: [Web Analytics](https://www.cloudflare.com/web-analytics/) e [privacy Cloudflare](https://www.cloudflare.com/privacypolicy/).
