param([ValidateSet('lh','cdp','both')][string]$Test='both',[int]$Count=5)
$stage=$PSScriptRoot
$ErrorActionPreference='Stop'
$source=@{baseline=4420;candidate=4423}
foreach($kind in @('lh','cdp')) {
  if($Test -ne 'both' -and $Test -ne $kind){continue}
  for($i=1;$i -le $Count;$i++) {
    $order=if($i%2 -eq 1){@('baseline','candidate')}else{@('candidate','baseline')}
    foreach($build in $order){
      $label="paired-$build-$i"
      Write-Output "$kind pair $i $build port $($source[$build])"
      if($kind -eq 'lh'){
        node (Join-Path $stage 'lighthouse.mjs') $label $source[$build] 1
      } else {
        node (Join-Path $stage 'slow.cjs') $label $source[$build] 1 paired
      }
      if($LASTEXITCODE -ne 0){exit $LASTEXITCODE}
    }
  }
}
