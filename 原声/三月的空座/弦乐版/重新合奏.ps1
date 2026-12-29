$ErrorActionPreference='Stop'
Push-Location -LiteralPath $PSScriptRoot
try {
    $py='python'
    $p=Get-Command pdftoppm -ErrorAction SilentlyContinue
    if($p -and $p.Source.Contains('dependencies')){
        $runtime=Join-Path ($p.Source.Split('dependencies')[0]) 'dependencies/python/python.exe'
        if(Test-Path -LiteralPath $runtime){$py=$runtime}
    }
    & $py arrange.py
    if($LASTEXITCODE){throw '合奏渲染失败'}
    & $py listening.py
    if($LASTEXITCODE){throw '分轨试听页生成失败'}
}finally{Pop-Location}
