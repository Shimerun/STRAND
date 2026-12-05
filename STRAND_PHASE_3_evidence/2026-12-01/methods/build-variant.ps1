param([string]$Variant,[string]$From='source',[string]$Folder='', [switch]$Form)
$ErrorActionPreference='Stop'
$stage=$PSScriptRoot
$root=(Get-Location).Path
$source=Join-Path $stage $From
$target=Join-Path $stage "source-$Variant"
if (!$Folder) { $Folder="variant-$Variant" }
if (!(Test-Path $target)) {
  New-Item -ItemType Directory -Force -Path $target | Out-Null
  foreach($item in @('src','vite','index.html','package.json','package-lock.json','vite.config.js','tailwind.config.js','postcss.config.js')) {
    Copy-Item -Recurse -LiteralPath (Join-Path $source $item) -Destination $target -Force
  }
  foreach($item in @('node_modules','public')) {
    New-Item -ItemType Junction -Path (Join-Path $target $item) -Target (Join-Path $root $item) | Out-Null
  }
  $script=Join-Path $stage "variant-$Variant.py"
  if (Test-Path $script) { py $script $target; if ($LASTEXITCODE -ne 0){exit $LASTEXITCODE} }
}
$env:VITE_SITE_URL='https://audit.invalid'
Remove-Item Env:VITE_BOOKING_ENDPOINT,Env:GITHUB_ACTIONS -ErrorAction SilentlyContinue
if ($Form) {$env:VITE_BOOKING_ENDPOINT='https://audit.invalid/api/booking'}
Push-Location $target
try {
  npm.cmd run build -- --outDir (Join-Path $stage $Folder) --emptyOutDir | Tee-Object -FilePath (Join-Path $stage "logs/build-$Folder.log")
  exit $LASTEXITCODE
} finally { Pop-Location }