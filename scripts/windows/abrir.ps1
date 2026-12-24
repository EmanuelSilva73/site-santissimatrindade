# Liga o painel sem janela. Aberto pelo ícone "Painel da Paroquia".
param([switch]$SemNavegador)
$raiz = Split-Path (Split-Path $PSScriptRoot)
$dados = Join-Path $raiz 'directus\database'
$log = Join-Path $dados 'painel.log'
$parar = Join-Path $dados '.desligar'
$endereco = 'http://localhost:8055'
Set-Location $raiz
Add-Type -AssemblyName System.Windows.Forms

function Avisar($texto, $icone) {
  [void][System.Windows.Forms.MessageBox]::Show($texto, 'Painel da Paróquia', 'OK', $icone)
}
function Ligado {
  try { [void](Invoke-WebRequest "$endereco/server/ping" -UseBasicParsing -TimeoutSec 3); $true } catch { $false }
}

if (Ligado) { if (-not $SemNavegador) { Start-Process "$endereco/admin/content" }; exit }

# A primeira vez pede e-mail e senha, então precisa da janela
if (-not (Test-Path (Join-Path $raiz 'directus\.env'))) { Start-Process (Join-Path $raiz 'Painel.bat'); exit }

# Dois cliques seguidos não ligam dois painéis
$trava = New-Object System.Threading.Mutex($false, 'PainelDaParoquia')
try { $livre = $trava.WaitOne(0) } catch { $livre = $true }
if (-not $livre) {
  Avisar 'O painel já está ligando. Ele abre sozinho no navegador em cerca de 1 minuto.' 'Information'
  exit
}

New-Item -ItemType Directory -Force $dados | Out-Null
Remove-Item $parar -Force -ErrorAction SilentlyContinue
$env:Path = "$env:USERPROFILE\.bun\bin;$env:Path"
$env:PAINEL_OCULTO = '1'
$opcao = if ($SemNavegador) { '--sem-navegador' } else { '' }
cmd /c "bun scripts/painel.mjs $opcao > ""$log"" 2>&1"

# Só avisa quando parou por erro, e não pelo ícone de desligar
if ($LASTEXITCODE -ne 0 -and -not (Test-Path $parar)) {
  $fim = (Get-Content $log -Encoding UTF8 -Tail 12 -ErrorAction SilentlyContinue) -join "`n"
  Avisar "O painel parou. O site continua no ar.`n`n$fim" 'Warning'
}
