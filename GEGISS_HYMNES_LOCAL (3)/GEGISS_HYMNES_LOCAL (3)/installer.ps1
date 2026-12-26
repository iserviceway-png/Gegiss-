# Installation locale de Gegiss Hymnes et Louanges dans GEGISS (aucun GitHub). ASCII uniquement.
$ErrorActionPreference = 'Stop'
$here = Split-Path -Parent $MyInvocation.MyCommand.Path
$enc = New-Object System.Text.UTF8Encoding($false)

function Test-Root($p) { return (Test-Path (Join-Path $p 'public_html\index.html')) }

# 1. Trouver le dossier GEGISS tout seul
$root = $null
$d = $here
for ($i = 0; $i -lt 6 -and $d; $i++) {
  if (Test-Root $d) { $root = $d; break }
  $d = Split-Path -Parent $d
}
if (-not $root) {
  $cands = @()
  $bases = @([Environment]::GetFolderPath('MyDocuments'), [Environment]::GetFolderPath('Desktop'), (Join-Path $env:USERPROFILE 'Downloads'), (Join-Path $env:USERPROFILE 'source'), 'C:\', 'D:\')
  foreach ($b in $bases) {
    if (-not (Test-Path $b)) { continue }
    $cands += Get-ChildItem -Path $b -Directory -ErrorAction SilentlyContinue | Where-Object { Test-Root $_.FullName } | ForEach-Object { $_.FullName }
    $cands += Get-ChildItem -Path $b -Directory -ErrorAction SilentlyContinue | ForEach-Object { Get-ChildItem -Path $_.FullName -Directory -ErrorAction SilentlyContinue } | Where-Object { Test-Root $_.FullName } | ForEach-Object { $_.FullName }
  }
  if ($cands.Count -gt 0) {
    $root = ($cands | Sort-Object { (Get-Item (Join-Path $_ 'public_html\index.html')).LastWriteTime } -Descending | Select-Object -First 1)
  }
}
if (-not $root) { Write-Host 'ERREUR : dossier GEGISS introuvable (il doit contenir public_html\index.html).'; exit 1 }
Write-Host ('Dossier GEGISS : ' + $root)
$ph = Join-Path $root 'public_html'
$jsdir = $null
$b = Get-ChildItem -Path $ph -Recurse -Filter 'b079.js' -File -ErrorAction SilentlyContinue | Select-Object -First 1
if ($b) { $jsdir = $b.DirectoryName }
if (-not $jsdir) {
  $b = Get-ChildItem -Path $ph -Recurse -Filter 'b006.js' -File -ErrorAction SilentlyContinue | Select-Object -First 1
  if ($b) { $jsdir = $b.DirectoryName }
}
if (-not $jsdir) { $jsdir = Join-Path $ph 'assets\js' }
New-Item -ItemType Directory -Force -Path $jsdir | Out-Null
$jsrel = $jsdir.Substring($ph.Length).TrimStart('\').Replace('\', '/')
Write-Host ('Dossier des scripts : ' + $jsdir)

# 2. Sauvegarde des fichiers modifies
$stamp = Get-Date -Format 'yyyyMMdd_HHmmss'
$bk = Join-Path $root ('_sauvegardes_maj\' + $stamp)
New-Item -ItemType Directory -Force -Path $bk | Out-Null
foreach ($f in @('index.html', '.htaccess', 'gegiss-hymnes.html')) {
  $src = Join-Path $ph $f
  if (Test-Path $src) {
    $dst = Join-Path $bk $f
    New-Item -ItemType Directory -Force -Path (Split-Path -Parent $dst) | Out-Null
    Copy-Item $src $dst -Force
  }
}

# 3. Copier les nouveaux fichiers
$fich = Join-Path $here 'fichiers'
Copy-Item (Join-Path $fich 'gegiss-hymnes.html') (Join-Path $ph 'gegiss-hymnes.html') -Force
Copy-Item (Join-Path $fich 'c008-gegiss-hymnes.js') (Join-Path $jsdir 'c008-gegiss-hymnes.js') -Force
Write-Host 'Fichiers copies : gegiss-hymnes.html et c008-gegiss-hymnes.js'

# 4. index.html : ajouter le script du module (une seule fois)
$idx = Join-Path $ph 'index.html'
$t = [IO.File]::ReadAllText($idx, $enc)
if ($t.Contains('c008-gegiss-hymnes.js')) {
  Write-Host 'index.html : deja a jour.'
} else {
  $tag = '<script src="' + $jsrel + '/c008-gegiss-hymnes.js?v=1"></script>'
  $m = [regex]::Match($t, '<script src="[^"]*c007-clef-auto\.js[^"]*"></script>')
  if ($m.Success) {
    $t = $t.Insert($m.Index + $m.Length, "`r`n" + $tag)
  } else {
    $k = $t.LastIndexOf('</body>')
    if ($k -lt 0) { $t = $t + "`r`n" + $tag } else { $t = $t.Insert($k, $tag + "`r`n") }
  }
  [IO.File]::WriteAllText($idx, $t, $enc)
  Write-Host 'index.html : module ajoute.'
}

# 5. Menu general : on cherche TOUS les scripts qui contiennent le menu (quel que soit leur nom)
$ic = [char]::ConvertFromUtf32(0x1F3B5)
$e1 = '"m":"dep_musique"}'
$e2 = '"m":"mapaie"}'
$found = 0
$files = Get-ChildItem -Path $ph -Recurse -Filter '*.js' -File -ErrorAction SilentlyContinue | Where-Object { $_.FullName -notlike '*_sauvegardes_maj*' }
foreach ($jf in $files) {
  $t = [IO.File]::ReadAllText($jf.FullName, $enc)
  if ($t.Contains('"m":"hymnesGG"')) { $found++; continue }
  if ($t.Contains($e1)) {
    $n1 = $e1 + ',{"id":"hymnes-gegiss","t":"Gegiss Hymnes & Louanges","i":"' + $ic + '","m":"hymnesGG"}'
    $t = $t.Replace($e1, $n1)
    if ($t.Contains($e2)) { $t = $t.Replace($e2, $e2 + ',{"id":"hymnes-accueil","t":"Gegiss Hymnes & Louanges","i":"' + $ic + '","m":"hymnesGG"}') }
    Copy-Item $jf.FullName (Join-Path $bk $jf.Name) -Force
    [IO.File]::WriteAllText($jf.FullName, $t, $enc)
    Write-Host ('Menu mis a jour dans : ' + $jf.Name)
    $found++
  }
}
if ($found -eq 0) { Write-Host 'Menu : fichier du menu non reconnu, le module est ajoute automatiquement par c008 dans la barre laterale.' }

# 6. .htaccess : autoriser l'affichage de gegiss-hymnes.html dans le cadre
$ht = Join-Path $ph '.htaccess'
if (Test-Path $ht) {
  $t = [IO.File]::ReadAllText($ht, $enc)
  if (-not $t.Contains('gegiss-hymnes.html')) {
    $m = [regex]::Match($t, '<Files "hymne-viewer\.html">.*?</Files>', 'Singleline')
    if ($m.Success) {
      $blk = $m.Value.Replace('hymne-viewer.html', 'gegiss-hymnes.html')
      $t = $t.Insert($m.Index + $m.Length, "`r`n`r`n" + $blk)
      [IO.File]::WriteAllText($ht, $t, $enc)
      Write-Host '.htaccess : mis a jour.'
    } else {
      Write-Host '.htaccess : bloc modele introuvable (ignore, sans gravite en local).'
    }
  }
}

Write-Host ''
Write-Host 'TERMINE : Gegiss Hymnes et Louanges est cree comme module dans GEGISS local.'
Write-Host 'Menu : Musique > Gegiss Hymnes et Louanges (et Accueil). Espace membre : carte Ouvrir les hymnes.'
Write-Host 'Rechargez GEGISS avec Ctrl+Maj+R. Sauvegarde des anciens fichiers : _sauvegardes_maj'
