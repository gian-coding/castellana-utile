#!/bin/zsh
cd -- "${0:A:h}" || exit 1
if ! command -v python3 >/dev/null 2>&1; then
  print "Serve Python 3 per avviare l’anteprima locale. Il sito pubblicato non richiede installazioni."
  read -r "?Premi Invio per chiudere."
  exit 1
fi
python3 scripts/serve.py
