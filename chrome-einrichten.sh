#!/bin/bash
# Einmalig in der Google Cloud Shell ausführen, Anleitung in docs/chrome-store.md.
# Legt ein Dienstkonto an, mit dem sich nur die Abläufe dieses GitHub-Projekts (main und Releases) anmelden können.
# Es entsteht kein Schlüssel und kein Passwort. Mehrmals ausführen schadet nicht.
set -euo pipefail

repo_id=1507934576 # alxoe/bibbot-plus, die Nummer bleibt auch bei einer Umbenennung
project=${1:-}

if [ -z "$project" ]; then
  project=$(gcloud projects list --filter='projectId:bibbot-plus-*' --format='value(projectId)' --limit=1)
fi
if [ -z "$project" ]; then
  project="bibbot-plus-$RANDOM$RANDOM"
  gcloud projects create "$project" --name='BibBot Plus'
fi
echo "Google-Cloud-Projekt: $project"

gcloud services enable chromewebstore.googleapis.com iam.googleapis.com \
  iamcredentials.googleapis.com sts.googleapis.com --project="$project"

account="chrome-store@$project.iam.gserviceaccount.com"
in_project=(--project="$project")
in_pool=("${in_project[@]}" --location=global --workload-identity-pool=github)

gcloud iam service-accounts describe "$account" "${in_project[@]}" >/dev/null 2>&1 ||
  gcloud iam service-accounts create chrome-store "${in_project[@]}" --display-name='Chrome Web Store'

gcloud iam workload-identity-pools describe github "${in_project[@]}" --location=global >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools create github "${in_project[@]}" --location=global --display-name=GitHub

gcloud iam workload-identity-pools providers describe bibbot-plus "${in_pool[@]}" >/dev/null 2>&1 ||
  gcloud iam workload-identity-pools providers create-oidc bibbot-plus "${in_pool[@]}" \
    --issuer-uri=https://token.actions.githubusercontent.com \
    --attribute-mapping='google.subject=assertion.sub,attribute.repository_id=assertion.repository_id' \
    --attribute-condition="assertion.repository_id == '$repo_id' && (assertion.ref == 'refs/heads/main' || assertion.ref.startsWith('refs/tags/'))"

number=$(gcloud projects describe "$project" --format='value(projectNumber)')
pool="projects/$number/locations/global/workloadIdentityPools/github"

# Ein neues Dienstkonto ist manchmal erst nach einigen Sekunden überall bekannt
for attempt in 1 2 3 4 5 6; do
  gcloud iam service-accounts add-iam-policy-binding "$account" "${in_project[@]}" \
    --role=roles/iam.workloadIdentityUser \
    --member="principalSet://iam.googleapis.com/$pool/attribute.repository_id/$repo_id" >/dev/null && break
  [ "$attempt" = 6 ] && exit 1
  sleep 10
done

cat <<END

Fertig. Diese beiden Werte brauchst du gleich:

CHROME_SERVICE_ACCOUNT
$account

CHROME_IDENTITY_PROVIDER
$pool/providers/bibbot-plus
END
