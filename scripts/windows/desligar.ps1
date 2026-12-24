# Envia o que falta e desliga o painel. Aberto pelo ícone "Desligar painel".
$raiz = Split-Path (Split-Path $PSScriptRoot)
$dados = Join-Path $raiz 'directus\database'
$parar = Join-Path $dados '.desligar'
$resposta = Join-Path $dados '.desligado'
$arquivoPid = Join-Path $dados '.pid'
Add-Type -AssemblyName System.Windows.Forms

function Avisar($texto, $icone) {
  [void][System.Windows.Forms.MessageBox]::Show($texto, 'Painel da Paróquia', 'OK', $icone)
}

$processo = $null
if (Test-Path $arquivoPid) {
  $processo = Get-Process -Id ([int](Get-Content $arquivoPid)) -ErrorAction SilentlyContinue |
    Where-Object { $_.ProcessName -eq 'bun' }
}
if (-not $processo) {
  Avisar 'O painel já está desligado. O site continua no ar.' 'Information'
  exit
}

Remove-Item $resposta -Force -ErrorAction SilentlyContinue
Set-Content $parar '1'
for ($i = 0; $i -lt 180 -and -not (Test-Path $resposta) -and -not $processo.HasExited; $i++) { Start-Sleep 1 }

if (Test-Path $resposta) {
  Start-Sleep 1
  Avisar (Get-Content $resposta -Encoding UTF8 -Raw) 'Information'
} else {
  if (-not $processo.HasExited) { taskkill /PID $processo.Id /T /F | Out-Null }
  Avisar "O painel foi desligado, mas não confirmou o envio. O que faltar vai para o site na próxima vez que você abrir." 'Warning'
}
Remove-Item $parar, $resposta -Force -ErrorAction SilentlyContinue
