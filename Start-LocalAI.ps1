param([string]$ModelRoot='D:\Ponyatno-AI')
$ErrorActionPreference='Stop'
$root=$PSScriptRoot
$exe=Join-Path $ModelRoot 'runtime\llama-server.exe'
if(!(Test-Path -LiteralPath $exe)){Write-Host 'Portable llama.cpp is not installed. Use Install-LocalAI.ps1.';return}
$specs=@(
 @{id='qwen3-4b';file='Qwen3-4B-Q4_K_M.gguf';bytes=2497280640;port=4341;threads=4},
 @{id='qwen3-1.7b';file='Qwen3-1.7B-Q4_K_M.gguf';bytes=1282439264;port=4342;threads=3}
)
foreach($s in $specs){
 $model=Join-Path (Join-Path $ModelRoot 'models') $s.file
 if(!(Test-Path -LiteralPath $model) -or (Get-Item -LiteralPath $model).Length -ne $s.bytes){Write-Output ($s.id+': weights not ready');continue}
 $existing=Get-NetTCPConnection -State Listen -LocalPort $s.port -ErrorAction SilentlyContinue | Select-Object -First 1
 if($existing){$proc=Get-CimInstance Win32_Process -Filter ('ProcessId='+$existing.OwningProcess);if($proc.Name -eq 'llama-server.exe' -and $proc.CommandLine -match [regex]::Escape($s.id)){Write-Output ($s.id+': already listening');continue};Write-Warning ('Port '+$s.port+' occupied by another process; skipped.');continue}
 $args=@('-m',$model,'--alias',$s.id,'--host','127.0.0.1','--port',[string]$s.port,'-ngl','0','-c','2048','-np','1','-t',[string]$s.threads,'--reasoning-budget','0','--no-webui','--timeout','90')
 $p=Start-Process -FilePath $exe -ArgumentList $args -WorkingDirectory (Split-Path $exe) -WindowStyle Hidden -RedirectStandardOutput (Join-Path $root ('logs\'+$s.id+'-stdout.log')) -RedirectStandardError (Join-Path $root ('logs\'+$s.id+'-stderr.log')) -PassThru
 $ready=$false;for($i=0;$i -lt 60;$i++){if($p.HasExited){break};try{$r=Invoke-RestMethod ('http://127.0.0.1:'+$s.port+'/health') -TimeoutSec 2;if($r.status -eq 'ok'){$ready=$true;break}}catch{};Start-Sleep 1}
 if($ready){Write-Output ($s.id+': ready 127.0.0.1:'+$s.port)}else{Write-Warning ($s.id+': startup not confirmed; see logs.')}
}

