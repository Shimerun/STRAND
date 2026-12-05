$ErrorActionPreference = 'Stop'
$s = [IO.Path]::GetFullPath($PSScriptRoot)
$settings = @{
  after = @{ url = 'https://audit.invalid'; endpoint = ''; pages = $false }
  'after-form' = @{ url = 'https://audit.invalid'; endpoint = 'https://audit.invalid/api/booking'; pages = $false }
  pages = @{ url = 'https://shimerun.github.io/STRAND'; endpoint = ''; pages = $true }
}
foreach ($name in @('after','after-form','pages')) {
  $dir = [IO.Path]::GetFullPath((Join-Path $s $name))
  if ($dir -ne (Join-Path $s $name) -or -not $dir.StartsWith($s + [IO.Path]::DirectorySeparatorChar)) { throw 'Output path escaped scratch directory' }
  if ($settings[$name].pages) { $env:GITHUB_ACTIONS = 'true' } else { Remove-Item Env:GITHUB_ACTIONS -ErrorAction SilentlyContinue }
  $env:VITE_SITE_URL = $settings[$name].url
  $env:VITE_BOOKING_ENDPOINT = $settings[$name].endpoint
  npm run build -- --outDir $dir --emptyOutDir *> (Join-Path $s ('build-' + $name + '.log'))
  if ($LASTEXITCODE -ne 0) { Get-Content -LiteralPath (Join-Path $s ('build-' + $name + '.log')); exit $LASTEXITCODE }
  Get-ChildItem -LiteralPath (Join-Path $dir 'assets') -Filter 'index-*' | Select-Object Name,Length
}
node (Join-Path $s 'schema-check.cjs') pages
exit $LASTEXITCODE