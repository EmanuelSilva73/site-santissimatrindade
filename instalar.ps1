# Instala o painel de notícias em um Windows do zero. No PowerShell, cole:
#   irm https://raw.githubusercontent.com/EmanuelSilva73/site-santissimatrindade/noticias-directus/instalar.ps1 | iex
& {
  $ErrorActionPreference = 'Stop'
  $repo = 'https://github.com/EmanuelSilva73/site-santissimatrindade'
  $ramo = 'noticias-directus'
  $pasta = Join-Path $HOME 'projetos\site-santissimatrindade'

  function Tem($nome) { [bool](Get-Command $nome -ErrorAction SilentlyContinue) }
  function AtualizarPath {
    $env:Path = [Environment]::GetEnvironmentVariable('Path', 'Machine') + ';' +
      [Environment]::GetEnvironmentVariable('Path', 'User') + ";$HOME\.bun\bin"
  }
  function Conferir($o_que) { if ($LASTEXITCODE -ne 0) { throw "Falhou: $o_que" } }

  AtualizarPath
  foreach ($p in @(@('git', 'Git.Git'), @('bun', 'Oven-sh.Bun'))) {
    if (-not (Tem $p[0])) {
      if (-not (Tem 'winget')) { throw "Instale o '$($p[0])' e rode de novo (winget nao encontrado)." }
      Write-Host "Instalando $($p[0])..."
      winget install --id $p[1] -e --source winget --accept-package-agreements --accept-source-agreements
      AtualizarPath
      if (-not (Tem $p[0])) { throw "Feche o PowerShell, abra outro e rode o comando de novo." }
    }
  }

  if (-not (git config --global user.name)) { git config --global user.name (Read-Host 'Seu nome (aparece no GitHub)') }
  if (-not (git config --global user.email)) { git config --global user.email (Read-Host 'E-mail da sua conta do GitHub') }

  if (-not (Test-Path (Join-Path $pasta '.git'))) {
    New-Item -ItemType Directory -Force (Split-Path $pasta) | Out-Null
    git clone -b $ramo $repo $pasta; Conferir 'baixar o projeto'
  }
  Set-Location $pasta
  Write-Host 'Se abrir uma janela do GitHub, entre com a conta dona do projeto.'
  git push --dry-run origin $ramo; Conferir 'entrar no GitHub'
  bun install; Conferir 'instalar o site'

  $atalho = (New-Object -ComObject WScript.Shell).CreateShortcut((Join-Path ([Environment]::GetFolderPath('Desktop')) 'Painel da Paroquia.lnk'))
  $atalho.TargetPath = Join-Path $pasta 'Painel.bat'
  $atalho.WorkingDirectory = $pasta
  $atalho.Save()

  Write-Host "`nPronto. O atalho 'Painel da Paroquia' esta na area de trabalho. Abrindo agora..."
  Start-Process (Join-Path $pasta 'Painel.bat')
}
