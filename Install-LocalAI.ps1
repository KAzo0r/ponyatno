param([string]$ModelRoot='D:\Ponyatno-AI')
$ErrorActionPreference='Stop';$ProgressPreference='SilentlyContinue'
New-Item -ItemType Directory -Force -Path $ModelRoot,(Join-Path $ModelRoot 'models'),(Join-Path $ModelRoot 'runtime') | Out-Null
$items=@(
 @{name='llama-b13649-bin-win-cpu-x64.zip';path=(Join-Path $ModelRoot 'llama-b13649-bin-win-cpu-x64.zip');url='https://github.com/ggml-org/llama.cpp/releases/download/b13649/llama-b13649-bin-win-cpu-x64.zip';size=27765325;sha='9a8982de3ffebe64bb274a4188f32a8b550306cdf564eb93fa49e877a40ba3cd'},
 @{name='Qwen3-1.7B-Q4_K_M.gguf';path=(Join-Path $ModelRoot 'models\Qwen3-1.7B-Q4_K_M.gguf');url='https://huggingface.co/ggml-org/Qwen3-1.7B-GGUF/resolve/main/Qwen3-1.7B-Q4_K_M.gguf';size=1282439264;sha='d2387ca2dbfee2ffabce7120d3770dadca0b293052bc2f0e138fdc940d9bc7b5'},
 @{name='Qwen3-4B-Q4_K_M.gguf';path=(Join-Path $ModelRoot 'models\Qwen3-4B-Q4_K_M.gguf');url='https://huggingface.co/ggml-org/Qwen3-4B-GGUF/resolve/main/Qwen3-4B-Q4_K_M.gguf';size=2497280640;sha='ab27b9bfa375a178d6cba48f3ad892b94b7739659dcc7aae8058ce0ffed6b328'}
)
foreach($i in $items){
 if(!(Test-Path -LiteralPath $i.path) -or (Get-Item -LiteralPath $i.path).Length -ne $i.size -or (Get-FileHash -LiteralPath $i.path -Algorithm SHA256).Hash.ToLower() -ne $i.sha){
   Write-Host ('Download '+$i.name)
   Invoke-WebRequest -Uri $i.url -OutFile ($i.path+'.part') -TimeoutSec 1800 -MaximumRedirection 8
   if((Get-Item -LiteralPath ($i.path+'.part')).Length -ne $i.size -or (Get-FileHash -LiteralPath ($i.path+'.part') -Algorithm SHA256).Hash.ToLower() -ne $i.sha){throw ('Integrity check failed: '+$i.name)}
   Move-Item -LiteralPath ($i.path+'.part') -Destination $i.path -Force
 }
 if($i.name -match '\.zip$'){Expand-Archive -LiteralPath $i.path -DestinationPath (Join-Path $ModelRoot 'runtime') -Force}
 Write-Host ('Verified '+$i.name)
}
Write-Host 'Models downloaded. Run Start-LocalAI.ps1 to start, then configure backend/.env.'

