#!/bin/sh
# Avvio del container: sistema i permessi dei dati (le installazioni fatte prima giravano
# come root) e poi avvia NoStream come utente «node», non come root.
set -e
if [ "$(id -u)" = "0" ]; then
  mkdir -p /app/data
  chown node:node /app /app/data
  chown -R node:node /app/data
  if [ -f /app/config.json ]; then chown node:node /app/config.json; fi
  exec su-exec node "$@"
fi
exec "$@"
