# Cria os ícones de abrir e desligar o painel e faz ele ligar junto com o Windows.
$ErrorActionPreference = 'Stop'
$raiz = Split-Path (Split-Path $PSScriptRoot)
$shell = New-Object -ComObject WScript.Shell

function Criar($pasta, $nome, $script, $icone, $opcao = '') {
  $atalho = $shell.CreateShortcut((Join-Path $pasta "$nome.lnk"))
  # O conhost evita que o Terminal do Windows mostre uma janela
  $atalho.TargetPath = "$env:SystemRoot\System32\conhost.exe"
  $atalho.Arguments = "powershell.exe -NoProfile -ExecutionPolicy Bypass -WindowStyle Hidden -File ""$PSScriptRoot\$script"" $opcao"
  $atalho.WorkingDirectory = $raiz
  $atalho.WindowStyle = 7
  $atalho.IconLocation = "$env:SystemRoot\System32\shell32.dll,$icone"
  $atalho.Save()
}

$mesa = [Environment]::GetFolderPath('Desktop')
Criar $mesa 'Painel da Paroquia' 'abrir.ps1' 13
Criar $mesa 'Desligar painel' 'desligar.ps1' 27

# Ao entrar no Windows, liga sem abrir o navegador. Para desfazer, apague este atalho (shell:startup).
$inicio = [Environment]::GetFolderPath('Startup')
Get-ChildItem $inicio -Filter 'Painel da Paroquia*.lnk' | Remove-Item
Criar $inicio 'Painel da Paroquia' 'abrir.ps1' 13 '-SemNavegador'
