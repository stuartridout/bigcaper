#!/usr/bin/env bash
# Makes the hosting for bigcapergames.com on Azure, or brings it back into line with main.bicep. Safe to run again.
#
#   BIGCAPER_SUBSCRIPTION=<id> ./infra/provision.sh            makes it, and writes infra/deploy.json
#   BIGCAPER_SUBSCRIPTION=<id> ./infra/provision.sh --look     says what would change, and changes nothing
#   BIGCAPER_SUBSCRIPTION=<id> ./infra/provision.sh --domain   asks Azure for the domain, and says which records GoDaddy needs
#
# Sign in first, with az login --use-device-code. It works on one resource group, bigcaper-prod, and has no name for any
# other. Flummox and GOAT or BUST are in the same subscription.
#
# This repo's public. The subscription's id never goes in it.
set -euo pipefail
cd "$(dirname "$0")"

RG=bigcaper-prod SITE=bigcaper-swa DOMAIN=bigcapergames.com LOCATION=uksouth REPO=stuartridout/bigcaper OWNER_ID=6738750 REPO_ID=1518729086

: "${BIGCAPER_SUBSCRIPTION:?the id of the subscription it goes in}"
[ "$(az account show --query id -o tsv)" = "$BIGCAPER_SUBSCRIPTION" ] || { echo "az is set to a different subscription. Stopping." >&2; exit 1; }
az account get-access-token -o none
say() { printf '\n==> %s\n' "$*"; }

if [ "${1:-}" = --domain ]; then
  has() { az staticwebapp hostname list -g $RG -n $SITE --query "[?name=='$1'].status | [0]" -o tsv; }
  say "$DOMAIN"
  [ -n "$(has $DOMAIN)" ] || az staticwebapp hostname set -g $RG -n $SITE --hostname $DOMAIN --validation-method dns-txt-token --no-wait -o none
  for _ in $(seq 30); do
    token=$(az staticwebapp hostname show -g $RG -n $SITE --hostname $DOMAIN --query validationToken -o tsv 2>/dev/null || true)
    [ -z "$token" ] || break; sleep 5
  done
  host=$(az staticwebapp show -g $RG -n $SITE --query defaultHostname -o tsv)
  ip=$(az rest --method get --url "https://management.azure.com/subscriptions/$BIGCAPER_SUBSCRIPTION/resourceGroups/$RG/providers/Microsoft.Web/staticSites/$SITE?api-version=2023-12-01" --query properties.stableInboundIP -o tsv)
  printf 'TXT    @    %s\nA      @    %s\nCNAME  www  %s\n' "${token:-(done already)}" "$ip" "$host"
  if [ "$(curl -fsS -m 10 "https://dns.google/resolve?name=www.$DOMAIN&type=CNAME" | jq -r '.Answer[0].data // ""')" = "$host." ]; then
    [ -n "$(has www.$DOMAIN)" ] || az staticwebapp hostname set -g $RG -n $SITE --hostname www.$DOMAIN --no-wait -o none
  else echo "www doesn't point here yet. Add that record, then run this again."; fi
  say "what Azure says about them"
  az staticwebapp hostname list -g $RG -n $SITE --query '[].{address:name, status:status, error:errorMessage}' -o table
  exit
fi

say "$RG in $(az account show --query name -o tsv)"
if [ "$(az group exists -n $RG)" != true ]; then
  [ "${1:-}" != --look ] || { echo "It isn't there yet, so there's nothing to compare with. Everything would be new."; exit; }
  az group create -n $RG -l $LOCATION --tags app=big-caper-games -o none
fi

# GitHub signs newer repos with their permanent numbers as well as their names
subjects=$(jq -nc --arg r "$REPO" --arg o "$OWNER_ID" --arg i "$REPO_ID" '["repo:\($r):environment:production", ($r | split("/") | "repo:\(.[0])@\($o)/\(.[1])@\($i):environment:production")]')

if [ "${1:-}" = --look ]; then
  say "what would change"
  exec az deployment group what-if -g $RG -f main.bicep -p deploySubjects="$subjects" --exclude-change-types NoChange Ignore
fi

say "the hosting"
out=$(az deployment group create -g $RG -n site -f main.bicep -p deploySubjects="$subjects" --query properties.outputs -o json)

say "infra/deploy.json, for the deploy to read. Neither of these two is a secret. Commit it"
jq -n --argjson o "$out" --arg t "$(az account show --query tenantId -o tsv)" '{tenantId: $t, clientId: $o.clientId.value}' | tee deploy.json
echo "its own address: https://$(jq -r .hostname.value <<<"$out")"
