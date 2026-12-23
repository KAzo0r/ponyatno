param([switch]$NoBrowser)
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
Set-Location $root
$api='http://127.0.0.1:4322/api/health'
$web='http://127.0.0.1:4321/'
function Is-Up($url){try{return ((Invoke-WebRequest -Uri $url -TimeoutSec 2 -UseBasicParsing).StatusCode -eq 200)}catch{return $false}}
function Wait-Up($url){for($i=0;$i -lt 45;$i++){if(Is-Up $url){return};Start-Sleep 1};throw "Service did not start: $url. Check logs."}
$pg=Join-Path $root '.local\postgres-runtime\native\bin\pg_ctl.exe'
$database=Join-Path $root '.local\db'
if((Test-Path -LiteralPath $pg)-and(Test-Path -LiteralPath (Join-Path $database 'PG_VERSION'))){
 & $pg -D $database status|Out-Null
 if($LASTEXITCODE -ne 0){& $pg -D $database -l (Join-Path $root 'logs\postgres-runtime.log') -o '-p 55442 -h 127.0.0.1' -w start;if($LASTEXITCODE -ne 0){throw 'PostgreSQL start failed'}}
}
if(!(Test-Path -LiteralPath "$root\backend\.env")){throw 'Copy .env.example to backend\.env and configure PostgreSQL per README.'}
if(!(Test-Path -LiteralPath "$root\backend\node_modules")){Push-Location "$root\backend";npm ci --no-audit --no-fund;if($LASTEXITCODE -ne 0){throw 'Backend install failed'};npm run db:generate;if($LASTEXITCODE -ne 0){throw 'Prisma generate failed'};Pop-Location}
if(!(Test-Path -LiteralPath "$root\frontend\node_modules")){Push-Location "$root\frontend";npm ci --no-audit --no-fund;if($LASTEXITCODE -ne 0){throw 'Frontend install failed'};Pop-Location}
if(!(Test-Path -LiteralPath "$root\backend\dist\main.js")){Push-Location "$root\backend";npm run build;if($LASTEXITCODE -ne 0){throw 'Backend build failed'};Pop-Location}
if(!(Test-Path -LiteralPath "$root\frontend\dist\index.html")){Push-Location "$root\frontend";npm run build;if($LASTEXITCODE -ne 0){throw 'Frontend build failed'};Pop-Location}
if(Test-Path -LiteralPath (Join-Path $root 'Start-LocalAI.ps1')){
 $configured=Select-String -LiteralPath "$root\backend\.env" -Pattern '^LOCAL_LLM_(PRIMARY|FALLBACK)_URL=http://127\.0\.0\.1:434[12]/v1$' -Quiet
 if($configured){try{& (Join-Path $root 'Start-LocalAI.ps1')}catch{Write-Warning 'Local AI did not start; prepared lessons remain available.'}}
}
if(!(Is-Up $api)){
 Push-Location "$root\backend";npm run migrate;if($LASTEXITCODE -ne 0){throw 'Migration failed'};Pop-Location
 Start-Process -FilePath 'node.exe' -ArgumentList 'dist/main.js' -WorkingDirectory "$root\backend" -WindowStyle Hidden -RedirectStandardOutput "$root\logs\backend-live.log" -RedirectStandardError "$root\logs\backend-live-error.log"
 Wait-Up $api
}
if(!(Is-Up $web)){
 Start-Process -FilePath 'node.exe' -ArgumentList 'node_modules/vite/bin/vite.js','preview','--host','127.0.0.1','--port','4321','--strictPort' -WorkingDirectory "$root\frontend" -WindowStyle Hidden -RedirectStandardOutput "$root\logs\frontend-live.log" -RedirectStandardError "$root\logs\frontend-live-error.log"
 Wait-Up $web
}
Write-Host "Ponyatno is ready: $web" -ForegroundColor Green
if(!$NoBrowser){Start-Process $web}

