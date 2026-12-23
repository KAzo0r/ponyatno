$ErrorActionPreference='Stop'
foreach($port in 4341,4342){
 $c=Get-NetTCPConnection -State Listen -LocalPort $port -ErrorAction SilentlyContinue|Select-Object -First 1
 if(!$c){continue};$p=Get-CimInstance Win32_Process -Filter ('ProcessId='+$c.OwningProcess)
 if($p.Name -eq 'llama-server.exe' -and $p.ExecutablePath -eq 'D:\Ponyatno-AI\runtime\llama-server.exe' -and $p.CommandLine -match 'qwen3-(4b|1\.7b)'){Stop-Process -Id $p.ProcessId; Write-Host ('Stopped local model on port '+$port)}else{Write-Warning ('Port '+$port+' is not the Ponyatno model process; unchanged.')}
}
Write-Host 'Ponyatno web and database remain running.'

