param([switch]$UseMidi)
$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
  $exe=Get-Command pdftoppm -ErrorAction SilentlyContinue
  $py='python'
  if ($exe -and $exe.Source.Contains('dependencies')) {
    $runtime=Join-Path ($exe.Source.Split('dependencies')[0]) 'dependencies/python/python.exe'
    if(Test-Path -LiteralPath $runtime){$py=$runtime}
  }
  if(!$UseMidi){
    & $py score.py
    if($LASTEXITCODE){throw '制谱失败'}
  }
  & $py render.py
  if($LASTEXITCODE){throw '音频合成失败'}
  if(!$UseMidi){
    & $py engrave.py
    if($LASTEXITCODE){throw '跟谱页排版失败'}
    node print.cjs
    if($LASTEXITCODE){throw '打印失败'}
  }
}finally{Pop-Location}
