$ErrorActionPreference = 'Stop'
Set-Location (Join-Path $PSScriptRoot '..')
$env:MYSQL_PORT = '33307'
$env:API_PORT = '18080'
$env:SHOP_PORT = '13000'
$env:DESK_PORT = '13001'
$env:SHOP_URL = 'http://127.0.0.1:13000'
$env:DESK_URL = 'http://127.0.0.1:13001'

function Assert-SideBExit {
    if ($LASTEXITCODE -ne 0) { throw "Verification step failed with exit code $LASTEXITCODE" }
}

npm ci --no-audit --no-fund
Assert-SideBExit
npm run lint
Assert-SideBExit
npm test
Assert-SideBExit
npm run build
Assert-SideBExit
npx playwright install chromium
Assert-SideBExit
docker compose -p side-b-qa up --build --wait
Assert-SideBExit
try {
    node tests/collection.mjs
    Assert-SideBExit
    npm run e2e
    Assert-SideBExit
    node ../side-b-api/scripts/last-copy.mjs --qa
    Assert-SideBExit
} finally {
    docker compose -p side-b-qa stop
}
