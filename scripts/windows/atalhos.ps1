# Cria na área de trabalho os ícones de abrir e desligar o painel.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path (Split-Path $PSScriptRoot)
$shell = New-Object -ComObject WScript.Shell

function Criar($pasta, $nome, $script, $icone) {
  $atalho = $shell.CreateShortcut((Join-Path $pasta "$nome.lnk"))
  # O conhost evita que o Terminal do Windows mostre uma janela
  $atalho.TargetPath = "$env:SystemRoot\System32\conhost.exe"
  $atalho.Arguments = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""$PSScriptRoot\$script"""
  $atalho.WorkingDirectory = $raiz
  $atalho.WindowStyle = 7
  $atalho.IconLocation = "$env:SystemRoot\System32\shell32.dll,$icone"
  $atalho.Save()
}

$mesa = [Environment]::GetFolderPath('Desktop')
Criar $mesa 'Painel da Paroquia' 'abrir.ps1' 13
Criar $mesa 'Desligar painel' 'desligar.ps1' 27

# Se o painel já abre junto com o Windows, passa a abrir sem janela também
$inicio = [Environment]::GetFolderPath('Startup')
Get-ChildItem $inicio -Filter 'Painel da Paroquia*.lnk' | ForEach-Object { Criar $inicio $_.BaseName 'abrir.ps1' 13 }
